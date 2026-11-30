import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Flag,
  HelpCircle,
  Loader2,
  Plus,
  Printer,
  Share2,
  ShieldAlert,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { TranslationStrings } from '../i18n';
import { readOptionalJson } from '../lib/safeFetchJson';
import type { AnalysisResult, CheckOutcome, DailyTimeSlot, Language, ScanStatus } from '../types';
import { InteractionChecker } from './InteractionChecker';

interface ResultCardProps {
  result: AnalysisResult;
  language: Language;
  t: TranslationStrings;
  imagePreviewUrl: string;
  isReported: boolean;
  isReporting: boolean;
  isTranslating: boolean;
  seniorMode: boolean;
  onAddToDaily: (name: string, subtitle: string, slot: DailyTimeSlot) => void;
  onReportSuspicious: () => void;
  onReset: () => void;
}

function getStatusStyles(status: ScanStatus) {
  switch (status) {
    case 'likely_genuine':
      return {
        badgeBg:
          'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/70 dark:border-emerald-800 dark:text-emerald-200',
        scoreText: 'text-emerald-700 dark:text-emerald-400',
        surface:
          'bg-emerald-50/50 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-800/60',
        Icon: CheckCircle2,
      };
    case 'suspicious':
      return {
        badgeBg:
          'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950/70 dark:border-amber-800 dark:text-amber-200',
        scoreText: 'text-amber-700 dark:text-amber-400',
        surface: 'bg-amber-50/50 border-amber-200 dark:bg-amber-950/30 dark:border-amber-800/60',
        Icon: AlertTriangle,
      };
    case 'do_not_use':
      return {
        badgeBg:
          'bg-red-50 border-red-200 text-red-800 dark:bg-red-950/70 dark:border-red-800 dark:text-red-200',
        scoreText: 'text-red-700 dark:text-red-400',
        surface: 'bg-red-50/50 border-red-200 dark:bg-red-950/30 dark:border-red-800/60',
        Icon: ShieldAlert,
      };
    default:
      return {
        badgeBg:
          'bg-slate-100 border-slate-200 text-slate-700 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-200',
        scoreText: 'text-slate-700 dark:text-slate-300',
        surface: 'bg-slate-50 border-slate-200 dark:bg-slate-900 dark:border-slate-800',
        Icon: HelpCircle,
      };
  }
}

function getCheckStyle(outcome: CheckOutcome) {
  if (outcome === 'pass') {
    return {
      text: 'text-emerald-700 dark:text-emerald-400',
      Icon: CheckCircle2,
    };
  }
  if (outcome === 'fail') {
    return {
      text: 'text-red-700 dark:text-red-400',
      Icon: ShieldAlert,
    };
  }
  return {
    text: 'text-amber-700 dark:text-amber-400',
    Icon: AlertTriangle,
  };
}

export function ResultCard({
  result,
  language,
  t,
  imagePreviewUrl,
  isReported,
  isReporting,
  isTranslating,
  seniorMode,
  onAddToDaily,
  onReportSuspicious,
  onReset,
}: ResultCardProps) {
  const [showJson, setShowJson] = useState(false);
  const [audioState, setAudioState] = useState<'idle' | 'loading' | 'playing'>('idle');
  const [selectedSlot, setSelectedSlot] = useState<DailyTimeSlot>('morning');
  const [addedDaily, setAddedDaily] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      stopAllAudio();
    };
  }, []);

  useEffect(() => {
    stopAllAudio();
    setAddedDaily(false);
  }, [result, language]);

  function stopAllAudio() {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setAudioState('idle');
  }

  function buildSpeechText(): string {
    const statusText = t.statusLabels[result.status];
    if (result.status === 'unclear') {
      return `${statusText}. ${result.unclearReason || t.unclearTitle}`;
    }

    const parts: string[] = [];
    const name = result.extracted.brandName || result.extracted.genericName;
    if (name) {
      parts.push(name);
    }
    parts.push(`${statusText}.`);
    if (result.safetyScore !== null) {
      parts.push(`${t.safetyScoreLabel}: ${result.safetyScore} ${t.outOf100}.`);
    }
    if (result.reasons.length > 0) {
      parts.push(`${t.reasonsTitle}: ${result.reasons.join(' ')}`);
    }
    if (result.nextStep) {
      parts.push(`${t.nextStepTitle}: ${result.nextStep}`);
    }
    if (result.medicineInfo) {
      parts.push(`${t.usedForLabel}: ${result.medicineInfo.usedFor}`);
    }
    parts.push(t.safetyDisclaimer);
    return parts.join(' ');
  }

  function fallbackBrowserSpeak(text: string) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setAudioState('idle');
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language === 'kn' ? 'kn-IN' : language === 'hi' ? 'hi-IN' : 'en-IN';
    utterance.rate = seniorMode ? 0.85 : 0.95;
    utterance.onend = () => setAudioState('idle');
    utterance.onerror = () => setAudioState('idle');
    setAudioState('playing');
    window.speechSynthesis.speak(utterance);
  }

  async function handleReadAloud() {
    if (audioState === 'playing' || audioState === 'loading') {
      stopAllAudio();
      return;
    }

    const speechText = buildSpeechText();
    setAudioState('loading');

    try {
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: speechText, language, slow: seniorMode }),
      });

      const data = await readOptionalJson<{ audioBase64?: string; mimeType?: string }>(response);
      if (!data?.audioBase64) {
        fallbackBrowserSpeak(speechText);
        return;
      }

      const audio = new Audio(`data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`);
      audioRef.current = audio;
      audio.onended = () => setAudioState('idle');
      audio.onerror = () => fallbackBrowserSpeak(speechText);
      await audio.play();
      setAudioState('playing');
    } catch {
      fallbackBrowserSpeak(speechText);
    }
  }

  const style = getStatusStyles(result.status);
  const StatusIcon = style.Icon;
  const medicineDisplayName = result.extracted.brandName || result.extracted.genericName;

  const whatsappText = (() => {
    const label = medicineDisplayName || t.appName;
    const lines = [
      `${t.shareMessageIntro}: ${label}`,
      `${t.statusLabels[result.status]}${result.safetyScore !== null ? ` (${t.shareScoreLabel}: ${result.safetyScore}/100)` : ''}`,
      ...result.reasons.slice(0, 3).map((r) => `• ${r}`),
      result.nextStep ? `${t.nextStepTitle}: ${result.nextStep}` : '',
      '',
      t.safetyDisclaimer,
    ].filter(Boolean);
    return encodeURIComponent(lines.join('\n'));
  })();

  if (result.status === 'unclear') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <span
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-semibold ${style.badgeBg}`}
          >
            <StatusIcon className="h-4 w-4 shrink-0" />
            <span>{t.statusLabels.unclear}</span>
          </span>

          <button
            type="button"
            onClick={handleReadAloud}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap"
          >
            {audioState === 'loading' ? (
              <Loader2 className="h-4 w-4 animate-spin text-blue-600 dark:text-blue-400" />
            ) : audioState === 'playing' ? (
              <VolumeX className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            ) : (
              <Volume2 className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            )}
            <span>
              {audioState === 'loading'
                ? t.loadingAudioBtn
                : audioState === 'playing'
                  ? t.stopReadingBtn
                  : t.readAloudBtn}
            </span>
          </button>
        </div>

        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <img
            src={imagePreviewUrl}
            alt="Scanned medicine photo"
            className="h-28 w-28 shrink-0 rounded-2xl border border-slate-200 object-cover dark:border-slate-700"
          />
          <div className="space-y-2">
            <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
              {t.unclearTitle}
            </h2>
            <p className="text-base leading-relaxed text-slate-600 dark:text-slate-300">
              {result.unclearReason}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
          <p className="mb-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
            {t.photoTipsTitle}
          </p>
          <ul className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
            <li>• {t.photoTip1}</li>
            <li>• {t.photoTip2}</li>
            <li>• {t.photoTip3}</li>
          </ul>
        </div>

        <button
          type="button"
          onClick={onReset}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-6 py-3.5 text-base font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <Camera className="h-5 w-5" />
          <span>{t.retakePhotoBtn}</span>
        </button>

        <p className="border-t border-slate-100 pt-4 text-sm leading-relaxed text-slate-500 dark:border-slate-800 dark:text-slate-400">
          {t.safetyDisclaimer}
        </p>
      </motion.div>
    );
  }

  const extractedRows: Array<{ label: string; value: string | null }> = [
    { label: t.fieldLabels.brandName, value: result.extracted.brandName },
    { label: t.fieldLabels.genericName, value: result.extracted.genericName },
    { label: t.fieldLabels.batchNumber, value: result.extracted.batchNumber },
    { label: t.fieldLabels.manufacturingDate, value: result.extracted.manufacturingDate },
    { label: t.fieldLabels.expiryDate, value: result.extracted.expiryDate },
    { label: t.fieldLabels.manufacturer, value: result.extracted.manufacturer },
    { label: t.fieldLabels.licenseNumber, value: result.extracted.licenseNumber },
  ];

  const checkItems = result.safetyChecks
    ? [
        { key: 'expiry' as const, label: t.safetyCheckLabels.expiry, outcome: result.safetyChecks.expiry },
        { key: 'batchNumber' as const, label: t.safetyCheckLabels.batchNumber, outcome: result.safetyChecks.batchNumber },
        { key: 'manufacturer' as const, label: t.safetyCheckLabels.manufacturer, outcome: result.safetyChecks.manufacturer },
        { key: 'spelling' as const, label: t.safetyCheckLabels.spelling, outcome: result.safetyChecks.spelling },
        { key: 'printQuality' as const, label: t.safetyCheckLabels.printQuality, outcome: result.safetyChecks.printQuality },
      ]
    : [];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={`relative space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900 ${
        isTranslating ? 'opacity-75 transition-opacity' : ''
      }`}
    >
      {/* Top Status + Score Header */}
      <div className={`rounded-2xl border p-5 ${style.surface}`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-3">
            <span
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-1.5 text-sm font-semibold ${style.badgeBg}`}
            >
              <StatusIcon className="h-4 w-4 shrink-0" />
              <span>{t.statusLabels[result.status]}</span>
            </span>

            <div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {medicineDisplayName || t.appName}
              </h2>
              {result.extracted.brandName && result.extracted.genericName && (
                <p className="mt-0.5 text-base text-slate-600 dark:text-slate-300">
                  {result.extracted.genericName}
                </p>
              )}
            </div>
          </div>

          {result.safetyScore !== null && (
            <div className="text-left sm:text-right">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {t.safetyScoreLabel}
              </p>
              <div className="mt-0.5 flex items-baseline gap-1 sm:justify-end">
                <span className={`text-4xl font-bold tabular-nums ${style.scoreText}`}>
                  {result.safetyScore}
                </span>
                <span className="text-base font-medium tabular-nums text-slate-500 dark:text-slate-400">
                  {t.outOf100}
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3 print:hidden">
          <button
            type="button"
            onClick={handleReadAloud}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800 shadow-xs transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap"
          >
            {audioState === 'loading' ? (
              <Loader2 className="h-4 w-4 animate-spin text-blue-600 dark:text-blue-400" />
            ) : audioState === 'playing' ? (
              <VolumeX className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            ) : (
              <Volume2 className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            )}
            <span>
              {audioState === 'loading'
                ? t.loadingAudioBtn
                : audioState === 'playing'
                  ? t.stopReadingBtn
                  : t.readAloudBtn}
            </span>
          </button>
        </div>
      </div>

      {/* 5-Point Label Safety Checks */}
      {checkItems.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.safetyChecksTitle}
          </h3>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
            {checkItems.map((chk) => {
              const chkStyle = getCheckStyle(chk.outcome);
              const ChkIcon = chkStyle.Icon;
              return (
                <div
                  key={chk.key}
                  className="rounded-2xl border border-slate-200 bg-slate-50/60 p-3 text-left dark:border-slate-800 dark:bg-slate-950/50"
                >
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {chk.label}
                  </p>
                  <div
                    className={`mt-1.5 flex items-center gap-1.5 text-sm font-semibold ${chkStyle.text}`}
                  >
                    <ChkIcon className="h-4 w-4 shrink-0" />
                    <span>{t.safetyCheckOutcomes[chk.outcome]}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Reasons */}
      <div className="space-y-3">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          {t.reasonsTitle}
        </h3>
        <ul className="space-y-2.5 text-base leading-relaxed text-slate-700 dark:text-slate-200">
          {result.reasons.map((reason, idx) => (
            <li key={idx} className="flex items-start gap-3">
              <span
                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600 dark:bg-blue-400"
                aria-hidden="true"
              />
              <span>{reason}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* What to do next */}
      <div className="rounded-2xl border border-blue-100 bg-blue-50/70 p-4 sm:p-5 dark:border-blue-900/50 dark:bg-blue-950/30">
        <p className="text-sm font-semibold text-blue-900 dark:text-blue-300">
          {t.nextStepTitle}
        </p>
        <p className="mt-1 text-base leading-relaxed text-slate-800 dark:text-slate-200">
          {result.nextStep}
        </p>
      </div>

      {/* Add to Daily List if medicine is likely genuine */}
      {medicineDisplayName && result.status !== 'do_not_use' && (
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-950/50 print:hidden">
          <div className="flex items-center gap-1 rounded-xl bg-slate-200/70 p-1 dark:bg-slate-800">
            {(['morning', 'afternoon', 'night'] as const).map((slot) => (
              <button
                key={slot}
                type="button"
                onClick={() => {
                  setSelectedSlot(slot);
                  setAddedDaily(false);
                }}
                className={`min-h-[38px] flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  selectedSlot === slot
                    ? 'bg-white text-blue-700 shadow-xs dark:bg-slate-900 dark:text-blue-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100'
                }`}
              >
                {t.dailySlotLabels[slot]}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              onAddToDaily(
                medicineDisplayName,
                result.extracted.genericName || result.medicineInfo?.usedFor || '',
                selectedSlot
              );
              setAddedDaily(true);
            }}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
              addedDaily
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                : 'border-blue-200 bg-white text-blue-700 hover:bg-blue-50 dark:border-blue-800 dark:bg-slate-900 dark:text-blue-400 dark:hover:bg-slate-800'
            }`}
          >
            {addedDaily ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            <span>{addedDaily ? t.addedToDailyBtn : t.addToDailyBtn}</span>
          </button>
        </div>
      )}

      {/* Extracted Label Details */}
      <div className="space-y-3 pt-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.extractedTitle}
          </h3>
          <button
            type="button"
            onClick={() => setShowJson((prev) => !prev)}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-blue-600 transition-colors hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:text-blue-400 dark:hover:bg-slate-800 whitespace-nowrap print:hidden"
          >
            <span>{showJson ? t.hideJsonLabel : t.viewJsonLabel}</span>
            {showJson ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>

        {showJson ? (
          <pre className="overflow-x-auto rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
            {JSON.stringify(result.extracted, null, 2)}
          </pre>
        ) : (
          <dl className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-slate-50/50 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-950/40">
            {extractedRows.map((row) => (
              <div
                key={row.label}
                className="flex flex-col justify-between gap-1 px-4 py-3 sm:flex-row sm:items-center sm:gap-4"
              >
                <dt className="text-sm font-medium text-slate-500 dark:text-slate-400">
                  {row.label}
                </dt>
                <dd
                  className={`text-sm font-semibold tabular-nums sm:text-right ${
                    row.value
                      ? 'text-slate-900 dark:text-slate-100'
                      : 'text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {row.value || t.notVisible}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>

      {/* Medicine Info */}
      {result.medicineInfo && (
        <div className="space-y-4 border-t border-slate-100 pt-5 dark:border-slate-800">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.medicineInfoTitle}
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950/40">
              <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                {t.usedForLabel}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                {result.medicineInfo.usedFor}
              </p>
            </div>
            {result.medicineInfo.howToTake && (
              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950/40">
                <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                  {t.howToTakeLabel}
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                  {result.medicineInfo.howToTake}
                </p>
              </div>
            )}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950/40">
              <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                {t.sideEffectsLabel}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                {result.medicineInfo.sideEffects}
              </p>
            </div>
            {result.medicineInfo.precautions && (
              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950/40">
                <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                  {t.precautionsLabel}
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                  {result.medicineInfo.precautions}
                </p>
              </div>
            )}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950/40">
              <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                {t.whenToSeeDoctorLabel}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                {result.medicineInfo.whenToSeeDoctor}
              </p>
            </div>
            {result.medicineInfo.storage && (
              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950/40">
                <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                  {t.storageLabel}
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                  {result.medicineInfo.storage}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Quick Drug Interaction Checker */}
      {medicineDisplayName && (
        <InteractionChecker
          medicineName={medicineDisplayName}
          language={language}
          t={t}
        />
      )}

      {/* Action Buttons */}
      <div className="flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:flex-wrap dark:border-slate-800 print:hidden">
        <button
          type="button"
          onClick={onReportSuspicious}
          disabled={isReported || isReporting}
          className={`inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap ${
            isReported
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
              : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700'
          }`}
        >
          {isReporting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : isReported ? (
            <Check className="h-4 w-4" />
          ) : (
            <Flag className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          )}
          <span>
            {isReporting ? t.reportingBtn : isReported ? t.reportedBtn : t.reportBtn}
          </span>
        </button>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap"
        >
          <Printer className="h-4 w-4 text-slate-600 dark:text-slate-300" />
          <span>{t.printSummaryBtn}</span>
        </button>

        <a
          href={`https://wa.me/?text=${whatsappText}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap"
        >
          <Share2 className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          <span>{t.shareWhatsappBtn}</span>
        </a>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:w-auto whitespace-nowrap"
        >
          <Camera className="h-4 w-4" />
          <span>{t.scanAnotherBtn}</span>
        </button>
      </div>

      {/* Mandatory Safety Disclaimer */}
      <p className="border-t border-slate-100 pt-4 text-sm leading-relaxed text-slate-500 dark:border-slate-800 dark:text-slate-400">
        {t.safetyDisclaimer}
      </p>
    </motion.div>
  );
}
