import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const ALLOWED_LANGUAGES = new Set(['en', 'kn', 'hi']);
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);

const DATA_DIR = path.resolve(process.cwd(), 'data');
const REPORTS_FILE = path.resolve(DATA_DIR, 'reports.json');
const DAILY_FILE = path.resolve(DATA_DIR, 'daily-medicines.json');
const ALLOWED_SLOTS = new Set(['morning', 'afternoon', 'night']);

interface AnonymousReport {
  id: string;
  createdAt: string;
  status: string;
  brandHint: string | null;
}

interface StoredDailyMedicine {
  id: string;
  name: string;
  subtitle: string;
  slot: 'morning' | 'afternoon' | 'night';
  lastTakenDate: string | null;
}

function ensureDataFile(filePath: string): void {
  if (!filePath.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid storage path');
  }
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify([], null, 2), 'utf8');
  }
}

function readReports(): AnonymousReport[] {
  ensureDataFile(REPORTS_FILE);
  try {
    const raw = fs.readFileSync(REPORTS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readDailyMedicines(): StoredDailyMedicine[] {
  ensureDataFile(DAILY_FILE);
  try {
    const raw = fs.readFileSync(DAILY_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeDailyMedicines(items: StoredDailyMedicine[]): void {
  ensureDataFile(DAILY_FILE);
  fs.writeFileSync(DAILY_FILE, JSON.stringify(items, null, 2), 'utf8');
}

function getWeeklyReportCount(reports: AnonymousReport[]): number {
  const oneWeekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  return reports.filter((r) => {
    const ts = Date.parse(r.createdAt);
    return Number.isFinite(ts) && ts >= oneWeekAgo;
  }).length;
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('MISSING_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function languageName(lang: string): string {
  if (lang === 'kn') return 'Kannada (ಕನ್ನಡ)';
  if (lang === 'hi') return 'Hindi (हिन्दी)';
  return 'English';
}

function parseJsonSafely<T = Record<string, unknown>>(raw: string): T {
  let cleaned = (raw ?? '').trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }
  return JSON.parse(cleaned) as T;
}

function normalizeOptionalString(val: unknown): string | null {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  if (
    !trimmed ||
    trimmed.toLowerCase() === 'null' ||
    trimmed.toLowerCase() === 'n/a' ||
    trimmed.toLowerCase() === 'none' ||
    trimmed.toLowerCase() === 'not visible' ||
    trimmed.toLowerCase() === 'unknown'
  ) {
    return null;
  }
  return trimmed;
}

function normalizeOutcome(val: unknown): 'pass' | 'warn' | 'fail' {
  if (val === 'pass' || val === 'warn' || val === 'fail') return val;
  return 'warn';
}

function parseGeminiError(err: unknown): { status: number; message: string } {
  const statusNum = typeof (err as any)?.status === 'number' ? (err as any).status : 0;
  const msg = err instanceof Error ? err.message : String(err);
  console.error('[Pharma-Guard API Error]', statusNum || '', msg);

  if (
    msg === 'MISSING_API_KEY' ||
    statusNum === 401 ||
    statusNum === 403 ||
    msg.includes('API_KEY_INVALID') ||
    msg.includes('PERMISSION_DENIED') ||
    msg.includes('API key not valid')
  ) {
    return {
      status: 500,
      message: 'The AI service key is not configured or invalid. Please check Settings > Secrets.',
    };
  }
  if (statusNum === 429 || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
    return {
      status: 429,
      message: 'Too many requests right now. Please wait a moment and try again.',
    };
  }
  if (
    statusNum === 503 ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('overloaded')
  ) {
    return {
      status: 503,
      message: 'The AI service is temporarily busy. Please try again in a few seconds.',
    };
  }
  if (
    msg === 'AI_TIMEOUT' ||
    msg.includes('fetch failed') ||
    msg.includes('ETIMEDOUT') ||
    msg.includes('ECONNRESET') ||
    msg.includes('ENOTFOUND')
  ) {
    return {
      status: 504,
      message: 'Could not reach the AI service right now. Please try again.',
    };
  }
  if (err instanceof SyntaxError) {
    return {
      status: 502,
      message: 'The AI returned an incomplete response. Please try again.',
    };
  }
  return {
    status: 502,
    message: 'Could not complete the request right now. Please try again.',
  };
}

function isRateLimitError(err: unknown): boolean {
  const statusNum = typeof (err as any)?.status === 'number' ? (err as any).status : 0;
  const msg = err instanceof Error ? err.message : String(err);
  return statusNum === 429 || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429');
}

function isTransientAiError(err: unknown): boolean {
  const statusNum = typeof (err as any)?.status === 'number' ? (err as any).status : 0;
  const msg = err instanceof Error ? err.message : String(err);
  return (
    statusNum === 503 ||
    statusNum === 500 ||
    statusNum === 502 ||
    statusNum === 504 ||
    msg === 'AI_TIMEOUT' ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('overloaded') ||
    msg.includes('fetch failed') ||
    msg.includes('ECONNRESET') ||
    msg.includes('Empty response from AI')
  );
}

async function withTimeout<T>(promise: Promise<T>, ms = 22_000): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('AI_TIMEOUT')), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function callWithRetry<T>(fn: () => Promise<T>, retries = 2, attempt = 0): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (retries > 0 && isTransientAiError(err)) {
      const delayMs = 450 * (attempt + 1);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      return callWithRetry(fn, retries - 1, attempt + 1);
    }
    throw err;
  }
}

async function generateWithFastFallback(
  ai: GoogleGenAI,
  params: {
    contents: any;
    config?: Record<string, any>;
    timeoutMs?: number;
  }
) {
  const { contents, config = {}, timeoutMs = 12_000 } = params;
  try {
    return await withTimeout(
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          ...config,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      }),
      timeoutMs
    );
  } catch (err) {
    if (!isTransientAiError(err) && !isRateLimitError(err)) {
      throw err;
    }
    console.warn('[Pharma-Guard] Falling back to gemini-3.1-flash-lite after error:', err instanceof Error ? err.message : err);
    await new Promise((resolve) => setTimeout(resolve, 400));
    return await callWithRetry(
      () =>
        withTimeout(
          ai.models.generateContent({
            model: 'gemini-3.1-flash-lite',
            contents,
            config: {
              ...config,
              thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
            },
          }),
          15_000
        ),
      2
    );
  }
}

const LOOKUP_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    recognized: { type: Type.BOOLEAN },
    brandName: { type: Type.STRING },
    genericName: { type: Type.STRING },
    drugClass: { type: Type.STRING },
    composition: { type: Type.STRING },
    usedFor: { type: Type.STRING },
    howToTake: { type: Type.STRING },
    sideEffects: { type: Type.STRING },
    precautions: { type: Type.STRING },
    whenToSeeDoctor: { type: Type.STRING },
    storage: { type: Type.STRING },
    verificationTips: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    unrecognizedReason: { type: Type.STRING },
  },
  required: [
    'recognized',
    'brandName',
    'genericName',
    'drugClass',
    'composition',
    'usedFor',
    'howToTake',
    'sideEffects',
    'precautions',
    'whenToSeeDoctor',
    'storage',
    'verificationTips',
    'unrecognizedReason',
  ],
};

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/reports', (_req, res) => {
    try {
      const reports = readReports();
      res.json({ weeklyCount: getWeeklyReportCount(reports) });
    } catch {
      res.status(500).json({ error: 'Unable to load community report count.' });
    }
  });

  app.post('/api/reports', (req, res) => {
    try {
      const statusRaw = typeof req.body?.status === 'string' ? req.body.status.slice(0, 40) : 'suspicious';
      const brandRaw = typeof req.body?.brandName === 'string' ? req.body.brandName.trim().slice(0, 80) : null;

      const reports = readReports();
      const entry: AnonymousReport = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        createdAt: new Date().toISOString(),
        status: statusRaw,
        brandHint: brandRaw || null,
      };
      reports.push(entry);
      fs.writeFileSync(REPORTS_FILE, JSON.stringify(reports, null, 2), 'utf8');

      res.status(201).json({ weeklyCount: getWeeklyReportCount(reports) });
    } catch {
      res.status(500).json({ error: 'Unable to save anonymous report right now.' });
    }
  });

  app.get('/api/daily-medicines', (_req, res) => {
    try {
      res.json({ items: readDailyMedicines() });
    } catch {
      res.status(500).json({ error: 'Unable to load daily medicines.' });
    }
  });

  app.post('/api/daily-medicines', (req, res) => {
    try {
      const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 100) : '';
      if (!name) {
        res.status(400).json({ error: 'Medicine name is required.' });
        return;
      }
      const subtitle = typeof req.body?.subtitle === 'string' ? req.body.subtitle.trim().slice(0, 120) : '';
      const slotRaw = typeof req.body?.slot === 'string' && ALLOWED_SLOTS.has(req.body.slot)
        ? (req.body.slot as 'morning' | 'afternoon' | 'night')
        : 'morning';

      const items = readDailyMedicines();
      const existing = items.find(
        (m) => m.name.toLowerCase() === name.toLowerCase() && m.slot === slotRaw
      );
      if (existing) {
        res.json({ items, item: existing });
        return;
      }

      const newItem: StoredDailyMedicine = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name,
        subtitle,
        slot: slotRaw,
        lastTakenDate: null,
      };
      const updated = [newItem, ...items].slice(0, 30);
      writeDailyMedicines(updated);
      res.status(201).json({ items: updated, item: newItem });
    } catch {
      res.status(500).json({ error: 'Unable to save daily medicine.' });
    }
  });

  app.patch('/api/daily-medicines/:id', (req, res) => {
    try {
      const id = String(req.params.id || '').slice(0, 64);
      const lastTakenDate =
        typeof req.body?.lastTakenDate === 'string' ? req.body.lastTakenDate.slice(0, 20) : null;
      const items = readDailyMedicines();
      const updated = items.map((item) =>
        item.id === id ? { ...item, lastTakenDate } : item
      );
      writeDailyMedicines(updated);
      res.json({ items: updated });
    } catch {
      res.status(500).json({ error: 'Unable to update daily medicine.' });
    }
  });

  app.delete('/api/daily-medicines/:id', (req, res) => {
    try {
      const id = String(req.params.id || '').slice(0, 64);
      const items = readDailyMedicines();
      const updated = items.filter((item) => item.id !== id);
      writeDailyMedicines(updated);
      res.json({ items: updated });
    } catch {
      res.status(500).json({ error: 'Unable to remove daily medicine.' });
    }
  });

  app.post('/api/analyze', async (req, res) => {
    try {
      const { imageBase64, mimeType, language } = req.body ?? {};

      if (typeof imageBase64 !== 'string' || imageBase64.length < 100 || imageBase64.length > 14_500_000) {
        res.status(400).json({ error: 'Please provide a valid medicine photo under 8 MB.' });
        return;
      }

      const cleanMime = typeof mimeType === 'string' ? mimeType.toLowerCase().trim() : '';
      if (!ALLOWED_MIME_TYPES.has(cleanMime)) {
        res.status(400).json({ error: 'Unsupported image format. Please use JPG, PNG, or WEBP.' });
        return;
      }

      const lang = typeof language === 'string' && ALLOWED_LANGUAGES.has(language) ? language : 'en';
      const targetLangName = languageName(lang);
      const todayIso = new Date().toISOString().slice(0, 10);

      const ai = getAiClient();

      const promptText = [
        `Today's date is ${todayIso}.`,
        'Inspect this photo of a medicine strip, blister pack, bottle, or box carefully.',
        'Step 1 — Image Clarity Check:',
        'If the image is too blurry, dark, cropped, low-resolution, does not show a medicine package, or the printed text cannot be read reliably, set imageQuality to "unclear" and status to "unclear". Write a clear, polite unclearReason in ' +
          targetLangName +
          ' asking the user to retake the photo in bright light with the label in focus. Do NOT guess medicine names, batch numbers, or dates when unclear.',
        'Step 2 — Label Extraction (when imageQuality is "clear"):',
        'Extract exact printed text from the package for: brandName, genericName, batchNumber, manufacturingDate, expiryDate, manufacturer, licenseNumber. Return an empty string "" for any field not visible in the photo.',
        'Step 3 — 5-Point Warning Sign Checks (return "pass", "warn", or "fail" for each):',
        '1. expiry: "fail" if expired relative to ' + todayIso + ', "warn" if expiry is missing/unreadable or within 30 days, "pass" if clearly valid.',
        '2. batchNumber: "pass" if clearly printed, "warn" if missing or partly cut off.',
        '3. manufacturer: "pass" if clearly printed, "warn" if missing.',
        '4. spelling: "fail" if obvious spelling mistakes exist in brand or generic name, "pass" if spelled properly.',
        '5. printQuality: "fail" if clearly tampered/overwritten, "warn" if slightly smudged/unusual font, "pass" if crisp.',
        'Step 4 — Scoring & Status:',
        '- "likely_genuine" (score 75-100): Label text is clear, not expired, batch number and manufacturer are visible, no spelling errors or suspicious printing.',
        '- "suspicious" (score 40-74): Some warning signs exist (such as missing batch number, missing manufacturer, missing license number, unclear print quality, or mismatched details).',
        '- "do_not_use" (score 0-39): Medicine is expired, has clear spelling mistakes in the brand name, shows signs of tampering/altered expiry, or has multiple serious warning signs.',
        'IMPORTANT SAFETY RULE: Never claim a medicine is definitely fake or definitely safe. Always describe warning signs calmly in plain language.',
        `Write "reasons" (2 to 4 short, plain-language sentences), "nextStep" (1 clear sentence on what to do next), "unclearReason" (empty string "" if clear), and "medicineInfo" (usedFor, howToTake, sideEffects, precautions, whenToSeeDoctor, storage in simple everyday words) ALL in ${targetLangName}.`,
      ].join('\n');

      const response = await generateWithFastFallback(ai, {
        timeoutMs: 28_000,
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: cleanMime === 'image/jpg' ? 'image/jpeg' : cleanMime,
                data: imageBase64,
              },
            },
            { text: promptText },
          ],
        },
        config: {
          systemInstruction:
            'You are Pharma-Guard, a careful pharmaceutical label inspection assistant. Be accurate, conservative, and never guess unreadable text. Use simple, everyday patient-friendly language.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              imageQuality: { type: Type.STRING },
              status: { type: Type.STRING },
              safetyScore: { type: Type.INTEGER },
              reasons: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              nextStep: { type: Type.STRING },
              unclearReason: { type: Type.STRING },
              extracted: {
                type: Type.OBJECT,
                properties: {
                  brandName: { type: Type.STRING },
                  genericName: { type: Type.STRING },
                  batchNumber: { type: Type.STRING },
                  manufacturingDate: { type: Type.STRING },
                  expiryDate: { type: Type.STRING },
                  manufacturer: { type: Type.STRING },
                  licenseNumber: { type: Type.STRING },
                },
                required: [
                  'brandName',
                  'genericName',
                  'batchNumber',
                  'manufacturingDate',
                  'expiryDate',
                  'manufacturer',
                  'licenseNumber',
                ],
              },
              safetyChecks: {
                type: Type.OBJECT,
                properties: {
                  expiry: { type: Type.STRING },
                  batchNumber: { type: Type.STRING },
                  manufacturer: { type: Type.STRING },
                  spelling: { type: Type.STRING },
                  printQuality: { type: Type.STRING },
                },
                required: ['expiry', 'batchNumber', 'manufacturer', 'spelling', 'printQuality'],
              },
              medicineInfo: {
                type: Type.OBJECT,
                properties: {
                  usedFor: { type: Type.STRING },
                  howToTake: { type: Type.STRING },
                  sideEffects: { type: Type.STRING },
                  precautions: { type: Type.STRING },
                  whenToSeeDoctor: { type: Type.STRING },
                  storage: { type: Type.STRING },
                },
                required: [
                  'usedFor',
                  'howToTake',
                  'sideEffects',
                  'precautions',
                  'whenToSeeDoctor',
                  'storage',
                ],
              },
            },
            required: [
              'imageQuality',
              'status',
              'safetyScore',
              'reasons',
              'nextStep',
              'unclearReason',
              'extracted',
              'safetyChecks',
              'medicineInfo',
            ],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new Error('Empty response from AI');
      }

      const parsed = parseJsonSafely<Record<string, any>>(rawText);
      const isUnclear = parsed.imageQuality === 'unclear' || parsed.status === 'unclear';
      const validStatuses = new Set(['likely_genuine', 'suspicious', 'do_not_use', 'unclear']);
      const status = isUnclear
        ? 'unclear'
        : validStatuses.has(parsed.status)
          ? parsed.status
          : 'suspicious';

      const numericScore =
        typeof parsed.safetyScore === 'number' && Number.isFinite(parsed.safetyScore)
          ? Math.max(0, Math.min(100, Math.round(parsed.safetyScore)))
          : Number.isFinite(Number(parsed.safetyScore))
            ? Math.max(0, Math.min(100, Math.round(Number(parsed.safetyScore))))
            : 50;

      const result = {
        imageQuality: isUnclear ? 'unclear' : 'clear',
        status,
        safetyScore: isUnclear ? null : numericScore,
        reasons: Array.isArray(parsed.reasons)
          ? parsed.reasons.filter((r: unknown) => typeof r === 'string' && r.trim()).slice(0, 4)
          : [],
        nextStep: typeof parsed.nextStep === 'string' ? parsed.nextStep.trim() : '',
        unclearReason: isUnclear
          ? normalizeOptionalString(parsed.unclearReason) ??
            'The medicine label is too blurry or dark to read safely. Please retake the photo in bright light.'
          : null,
        extracted: {
          brandName: isUnclear ? null : normalizeOptionalString(parsed.extracted?.brandName),
          genericName: isUnclear ? null : normalizeOptionalString(parsed.extracted?.genericName),
          batchNumber: isUnclear ? null : normalizeOptionalString(parsed.extracted?.batchNumber),
          manufacturingDate: isUnclear ? null : normalizeOptionalString(parsed.extracted?.manufacturingDate),
          expiryDate: isUnclear ? null : normalizeOptionalString(parsed.extracted?.expiryDate),
          manufacturer: isUnclear ? null : normalizeOptionalString(parsed.extracted?.manufacturer),
          licenseNumber: isUnclear ? null : normalizeOptionalString(parsed.extracted?.licenseNumber),
        },
        safetyChecks: isUnclear
          ? undefined
          : {
              expiry: normalizeOutcome(parsed.safetyChecks?.expiry),
              batchNumber: normalizeOutcome(parsed.safetyChecks?.batchNumber),
              manufacturer: normalizeOutcome(parsed.safetyChecks?.manufacturer),
              spelling: normalizeOutcome(parsed.safetyChecks?.spelling),
              printQuality: normalizeOutcome(parsed.safetyChecks?.printQuality),
            },
        medicineInfo: isUnclear
          ? null
          : {
              usedFor: normalizeOptionalString(parsed.medicineInfo?.usedFor) ?? 'Consult a pharmacist for usage details.',
              howToTake:
                normalizeOptionalString(parsed.medicineInfo?.howToTake) ??
                'Take only as directed on the label or by your doctor.',
              sideEffects:
                normalizeOptionalString(parsed.medicineInfo?.sideEffects) ??
                'Ask a pharmacist or doctor about common side effects.',
              precautions:
                normalizeOptionalString(parsed.medicineInfo?.precautions) ??
                'Check with a doctor if pregnant, nursing, or having liver/kidney issues.',
              whenToSeeDoctor:
                normalizeOptionalString(parsed.medicineInfo?.whenToSeeDoctor) ??
                'Seek medical care if you notice unusual symptoms or an allergic reaction.',
              storage:
                normalizeOptionalString(parsed.medicineInfo?.storage) ??
                'Store in a cool, dry place away from sunlight and children.',
            },
        language: lang,
      };

      res.json(result);
    } catch (err) {
      const { status, message } = parseGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/lookup', async (req, res) => {
    try {
      const tabletNameRaw = typeof req.body?.tabletName === 'string' ? req.body.tabletName.trim() : '';
      if (tabletNameRaw.length < 2 || tabletNameRaw.length > 100) {
        res.status(400).json({ error: 'Please enter a valid tablet or medicine name (2 to 100 characters).' });
        return;
      }

      const lang =
        typeof req.body?.language === 'string' && ALLOWED_LANGUAGES.has(req.body.language)
          ? req.body.language
          : 'en';
      const targetLangName = languageName(lang);
      const ai = getAiClient();

      const buildLookupPrompt = (searchContext?: string) =>
        [
          `The user entered the tablet/medicine name: "${tabletNameRaw}".`,
          searchContext ? `Verified search reference:\n${searchContext}\n` : '',
          'Recognize ALL real medicines worldwide, including Indian and international brand names (e.g., Dolo 650, Crocin, Azithral 500, Augmentin 625, Thyronorm 50, Telma 40, Ecosprin 75, Pan-D, Pantop-D, Shelcal 500, Neurobion Forte, Combiflam, Saridon, Allegra, Metformin, Atorva, Amlokind, Montair LC, Calpol, Limcee, Zincovit, Becosules, Disprin, etc.), generic names, combination drugs, syrups, capsules, and minor spelling variations or missing spaces (e.g. "dolo650", "paracetmol", "azithromyin").',
          'Only if the input is completely unrelated to any medicine or is pure nonsense, set recognized to false and write a polite unrecognizedReason in ' +
            targetLangName +
            '. Do NOT reject real regional brands.',
          'When recognized is true, provide accurate, reliable, plain-language details in ' +
            targetLangName +
            ' (easy for older patients to read):',
          '- brandName: Properly formatted brand or product name (including strength if specified or standard)',
          '- genericName: Exact active generic drug salt(s)',
          '- drugClass: Simple everyday category (e.g., Fever & pain reliever, Blood pressure tablet, Acid reflux tablet, Diabetes medicine)',
          '- composition: Exact active ingredient(s) and typical strength',
          '- usedFor: Clear explanation of what health conditions it treats',
          '- howToTake: Practical safe guidance (with/after food or empty stomach, swallow whole with water, remind to follow doctor prescription dose)',
          '- sideEffects: Common mild side effects in plain words',
          '- precautions: Important safety warnings (kidney/liver care, pregnancy, alcohol, dizziness/driving, older adult cautions)',
          '- whenToSeeDoctor: Clear red-flag symptoms needing urgent medical help',
          '- storage: Simple storage instruction',
          '- verificationTips: 3 to 4 practical physical checks to verify a genuine pack of this tablet (crisp batch/expiry embossing, manufacturer name, blister seal, QR/barcode if present).',
        ]
          .filter(Boolean)
          .join('\n');

      const firstResponse = await generateWithFastFallback(ai, {
        contents: buildLookupPrompt(),
        config: {
          systemInstruction:
            'You are Pharma-Guard, an accurate pharmaceutical reference guide for patients and seniors. Be factually precise about medicine composition, uses, and warnings. Use warm, clear, simple language.',
          responseMimeType: 'application/json',
          responseSchema: LOOKUP_RESPONSE_SCHEMA,
        },
      });

      let parsed = parseJsonSafely<Record<string, any>>(firstResponse.text ?? '{}');

      // If not recognized on first pass, verify with Google Search grounding for regional or newly released brands
      if (!parsed.recognized) {
        try {
          const searchRes = await generateWithFastFallback(ai, {
            timeoutMs: 18_000,
            contents: `Is "${tabletNameRaw}" a real pharmaceutical tablet, capsule, or medicine brand or generic drug? If yes, list its exact brand name, generic salt composition, strength, manufacturer, primary medical uses, common side effects, precautions, and how it is normally taken.`,
            config: {
              tools: [{ googleSearch: {} }],
            },
          });

          const groundedText = (searchRes.text ?? '').trim();
          if (groundedText && groundedText.length > 40) {
            const secondResponse = await generateWithFastFallback(ai, {
              contents: buildLookupPrompt(groundedText),
              config: {
                systemInstruction:
                  'Use the verified search reference to populate accurate JSON details for this medicine. Only mark recognized=false if the search confirms it is not a real medicine.',
                responseMimeType: 'application/json',
                responseSchema: LOOKUP_RESPONSE_SCHEMA,
              },
            });
            parsed = parseJsonSafely<Record<string, any>>(secondResponse.text ?? '{}');
          }
        } catch {
          // Keep first-pass result if search verification fails
        }
      }

      const recognized = Boolean(parsed.recognized);

      res.json({
        recognized,
        query: tabletNameRaw,
        brandName: normalizeOptionalString(parsed.brandName) ?? tabletNameRaw,
        genericName: normalizeOptionalString(parsed.genericName) ?? '',
        drugClass: normalizeOptionalString(parsed.drugClass) ?? '',
        composition: normalizeOptionalString(parsed.composition) ?? '',
        usedFor: normalizeOptionalString(parsed.usedFor) ?? '',
        howToTake: normalizeOptionalString(parsed.howToTake) ?? '',
        sideEffects: normalizeOptionalString(parsed.sideEffects) ?? '',
        precautions: normalizeOptionalString(parsed.precautions) ?? '',
        whenToSeeDoctor: normalizeOptionalString(parsed.whenToSeeDoctor) ?? '',
        storage: normalizeOptionalString(parsed.storage) ?? '',
        verificationTips: Array.isArray(parsed.verificationTips)
          ? parsed.verificationTips.filter((item: unknown) => typeof item === 'string' && item.trim()).slice(0, 4)
          : [],
        unrecognizedReason: recognized
          ? null
          : normalizeOptionalString(parsed.unrecognizedReason) ??
            'We could not recognize this medicine name. Please check the spelling or scan the strip photo.',
        language: lang,
      });
    } catch (err) {
      const { status, message } = parseGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/interaction', async (req, res) => {
    try {
      const medA = typeof req.body?.medicineA === 'string' ? req.body.medicineA.trim() : '';
      const medB = typeof req.body?.medicineB === 'string' ? req.body.medicineB.trim() : '';

      if (medA.length < 2 || medA.length > 100 || medB.length < 2 || medB.length > 100) {
        res.status(400).json({ error: 'Please enter both medicine names (2 to 100 characters).' });
        return;
      }

      const lang =
        typeof req.body?.language === 'string' && ALLOWED_LANGUAGES.has(req.body.language)
          ? req.body.language
          : 'en';
      const targetLangName = languageName(lang);
      const ai = getAiClient();

      const prompt = [
        `Check for potential drug-drug interactions between "${medA}" and "${medB}".`,
        `Write the entire response in plain, easy-to-understand ${targetLangName}.`,
        '- status: "safe" if no clinically significant interaction is commonly expected, "caution" if mild/moderate caution or timing separation is needed (or if one name is unclear), "avoid" if combining them poses serious risk (e.g., duplicate active ingredients like two paracetamol brands, severe bleeding risk, etc.).',
        '- summary: 1 short sentence summarizing whether they are safe together.',
        '- details: 2 to 3 short plain-language bullet points explaining why (mentioning duplicate active ingredients if any).',
        '- advice: 1 calm sentence reminding the user to confirm with a doctor or licensed pharmacist.',
      ].join('\n');

      const response = await generateWithFastFallback(ai, {
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              status: { type: Type.STRING },
              summary: { type: Type.STRING },
              details: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              advice: { type: Type.STRING },
            },
            required: ['status', 'summary', 'details', 'advice'],
          },
        },
      });

      const parsed = parseJsonSafely<Record<string, any>>(response.text ?? '{}');
      const valid = new Set(['safe', 'caution', 'avoid']);

      res.json({
        status: valid.has(parsed.status) ? parsed.status : 'caution',
        medicineA: medA,
        medicineB: medB,
        summary: normalizeOptionalString(parsed.summary) ?? '',
        details: Array.isArray(parsed.details)
          ? parsed.details.filter((d: unknown) => typeof d === 'string' && d.trim()).slice(0, 3)
          : [],
        advice:
          normalizeOptionalString(parsed.advice) ??
          'Always verify medicine combinations with a doctor or licensed pharmacist.',
      });
    } catch (err) {
      const { status, message } = parseGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/translate', async (req, res) => {
    try {
      const { result, lookupResult, targetLanguage } = req.body ?? {};
      if (typeof targetLanguage !== 'string' || !ALLOWED_LANGUAGES.has(targetLanguage)) {
        res.status(400).json({ error: 'Invalid target language.' });
        return;
      }

      const targetLangName = languageName(targetLanguage);
      const ai = getAiClient();

      if (lookupResult && typeof lookupResult === 'object') {
        const payload = {
          drugClass: String(lookupResult.drugClass ?? ''),
          composition: String(lookupResult.composition ?? ''),
          usedFor: String(lookupResult.usedFor ?? ''),
          howToTake: String(lookupResult.howToTake ?? ''),
          sideEffects: String(lookupResult.sideEffects ?? ''),
          precautions: String(lookupResult.precautions ?? ''),
          whenToSeeDoctor: String(lookupResult.whenToSeeDoctor ?? ''),
          storage: String(lookupResult.storage ?? ''),
          verificationTips: Array.isArray(lookupResult.verificationTips)
            ? lookupResult.verificationTips.slice(0, 4)
            : [],
          unrecognizedReason: String(lookupResult.unrecognizedReason ?? ''),
        };

        const response = await generateWithFastFallback(ai, {
          contents: `Translate the following medicine information fields accurately into simple, natural ${targetLangName}. Keep brand/chemical names readable.\n\n${JSON.stringify(payload)}`,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                drugClass: { type: Type.STRING },
                composition: { type: Type.STRING },
                usedFor: { type: Type.STRING },
                howToTake: { type: Type.STRING },
                sideEffects: { type: Type.STRING },
                precautions: { type: Type.STRING },
                whenToSeeDoctor: { type: Type.STRING },
                storage: { type: Type.STRING },
                verificationTips: { type: Type.ARRAY, items: { type: Type.STRING } },
                unrecognizedReason: { type: Type.STRING },
              },
              required: [
                'drugClass',
                'composition',
                'usedFor',
                'howToTake',
                'sideEffects',
                'precautions',
                'whenToSeeDoctor',
                'storage',
                'verificationTips',
                'unrecognizedReason',
              ],
            },
          },
        });

        const translated = parseJsonSafely<Record<string, any>>(response.text ?? '{}');
        res.json({
          ...lookupResult,
          drugClass: translated.drugClass || lookupResult.drugClass,
          composition: translated.composition || lookupResult.composition,
          usedFor: translated.usedFor || lookupResult.usedFor,
          howToTake: translated.howToTake || lookupResult.howToTake,
          sideEffects: translated.sideEffects || lookupResult.sideEffects,
          precautions: translated.precautions || lookupResult.precautions,
          whenToSeeDoctor: translated.whenToSeeDoctor || lookupResult.whenToSeeDoctor,
          storage: translated.storage || lookupResult.storage,
          verificationTips: Array.isArray(translated.verificationTips)
            ? translated.verificationTips
            : lookupResult.verificationTips,
          unrecognizedReason: lookupResult.unrecognizedReason
            ? (normalizeOptionalString(translated.unrecognizedReason) ?? lookupResult.unrecognizedReason)
            : null,
          language: targetLanguage,
        });
        return;
      }

      if (!result || typeof result !== 'object') {
        res.status(400).json({ error: 'Invalid result payload.' });
        return;
      }

      const payloadToTranslate = {
        reasons: Array.isArray(result.reasons) ? result.reasons.slice(0, 4) : [],
        nextStep: typeof result.nextStep === 'string' ? result.nextStep : '',
        unclearReason: typeof result.unclearReason === 'string' ? result.unclearReason : '',
        medicineInfo: result.medicineInfo
          ? {
              usedFor: String(result.medicineInfo.usedFor ?? ''),
              howToTake: String(result.medicineInfo.howToTake ?? ''),
              sideEffects: String(result.medicineInfo.sideEffects ?? ''),
              precautions: String(result.medicineInfo.precautions ?? ''),
              whenToSeeDoctor: String(result.medicineInfo.whenToSeeDoctor ?? ''),
              storage: String(result.medicineInfo.storage ?? ''),
            }
          : { usedFor: '', howToTake: '', sideEffects: '', precautions: '', whenToSeeDoctor: '', storage: '' },
      };

      const response = await generateWithFastFallback(ai, {
        contents: `Translate the following medicine check text fields accurately into simple, natural ${targetLangName}. Keep medicine brand names recognizable and keep safety advice accurate.\n\n${JSON.stringify(payloadToTranslate)}`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reasons: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              nextStep: { type: Type.STRING },
              unclearReason: { type: Type.STRING },
              medicineInfo: {
                type: Type.OBJECT,
                properties: {
                  usedFor: { type: Type.STRING },
                  howToTake: { type: Type.STRING },
                  sideEffects: { type: Type.STRING },
                  precautions: { type: Type.STRING },
                  whenToSeeDoctor: { type: Type.STRING },
                  storage: { type: Type.STRING },
                },
                required: [
                  'usedFor',
                  'howToTake',
                  'sideEffects',
                  'precautions',
                  'whenToSeeDoctor',
                  'storage',
                ],
              },
            },
            required: ['reasons', 'nextStep', 'unclearReason', 'medicineInfo'],
          },
        },
      });

      const translated = parseJsonSafely<Record<string, any>>(response.text ?? '{}');
      res.json({
        ...result,
        reasons: Array.isArray(translated.reasons) ? translated.reasons : result.reasons,
        nextStep: typeof translated.nextStep === 'string' && translated.nextStep ? translated.nextStep : result.nextStep,
        unclearReason: result.unclearReason
          ? (normalizeOptionalString(translated.unclearReason) ?? result.unclearReason)
          : null,
        medicineInfo: result.medicineInfo
          ? {
              usedFor: translated.medicineInfo?.usedFor || result.medicineInfo.usedFor,
              howToTake: translated.medicineInfo?.howToTake || result.medicineInfo.howToTake,
              sideEffects: translated.medicineInfo?.sideEffects || result.medicineInfo.sideEffects,
              precautions: translated.medicineInfo?.precautions || result.medicineInfo.precautions,
              whenToSeeDoctor: translated.medicineInfo?.whenToSeeDoctor || result.medicineInfo.whenToSeeDoctor,
              storage: translated.medicineInfo?.storage || result.medicineInfo.storage,
            }
          : null,
        language: targetLanguage,
      });
    } catch (err) {
      const { status, message } = parseGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/tts', async (req, res) => {
    try {
      const { text, language, slow } = req.body ?? {};
      if (typeof text !== 'string' || !text.trim()) {
        res.status(400).json({ error: 'Text is required for audio.' });
        return;
      }

      const clippedText = text.trim().slice(0, 1500);
      const lang = typeof language === 'string' && ALLOWED_LANGUAGES.has(language) ? language : 'en';
      const pacePrefix = slow ? 'Speak slowly, calmly, and clearly for an older listener. ' : '';
      const styleHint =
        lang === 'kn'
          ? `${pacePrefix}Calm, clear, patient-friendly Kannada speaker`
          : lang === 'hi'
            ? `${pacePrefix}Calm, clear, patient-friendly Hindi speaker`
            : `${pacePrefix}Calm, clear, reassuring medical guide`;

      const ai = getAiClient();
      const response = await callWithRetry(() =>
        withTimeout(
          ai.models.generateContent({
            model: 'gemini-3.8-flash-lite-tts',
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: clippedText,
                    speechMetadata: {
                      style: styleHint,
                    },
                  },
                ],
              },
            ],
            config: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: 'Kore' },
                },
              },
            },
          }),
          15_000
        )
      );

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        res.status(502).json({ error: 'Unable to generate audio right now.' });
        return;
      }

      res.json({ audioBase64: base64Audio, mimeType: 'audio/wav' });
    } catch (err) {
      const { status, message } = parseGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    if (err?.type === 'entity.too.large' || err?.status === 413) {
      res.status(413).json({ error: 'This photo is too large. Please choose a smaller image under 8 MB.' });
      return;
    }
    if (err?.type === 'entity.parse.failed' || err instanceof SyntaxError) {
      res.status(400).json({ error: 'Invalid request data. Please try again.' });
      return;
    }
    if (req.path.startsWith('/api/')) {
      res.status(500).json({ error: 'Could not complete the request right now. Please try again.' });
      return;
    }
    next(err);
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Pharma-Guard server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Pharma-Guard server:', err);
  process.exit(1);
});
