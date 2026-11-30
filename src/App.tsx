import { type ChangeEvent, type DragEvent, type FormEvent, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CalendarCheck,
  Camera,
  Check,
  ChevronRight,
  Clock,
  Flag,
  Loader2,
  Mic,
  MicOff,
  Moon,
  Pill,
  Plus,
  Search,
  ShieldCheck,
  Sun,
  Trash2,
  Type as TypeIcon,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { motion } from 'motion/react';
import { CameraModal } from './components/CameraModal';
import { ResultCard } from './components/ResultCard';
import { TabletLookupCard } from './components/TabletLookupCard';
import { TRANSLATIONS } from './i18n';
import type {
  AnalysisResult,
  DailyMedicineItem,
  DailyTimeSlot,
  Language,
  ScanHistoryItem,
  ScanStatus,
  TabletLookupResult,
  ThemeMode,
} from './types';

const HISTORY_STORAGE_KEY = 'pharma_guard_history_v1';
const DAILY_STORAGE_KEY = 'pharma_guard_daily_v1';
const LANGUAGE_STORAGE_KEY = 'pharma_guard_lang_v1';
const THEME_STORAGE_KEY = 'pharma_guard_theme_v1';
const SENIOR_TEXT_STORAGE_KEY = 'pharma_guard_senior_text_v1';
const MAX_HISTORY_ITEMS = 5;
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const QUICK_TABLET_EXAMPLES = ['Dolo 650', 'Thyronorm 50', 'Telma 40'];

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function loadStoredLanguage(): Language {
  try {
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (saved === 'en' || saved === 'kn' || saved === 'hi') return saved;
  } catch {
    // ignore storage failures
  }
  return 'en';
}

function loadStoredTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore
  }
  return 'light';
}

function loadStoredSeniorMode(): boolean {
  try {
    return localStorage.getItem(SENIOR_TEXT_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function loadHistory(): ScanHistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, MAX_HISTORY_ITEMS) : [];
  } catch {
    return [];
  }
}

function saveHistory(items: ScanHistoryItem[]): void {
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(items.slice(0, MAX_HISTORY_ITEMS)));
  } catch {
    // ignore quota failures gracefully
  }
}

function loadDailyMedicines(): DailyMedicineItem[] {
  try {
    const raw = localStorage.getItem(DAILY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveDailyMedicines(items: DailyMedicineItem[]): void {
  try {
    localStorage.setItem(DAILY_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read file'));
      }
    };
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });
}

async function compressImageFile(file: File): Promise<{ previewDataUrl: string; thumbnailDataUrl: string }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Invalid image'));
      el.src = objectUrl;
    });

    const maxMainDim = 1600;
    let mainW = img.naturalWidth || img.width;
    let mainH = img.naturalHeight || img.height;
    if (mainW > maxMainDim || mainH > maxMainDim) {
      const ratio = Math.min(maxMainDim / mainW, maxMainDim / mainH);
      mainW = Math.round(mainW * ratio);
      mainH = Math.round(mainH * ratio);
    }

    const mainCanvas = document.createElement('canvas');
    mainCanvas.width = mainW;
    mainCanvas.height = mainH;
    const mainCtx = mainCanvas.getContext('2d');
    if (!mainCtx) throw new Error('Canvas unavailable');
    mainCtx.drawImage(img, 0, 0, mainW, mainH);
    const previewDataUrl = mainCanvas.toDataURL('image/jpeg', 0.88);

    const thumbSize = 180;
    const thumbRatio = Math.min(thumbSize / mainW, thumbSize / mainH, 1);
    const thumbCanvas = document.createElement('canvas');
    thumbCanvas.width = Math.max(1, Math.round(mainW * thumbRatio));
    thumbCanvas.height = Math.max(1, Math.round(mainH * thumbRatio));
    const thumbCtx = thumbCanvas.getContext('2d');
    if (thumbCtx) {
      thumbCtx.drawImage(mainCanvas, 0, 0, thumbCanvas.width, thumbCanvas.height);
    }
    const thumbnailDataUrl = thumbCanvas.toDataURL('image/jpeg', 0.7);

    return { previewDataUrl, thumbnailDataUrl };
  } catch {
    // Fallback for formats like HEIC where browser canvas decoding may not support <img>
    const rawDataUrl = await readFileAsDataUrl(file);
    return { previewDataUrl: rawDataUrl, thumbnailDataUrl: rawDataUrl };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function createThumbnailFromDataUrl(dataUrl: string): Promise<string> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Invalid image'));
    el.src = dataUrl;
  });

  const thumbSize = 180;
  const ratio = Math.min(thumbSize / img.width, thumbSize / img.height, 1);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.width * ratio));
  canvas.height = Math.max(1, Math.round(img.height * ratio));
  const ctx = canvas.getContext('2d');
  if (!ctx) return dataUrl;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.7);
}

function splitDataUrl(dataUrl: string): { base64: string; mimeType: string } {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) {
    return { base64: dataUrl, mimeType: 'image/jpeg' };
  }
  return { mimeType: match[1], base64: match[2] };
}

function statusDotTextClass(status: ScanStatus): string {
  if (status === 'likely_genuine') return 'text-emerald-700 dark:text-emerald-400';
  if (status === 'suspicious') return 'text-amber-700 dark:text-amber-400';
  if (status === 'do_not_use') return 'text-red-700 dark:text-red-400';
  return 'text-slate-600 dark:text-slate-400';
}

function formatScanTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function App() {
  const [language, setLanguage] = useState<Language>(loadStoredLanguage);
  const [theme, setTheme] = useState<ThemeMode>(loadStoredTheme);
  const [seniorMode, setSeniorMode] = useState<boolean>(loadStoredSeniorMode);

  const [stage, setStage] = useState<
    'idle' | 'preview' | 'analyzing' | 'searching' | 'result' | 'lookup'
  >('idle');
  const [tabletQuery, setTabletQuery] = useState('');
  const [isListeningVoice, setIsListeningVoice] = useState(false);

  const [imagePreviewUrl, setImagePreviewUrl] = useState<string>('');
  const [thumbnailUrl, setThumbnailUrl] = useState<string>('');
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [lookupResult, setLookupResult] = useState<TabletLookupResult | null>(null);
  const [activeScanId, setActiveScanId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);

  const [history, setHistory] = useState<ScanHistoryItem[]>(loadHistory);
  const [dailyMedicines, setDailyMedicines] = useState<DailyMedicineItem[]>(loadDailyMedicines);
  const [dailyInputName, setDailyInputName] = useState('');
  const [dailyInputSlot, setDailyInputSlot] = useState<DailyTimeSlot>('morning');
  const [dailyError, setDailyError] = useState<string | null>(null);
  const [dailyAudioState, setDailyAudioState] = useState<'idle' | 'loading' | 'playing'>('idle');
  const dailyAudioRef = useRef<HTMLAudioElement | null>(null);

  const [weeklyReportsCount, setWeeklyReportsCount] = useState<number>(0);
  const [isReporting, setIsReporting] = useState(false);
  const [reportedScanIds, setReportedScanIds] = useState<Record<string, boolean>>({});

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recognitionRef = useRef<any>(null);
  const t = TRANSLATIONS[language];
  const todayIso = getTodayIso();

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.classList.toggle('senior-large', seniorMode);
    try {
      localStorage.setItem(SENIOR_TEXT_STORAGE_KEY, String(seniorMode));
    } catch {
      // ignore
    }
  }, [seniorMode]);

  useEffect(() => {
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    } catch {
      // ignore
    }
  }, [language]);

  useEffect(() => {
    let mounted = true;
    fetch('/api/reports')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (mounted && data && typeof data.weeklyCount === 'number') {
          setWeeklyReportsCount(data.weeklyCount);
        }
      })
      .catch(() => {
        // fail quietly on initial count fetch
      });

    fetch('/api/daily-medicines')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (mounted && data && Array.isArray(data.items) && data.items.length > 0) {
          setDailyMedicines(data.items);
          saveDailyMedicines(data.items);
        }
      })
      .catch(() => {
        // fallback to localStorage items silently
      });
    return () => {
      mounted = false;
      if (dailyAudioRef.current) {
        dailyAudioRef.current.pause();
        dailyAudioRef.current = null;
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  async function handleLanguageChange(newLang: Language) {
    setLanguage(newLang);

    if (stage === 'result' && result && result.language !== newLang) {
      setIsTranslating(true);
      try {
        const res = await fetch('/api/translate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ result, targetLanguage: newLang }),
        });
        if (res.ok) {
          const translated: AnalysisResult = await res.json();
          setResult(translated);
          if (activeScanId) {
            setHistory((prev) => {
              const updated = prev.map((item) =>
                item.id === activeScanId ? { ...item, result: translated } : item
              );
              saveHistory(updated);
              return updated;
            });
          }
        }
      } catch {
        // Keep current text if translation fails
      } finally {
        setIsTranslating(false);
      }
    } else if (stage === 'lookup' && lookupResult && lookupResult.language !== newLang) {
      setIsTranslating(true);
      try {
        const res = await fetch('/api/translate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lookupResult, targetLanguage: newLang }),
        });
        if (res.ok) {
          const translated: TabletLookupResult = await res.json();
          setLookupResult(translated);
          if (activeScanId) {
            setHistory((prev) => {
              const updated = prev.map((item) =>
                item.id === activeScanId ? { ...item, lookupResult: translated } : item
              );
              saveHistory(updated);
              return updated;
            });
          }
        }
      } catch {
        // Keep current text if translation fails
      } finally {
        setIsTranslating(false);
      }
    }
  }

  async function processSelectedFile(file: File) {
    setErrorMessage(null);
    if (!file.type.startsWith('image/')) {
      setErrorMessage(t.errorInvalidFile);
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setErrorMessage(t.errorTooLarge);
      return;
    }

    try {
      const { previewDataUrl, thumbnailDataUrl } = await compressImageFile(file);
      setImagePreviewUrl(previewDataUrl);
      setThumbnailUrl(thumbnailDataUrl);
      setResult(null);
      setLookupResult(null);
      setActiveScanId(null);
      setStage('preview');
    } catch {
      setErrorMessage(t.errorInvalidFile);
    }
  }

  function handleFileInputChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) {
      processSelectedFile(file);
    }
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processSelectedFile(file);
    }
  }

  async function handleCameraCapture(dataUrl: string) {
    setShowCamera(false);
    setErrorMessage(null);
    try {
      const thumb = await createThumbnailFromDataUrl(dataUrl);
      setImagePreviewUrl(dataUrl);
      setThumbnailUrl(thumb);
      setResult(null);
      setLookupResult(null);
      setActiveScanId(null);
      setStage('preview');
    } catch {
      setErrorMessage(t.errorGeneric);
    }
  }

  async function handleAnalyze() {
    if (!imagePreviewUrl) return;
    setErrorMessage(null);
    setStage('analyzing');

    try {
      const { base64, mimeType } = splitDataUrl(imagePreviewUrl);
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType,
          language,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || t.errorGeneric);
      }

      const analysisResult = data as AnalysisResult;
      const newId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const historyItem: ScanHistoryItem = {
        id: newId,
        kind: 'scan',
        scannedAt: new Date().toISOString(),
        thumbnailDataUrl: thumbnailUrl || imagePreviewUrl,
        result: analysisResult,
      };

      setResult(analysisResult);
      setLookupResult(null);
      setActiveScanId(newId);
      setStage('result');

      setHistory((prev) => {
        const next = [historyItem, ...prev].slice(0, MAX_HISTORY_ITEMS);
        saveHistory(next);
        return next;
      });
    } catch (err) {
      const msg = err instanceof Error && err.message ? err.message : t.errorGeneric;
      setErrorMessage(msg);
      setStage('preview');
    }
  }

  async function runTabletLookup(nameToSearch: string) {
    const trimmed = nameToSearch.trim();
    if (trimmed.length < 2) {
      setErrorMessage(t.errorEmptyTablet);
      return;
    }

    setErrorMessage(null);
    setTabletQuery(trimmed);
    setStage('searching');

    try {
      const response = await fetch('/api/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tabletName: trimmed,
          language,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || t.errorGeneric);
      }

      const lookupData = data as TabletLookupResult;
      const newId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const historyItem: ScanHistoryItem = {
        id: newId,
        kind: 'lookup',
        scannedAt: new Date().toISOString(),
        thumbnailDataUrl: '',
        lookupResult: lookupData,
      };

      setLookupResult(lookupData);
      setResult(null);
      setActiveScanId(newId);
      setStage('lookup');

      setHistory((prev) => {
        const next = [historyItem, ...prev].slice(0, MAX_HISTORY_ITEMS);
        saveHistory(next);
        return next;
      });
    } catch (err) {
      const msg = err instanceof Error && err.message ? err.message : t.errorGeneric;
      setErrorMessage(msg);
      setStage('idle');
    }
  }

  function handleTabletSearchSubmit(e: FormEvent) {
    e.preventDefault();
    runTabletLookup(tabletQuery);
  }

  function handleVoiceSearch() {
    if (isListeningVoice && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      setIsListeningVoice(false);
      return;
    }

    const SpeechRecognitionApi =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognitionApi) {
      setErrorMessage(t.voiceNotSupported);
      return;
    }

    setErrorMessage(null);
    const recognition = new SpeechRecognitionApi();
    recognitionRef.current = recognition;
    recognition.lang = language === 'kn' ? 'kn-IN' : language === 'hi' ? 'hi-IN' : 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setIsListeningVoice(true);
    recognition.onend = () => setIsListeningVoice(false);
    recognition.onerror = () => {
      setIsListeningVoice(false);
    };
    recognition.onresult = (event: any) => {
      const spoken = event?.results?.[0]?.[0]?.transcript;
      if (typeof spoken === 'string' && spoken.trim()) {
        setTabletQuery(spoken.trim());
        runTabletLookup(spoken.trim());
      }
    };

    try {
      recognition.start();
    } catch {
      setIsListeningVoice(false);
      setErrorMessage(t.voiceNotSupported);
    }
  }

  function handleAddToDaily(name: string, subtitle: string, slot: DailyTimeSlot) {
    const cleanName = name.trim();
    if (!cleanName) return;

    setDailyError(null);
    setDailyMedicines((prev) => {
      const exists = prev.some(
        (m) => m.name.toLowerCase() === cleanName.toLowerCase() && m.slot === slot
      );
      if (exists) return prev;
      const next: DailyMedicineItem[] = [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: cleanName,
          subtitle: subtitle.slice(0, 70),
          slot,
          lastTakenDate: null,
        },
        ...prev,
      ];
      saveDailyMedicines(next);
      return next;
    });

    fetch('/api/daily-medicines', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: cleanName,
        subtitle: subtitle.slice(0, 70),
        slot,
      }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && data.item) {
          setDailyMedicines((prev) => {
            const next = prev.map((m) =>
              m.name.toLowerCase() === cleanName.toLowerCase() && m.slot === slot
                ? (data.item as DailyMedicineItem)
                : m
            );
            saveDailyMedicines(next);
            return next;
          });
        }
      })
      .catch(() => {
        // already updated in local state and localStorage
      });
  }

  function handleDirectAddDaily(e: FormEvent) {
    e.preventDefault();
    const cleaned = dailyInputName.trim();
    if (!cleaned) {
      setDailyError(t.dailyEmptyError);
      return;
    }
    handleAddToDaily(cleaned, '', dailyInputSlot);
    setDailyInputName('');
  }

  function handleToggleDailyTaken(id: string) {
    const current = dailyMedicines.find((m) => m.id === id);
    const nextTakenDate = current?.lastTakenDate === todayIso ? null : todayIso;

    setDailyMedicines((prev) => {
      const next = prev.map((item) =>
        item.id === id ? { ...item, lastTakenDate: nextTakenDate } : item
      );
      saveDailyMedicines(next);
      return next;
    });

    fetch(`/api/daily-medicines/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lastTakenDate: nextTakenDate }),
    }).catch(() => {});
  }

  function handleRemoveDaily(id: string) {
    setDailyMedicines((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveDailyMedicines(next);
      return next;
    });

    fetch(`/api/daily-medicines/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }).catch(() => {});
  }

  async function handleListenDailyList() {
    if (dailyAudioState === 'playing' || dailyAudioState === 'loading') {
      if (dailyAudioRef.current) {
        dailyAudioRef.current.pause();
        dailyAudioRef.current = null;
      }
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      setDailyAudioState('idle');
      return;
    }

    if (dailyMedicines.length === 0) return;

    const lines = dailyMedicines.map((item) => {
      const taken = item.lastTakenDate === todayIso ? t.takenTodayLabel : t.markTakenLabel;
      return `${t.dailySlotLabels[item.slot]}: ${item.name} (${taken}).`;
    });
    const speechText = `${t.dailyMedicinesTitle}. ${lines.join(' ')}`;

    setDailyAudioState('loading');
    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: speechText, language, slow: true }),
      });
      if (!res.ok) throw new Error('TTS failed');
      const data = await res.json();
      if (!data.audioBase64) throw new Error('No audio');

      const audio = new Audio(`data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`);
      dailyAudioRef.current = audio;
      audio.onended = () => setDailyAudioState('idle');
      audio.onerror = () => setDailyAudioState('idle');
      await audio.play();
      setDailyAudioState('playing');
    } catch {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(speechText);
        u.lang = language === 'kn' ? 'kn-IN' : language === 'hi' ? 'hi-IN' : 'en-IN';
        u.rate = 0.85;
        u.onend = () => setDailyAudioState('idle');
        u.onerror = () => setDailyAudioState('idle');
        setDailyAudioState('playing');
        window.speechSynthesis.speak(u);
      } else {
        setDailyAudioState('idle');
      }
    }
  }

  async function handleReportSuspicious() {
    if (!result || isReporting) return;
    const scanKey = activeScanId || 'current';
    if (reportedScanIds[scanKey]) return;

    setIsReporting(true);
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: result.status,
          brandName: result.extracted.brandName || result.extracted.genericName || null,
        }),
      });

      if (!res.ok) {
        throw new Error(t.errorGeneric);
      }

      const data = await res.json();
      if (typeof data.weeklyCount === 'number') {
        setWeeklyReportsCount(data.weeklyCount);
      }
      setReportedScanIds((prev) => ({ ...prev, [scanKey]: true }));
      if (activeScanId) {
        setHistory((prev) => {
          const updated = prev.map((item) =>
            item.id === activeScanId ? { ...item, reported: true } : item
          );
          saveHistory(updated);
          return updated;
        });
      }
    } catch {
      setErrorMessage(t.errorGeneric);
    } finally {
      setIsReporting(false);
    }
  }

  function handleSelectHistoryItem(item: ScanHistoryItem) {
    setErrorMessage(null);
    setActiveScanId(item.id);

    if (item.kind === 'lookup' && item.lookupResult) {
      setResult(null);
      setLookupResult(item.lookupResult);
      setStage('lookup');

      if (item.lookupResult.language !== language) {
        setIsTranslating(true);
        fetch('/api/translate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lookupResult: item.lookupResult, targetLanguage: language }),
        })
          .then((res) => (res.ok ? res.json() : null))
          .then((translated) => {
            if (translated) setLookupResult(translated);
          })
          .catch(() => {})
          .finally(() => setIsTranslating(false));
      }
      return;
    }

    if (item.result) {
      setLookupResult(null);
      setImagePreviewUrl(item.thumbnailDataUrl);
      setThumbnailUrl(item.thumbnailDataUrl);
      setResult(item.result);
      if (item.reported) {
        setReportedScanIds((prev) => ({ ...prev, [item.id]: true }));
      }
      setStage('result');

      if (item.result.language !== language) {
        setIsTranslating(true);
        fetch('/api/translate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ result: item.result, targetLanguage: language }),
        })
          .then((res) => (res.ok ? res.json() : null))
          .then((translated) => {
            if (translated) setResult(translated);
          })
          .catch(() => {})
          .finally(() => setIsTranslating(false));
      }
    }
  }

  function handleClearHistory() {
    setHistory([]);
    try {
      localStorage.removeItem(HISTORY_STORAGE_KEY);
    } catch {
      // ignore
    }
  }

  function handleReset() {
    setStage('idle');
    setImagePreviewUrl('');
    setThumbnailUrl('');
    setResult(null);
    setLookupResult(null);
    setActiveScanId(null);
    setErrorMessage(null);
  }

  const isCurrentScanReported = Boolean(
    activeScanId ? reportedScanIds[activeScanId] : reportedScanIds['current']
  );

  return (
    <div className="min-h-screen bg-white text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileInputChange}
        className="hidden"
        aria-hidden="true"
      />

      {/* Camera Capture Modal */}
      {showCamera && (
        <CameraModal
          t={t}
          onCapture={handleCameraCapture}
          onSwitchToUpload={() => {
            setShowCamera(false);
            fileInputRef.current?.click();
          }}
          onClose={() => setShowCamera(false)}
        />
      )}

      {/* Clean Single-Row Top Header */}
      <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/90 print:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-4 sm:px-6 sm:py-3">
          <button
            type="button"
            onClick={handleReset}
            className="flex min-h-[44px] items-center gap-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <span className="text-base font-bold tracking-tight text-slate-900 sm:text-lg dark:text-slate-100">
              {t.appName}
            </span>
          </button>

          {/* Right Controls: Language + Large Text (A+) + Light/Dark Toggle at Top End */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Language Segmented Control */}
            <div
              className="flex items-center gap-0.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-900 shrink-0"
              role="group"
              aria-label="Language"
            >
              {(
                [
                  { code: 'en', label: 'EN', fullLabel: 'English' },
                  { code: 'kn', label: 'ಕನ್ನಡ', fullLabel: 'ಕನ್ನಡ' },
                  { code: 'hi', label: 'हिन्दी', fullLabel: 'हिन्दी' },
                ] as const
              ).map((opt) => {
                const active = language === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => handleLanguageChange(opt.code)}
                    className={`min-h-[36px] rounded-lg px-2 py-1 text-xs font-semibold transition-colors sm:px-3 sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-white text-blue-700 shadow-xs dark:bg-slate-800 dark:text-blue-400'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                    }`}
                  >
                    <span className="sm:hidden">{opt.label}</span>
                    <span className="hidden sm:inline">{opt.fullLabel}</span>
                  </button>
                );
              })}
            </div>

            {/* Senior Large Text Toggle (A+) */}
            <button
              type="button"
              onClick={() => setSeniorMode((prev) => !prev)}
              aria-pressed={seniorMode}
              title={t.largeTextToggleLabel}
              className={`inline-flex min-h-[40px] items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors sm:px-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0 ${
                seniorMode
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <TypeIcon className="h-3.5 w-3.5" />
              <span>A+</span>
            </button>

            {/* Light / Dark Mode Toggle at Top End */}
            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
              aria-label={theme === 'light' ? t.themeToggleToDark : t.themeToggleToLight}
              title={theme === 'light' ? t.themeToggleToDark : t.themeToggleToLight}
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-slate-800 dark:bg-slate-900 dark:text-amber-300 dark:hover:bg-slate-800 shrink-0"
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Single-Screen Workspace */}
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        {/* Quiet Headline */}
        <div className="mb-8 max-w-2xl space-y-2 print:hidden">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-slate-100 [text-wrap:balance]">
            {t.heroTitle}
          </h1>
          <p className="text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
            {t.heroSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Primary Scanner / Preview / Lookup / Result Column */}
          <section className="lg:col-span-7 space-y-5 print:col-span-12" aria-live="polite">
            {errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-900 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200"
              >
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-400" />
                <div className="space-y-1 text-sm">
                  <p className="font-semibold">{t.errorTitle}</p>
                  <p className="text-red-800 dark:text-red-200">{errorMessage}</p>
                </div>
              </div>
            )}

            {stage === 'idle' && (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`rounded-3xl border bg-white p-6 shadow-sm transition-colors sm:p-10 dark:bg-slate-900 ${
                  isDragging
                    ? 'border-blue-500 bg-blue-50/40 dark:border-blue-400 dark:bg-blue-950/30'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="mx-auto flex max-w-lg flex-col items-center space-y-6 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
                    <Camera className="h-8 w-8" />
                  </div>

                  <div className="w-full space-y-3">
                    <button
                      type="button"
                      onClick={() => setShowCamera(true)}
                      className="flex min-h-[56px] w-full items-center justify-center gap-3 rounded-2xl bg-blue-600 px-8 py-4 text-lg font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap"
                    >
                      <Camera className="h-5 w-5" />
                      <span>{t.scanMedicineBtn}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-6 py-3 text-base font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap"
                    >
                      <Upload className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                      <span>{t.uploadPhoto}</span>
                    </button>
                  </div>

                  <p className="text-sm text-slate-500 dark:text-slate-400">{t.dropHint}</p>

                  {/* Divider */}
                  <div className="flex w-full items-center gap-3 pt-1">
                    <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {t.orDivider}
                    </span>
                    <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                  </div>

                  {/* Direct Tablet Name Search + Voice Input for Seniors */}
                  <form onSubmit={handleTabletSearchSubmit} className="w-full space-y-3 text-left">
                    <label
                      htmlFor="tablet-search-input"
                      className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
                    >
                      {t.searchTabletLabel}
                    </label>
                    <div className="flex flex-col gap-2.5 sm:flex-row">
                      <div className="relative flex flex-1">
                        <input
                          id="tablet-search-input"
                          type="text"
                          value={tabletQuery}
                          onChange={(e) => setTabletQuery(e.target.value)}
                          placeholder={t.searchTabletPlaceholder}
                          className="min-h-[48px] w-full rounded-2xl border border-slate-200 bg-slate-50/70 py-3 pl-4 pr-12 text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500 dark:focus:bg-slate-950"
                        />
                        <button
                          type="button"
                          onClick={handleVoiceSearch}
                          aria-label={isListeningVoice ? t.listeningLabel : t.speakTabletBtn}
                          title={t.speakTabletBtn}
                          className={`absolute right-1.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-xl transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 ${
                            isListeningVoice
                              ? 'bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-400'
                              : 'text-slate-500 hover:bg-slate-200/70 hover:text-blue-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-blue-400'
                          }`}
                        >
                          {isListeningVoice ? (
                            <MicOff className="h-4 w-4" />
                          ) : (
                            <Mic className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                      <button
                        type="submit"
                        className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-blue-600 bg-blue-50 px-5 py-3 text-base font-semibold text-blue-700 transition-colors hover:bg-blue-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-blue-500 dark:bg-blue-950/60 dark:text-blue-300 dark:hover:bg-blue-950 whitespace-nowrap shrink-0"
                      >
                        <Search className="h-4 w-4" />
                        <span>{t.searchTabletBtn}</span>
                      </button>
                    </div>

                    {isListeningVoice && (
                      <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                        {t.listeningLabel}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      <span>{t.tryExamplesLabel}</span>
                      {QUICK_TABLET_EXAMPLES.map((name) => (
                        <button
                          key={name}
                          type="button"
                          onClick={() => runTabletLookup(name)}
                          className="min-h-[34px] rounded-lg px-2 py-1 font-medium text-blue-600 transition-colors hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 dark:text-blue-400 dark:hover:bg-slate-800"
                        >
                          {name}
                        </button>
                      ))}
                    </div>
                  </form>

                  <div className="w-full rounded-2xl border border-slate-100 bg-slate-50/80 p-4 text-left dark:border-slate-800 dark:bg-slate-950/50">
                    <p className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {t.photoTipsTitle}
                    </p>
                    <ul className="space-y-1 text-sm text-slate-600 dark:text-slate-400">
                      <li>• {t.photoTip1}</li>
                      <li>• {t.photoTip2}</li>
                      <li>• {t.photoTip3}</li>
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {stage === 'preview' && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18 }}
                className="space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-center justify-between gap-4">
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                    {t.previewTitle}
                  </h2>
                </div>

                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950">
                  <img
                    src={imagePreviewUrl}
                    alt="Medicine label preview"
                    className="mx-auto max-h-[380px] w-full object-contain"
                  />
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3 text-base font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap"
                  >
                    <Upload className="h-4 w-4" />
                    <span>{t.changePhotoBtn}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleAnalyze}
                    className="flex min-h-[52px] flex-[2] items-center justify-center gap-2 rounded-2xl bg-blue-600 px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap"
                  >
                    <ShieldCheck className="h-5 w-5" />
                    <span>{t.analyzeBtn}</span>
                  </button>
                </div>
              </motion.div>
            )}

            {stage === 'analyzing' && (
              <div className="space-y-6 rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-12 dark:border-slate-800 dark:bg-slate-900">
                <div className="relative mx-auto h-36 w-36 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950">
                  {imagePreviewUrl && (
                    <img
                      src={imagePreviewUrl}
                      alt="Medicine being checked"
                      className="h-full w-full object-cover opacity-75"
                    />
                  )}
                  <motion.div
                    initial={{ y: '-100%' }}
                    animate={{ y: '100%' }}
                    transition={{ repeat: Infinity, duration: 1.4, ease: 'easeInOut' }}
                    className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-transparent via-blue-500/25 to-blue-600/50"
                  />
                </div>

                <div className="mx-auto max-w-sm space-y-2">
                  <div className="flex items-center justify-center gap-2 text-blue-600 dark:text-blue-400">
                    <Loader2 className="h-5 w-5 animate-spin" />
                    <span className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                      {t.analyzingTitle}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {t.analyzingSubtitle}
                  </p>
                </div>
              </div>
            )}

            {stage === 'searching' && (
              <div className="space-y-5 rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-12 dark:border-slate-800 dark:bg-slate-900">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
                  <Loader2 className="h-7 w-7 animate-spin" />
                </div>
                <div className="mx-auto max-w-sm space-y-2">
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                    {t.searchingTabletTitle}
                  </h2>
                  <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {t.searchingTabletSubtitle}
                  </p>
                </div>
              </div>
            )}

            {stage === 'result' && result && (
              <ResultCard
                result={result}
                language={language}
                t={t}
                imagePreviewUrl={imagePreviewUrl}
                isReported={isCurrentScanReported}
                isReporting={isReporting}
                isTranslating={isTranslating}
                seniorMode={seniorMode}
                onAddToDaily={handleAddToDaily}
                onReportSuspicious={handleReportSuspicious}
                onReset={handleReset}
              />
            )}

            {stage === 'lookup' && lookupResult && (
              <TabletLookupCard
                lookup={lookupResult}
                language={language}
                t={t}
                isTranslating={isTranslating}
                seniorMode={seniorMode}
                onAddToDaily={handleAddToDaily}
                onReset={handleReset}
              />
            )}
          </section>

          {/* Secondary Column: Daily Medicines (Seniors) + Community Watch + Recent Checks + Helpline */}
          <aside className="lg:col-span-5 space-y-6 print:hidden">
            {/* My Daily Medicines Checklist (Senior-Friendly) */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CalendarCheck className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {t.dailyMedicinesTitle}
                  </h2>
                </div>

                {dailyMedicines.length > 0 && (
                  <button
                    type="button"
                    onClick={handleListenDailyList}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-50 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-400 dark:hover:bg-slate-700 whitespace-nowrap"
                  >
                    {dailyAudioState === 'loading' ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : dailyAudioState === 'playing' ? (
                      <VolumeX className="h-3.5 w-3.5" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5" />
                    )}
                    <span>{t.dailyListenBtn}</span>
                  </button>
                )}
              </div>

              <form onSubmit={handleDirectAddDaily} className="mb-4 space-y-2.5">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={dailyInputName}
                    onChange={(e) => {
                      setDailyInputName(e.target.value);
                      if (dailyError) setDailyError(null);
                    }}
                    placeholder={t.dailyInputPlaceholder}
                    aria-label={t.dailyMedicinesTitle}
                    className="min-h-[44px] flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500"
                  />
                  <button
                    type="submit"
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-4 w-4" />
                    <span>{t.dailyAddBtn}</span>
                  </button>
                </div>

                <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                  {(['morning', 'afternoon', 'night'] as const).map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setDailyInputSlot(slot)}
                      className={`min-h-[34px] flex-1 rounded-lg px-2 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                        dailyInputSlot === slot
                          ? 'bg-white text-blue-700 shadow-xs dark:bg-slate-900 dark:text-blue-400'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100'
                      }`}
                    >
                      {t.dailySlotLabels[slot]}
                    </button>
                  ))}
                </div>

                {dailyError && (
                  <p className="text-xs font-medium text-red-700 dark:text-red-400">{dailyError}</p>
                )}
              </form>

              {dailyMedicines.length === 0 ? (
                <p className="py-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                  {t.dailyMedicinesEmpty}
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {dailyMedicines.map((item) => {
                    const isTaken = item.lastTakenDate === todayIso;
                    return (
                      <li key={item.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                        <button
                          type="button"
                          onClick={() => handleToggleDailyTaken(item.id)}
                          aria-pressed={isTaken}
                          className={`flex min-h-[48px] flex-1 items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors ${
                            isTaken
                              ? 'bg-emerald-50/70 dark:bg-emerald-950/30'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                          }`}
                        >
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                              isTaken
                                ? 'border-emerald-600 bg-emerald-600 text-white'
                                : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-800'
                            }`}
                          >
                            {isTaken && <Check className="h-4 w-4" />}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p
                              className={`truncate text-sm font-semibold ${
                                isTaken
                                  ? 'text-emerald-800 line-through dark:text-emerald-300'
                                  : 'text-slate-900 dark:text-slate-100'
                              }`}
                            >
                              {item.name}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                              <span className="font-medium text-blue-700 dark:text-blue-400">
                                {t.dailySlotLabels[item.slot]}
                              </span>
                              <span aria-hidden="true"> · </span>
                              <span>{isTaken ? t.takenTodayLabel : t.markTakenLabel}</span>
                            </p>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRemoveDaily(item.id)}
                          aria-label={t.removeDailyLabel}
                          title={t.removeDailyLabel}
                          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-red-600 dark:hover:bg-slate-800 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Anonymous Community Reports Card */}
            <div className="rounded-3xl border border-slate-200 bg-slate-50/60 p-6 dark:border-slate-800 dark:bg-slate-900/70">
              <div className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-400">
                  <Flag className="h-5 w-5" />
                </span>
                <div className="space-y-1">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {t.communityReportsTitle}
                  </h2>
                  <p className="text-lg font-bold tabular-nums text-blue-700 dark:text-blue-400">
                    {t.reportsThisWeek(weeklyReportsCount)}
                  </p>
                  <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {t.communityReportsSub}
                  </p>
                </div>
              </div>
            </div>

            {/* Device History (Last 5 Scans & Lookups) */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {t.historyTitle}
                  </h2>
                </div>

                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearHistory}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 whitespace-nowrap"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>{t.clearHistoryBtn}</span>
                  </button>
                )}
              </div>

              {history.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                  {t.historyEmpty}
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {history.map((item) => {
                    const isLookup = item.kind === 'lookup' && item.lookupResult;
                    const isSelected =
                      activeScanId === item.id && (stage === 'result' || stage === 'lookup');

                    if (isLookup && item.lookupResult) {
                      const title = item.lookupResult.brandName || item.lookupResult.query;
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => handleSelectHistoryItem(item)}
                            className={`flex min-h-[64px] w-full items-center gap-3.5 rounded-xl px-2 py-3 text-left transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:hover:bg-slate-800/70 ${
                              isSelected ? 'bg-blue-50/70 dark:bg-blue-950/40' : ''
                            }`}
                          >
                            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-blue-50 text-blue-600 dark:border-slate-700 dark:bg-blue-950 dark:text-blue-400">
                              <Pill className="h-5 w-5" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                                {title}
                              </p>
                              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                                <span className="font-semibold text-blue-700 dark:text-blue-400">
                                  {t.historyLookupTag}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums">{formatScanTime(item.scannedAt)}</span>
                              </div>
                            </div>
                            <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500" />
                          </button>
                        </li>
                      );
                    }

                    if (!item.result) return null;

                    const title =
                      item.result.extracted.brandName ||
                      item.result.extracted.genericName ||
                      t.statusLabels[item.result.status];

                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => handleSelectHistoryItem(item)}
                          className={`flex min-h-[64px] w-full items-center gap-3.5 rounded-xl px-2 py-3 text-left transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:hover:bg-slate-800/70 ${
                            isSelected ? 'bg-blue-50/70 dark:bg-blue-950/40' : ''
                          }`}
                        >
                          <img
                            src={item.thumbnailDataUrl}
                            alt={title}
                            className="h-12 w-12 shrink-0 rounded-xl border border-slate-200 object-cover dark:border-slate-700"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                              {title}
                            </p>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                              <span
                                className={`font-semibold ${statusDotTextClass(item.result.status)}`}
                              >
                                {t.statusLabels[item.result.status]}
                              </span>
                              {item.result.safetyScore !== null && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="tabular-nums">{item.result.safetyScore}/100</span>
                                </>
                              )}
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">{formatScanTime(item.scannedAt)}</span>
                            </div>
                          </div>
                          <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
