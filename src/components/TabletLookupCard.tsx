import { useEffect, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  HelpCircle,
  Loader2,
  Plus,
  Printer,
  Search,
  Share2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { TranslationStrings } from '../i18n';
import { readOptionalJson } from '../lib/safeFetchJson';
import type { DailyTimeSlot, Language, TabletLookupResult } from '../types';
import { InteractionChecker } from './InteractionChecker';

interface TabletLookupCardProps {
  lookup: TabletLookupResult;
  language: Language;
  t: TranslationStrings;
  isTranslating: boolean;
  seniorMode: boolean;
  onAddToDaily: (name: string, subtitle: string, slot: DailyTimeSlot) => void;
  onReset: () => void;
}

export function TabletLookupCard({
  lookup,
  language,
  t,
  isTranslating,
  seniorMode,
  onAddToDaily,
  onReset,
}: TabletLookupCardProps) {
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
  }, [lookup, language]);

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
    if (!lookup.recognized) {
      return `${t.tabletNotFoundTitle}. ${lookup.unrecognizedReason || ''}`;
    }
    return [
      `${lookup.brandName}. ${lookup.genericName ? lookup.genericName + '.' : ''}`,
      `${t.usedForLabel}: ${lookup.usedFor}`,
      `${t.howToTakeLabel}: ${lookup.howToTake}`,
      `${t.sideEffectsLabel}: ${lookup.sideEffects}`,
      `${t.whenToSeeDoctorLabel}: ${lookup.whenToSeeDoctor}`,
      t.safetyDisclaimer,
    ].join(' ');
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

  const whatsappText = encodeURIComponent(
    [
      `${t.shareMessageIntro}: ${lookup.brandName}`,
      lookup.composition ? `${t.compositionLabel}: ${lookup.composition}` : '',
      lookup.usedFor ? `${t.usedForLabel}: ${lookup.usedFor}` : '',
      lookup.howToTake ? `${t.howToTakeLabel}: ${lookup.howToTake}` : '',
      '',
      t.safetyDisclaimer,
    ]
      .filter(Boolean)
      .join('\n')
  );

  if (!lookup.recognized) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
            <HelpCircle className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              {t.tabletNotFoundTitle}
            </h2>
            <p className="mt-1 text-base leading-relaxed text-slate-600 dark:text-slate-300">
              {lookup.unrecognizedReason}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onReset}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-6 py-3.5 text-base font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <Search className="h-5 w-5" />
          <span>{t.scanAnotherBtn}</span>
        </button>

        <p className="border-t border-slate-100 pt-4 text-sm leading-relaxed text-slate-500 dark:border-slate-800 dark:text-slate-400">
          {t.safetyDisclaimer}
        </p>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={`space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900 ${
        isTranslating ? 'opacity-75 transition-opacity' : ''
      }`}
    >
      {/* Header Summary */}
      <div className="rounded-2xl border border-blue-100 bg-blue-50/50 p-5 dark:border-blue-900/50 dark:bg-blue-950/30">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            {lookup.drugClass && (
              <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                {lookup.drugClass}
              </p>
            )}
            <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              {lookup.brandName}
            </h2>
            {lookup.genericName && (
              <p className="text-base font-medium text-slate-700 dark:text-slate-300">
                {lookup.genericName}
              </p>
            )}
            {lookup.composition && (
              <p className="text-sm text-slate-600 dark:text-slate-300">
                <span className="font-semibold">{t.compositionLabel}:</span> {lookup.composition}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={handleReadAloud}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800 shadow-xs transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap print:hidden"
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

      {/* Add to Daily Medicines (Senior-Friendly Tracker) */}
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
              lookup.brandName || lookup.query,
              lookup.genericName || lookup.usedFor,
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

      {/* Detailed Patient Information Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950/40">
          <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">{t.usedForLabel}</p>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
            {lookup.usedFor}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950/40">
          <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">{t.howToTakeLabel}</p>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
            {lookup.howToTake}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950/40">
          <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">{t.sideEffectsLabel}</p>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
            {lookup.sideEffects}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950/40">
          <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">{t.precautionsLabel}</p>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
            {lookup.precautions}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950/40">
          <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
            {t.whenToSeeDoctorLabel}
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
            {lookup.whenToSeeDoctor}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950/40">
          <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">{t.storageLabel}</p>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
            {lookup.storage}
          </p>
        </div>
      </div>

      {/* Physical Pack Verification Tips */}
      {lookup.verificationTips.length > 0 && (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-950/50">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.verificationTipsTitle}
          </h3>
          <ul className="space-y-2 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
            {lookup.verificationTips.map((tip, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Quick Drug Interaction Checker */}
      <InteractionChecker
        medicineName={lookup.brandName || lookup.query}
        language={language}
        t={t}
      />

      {/* Action Buttons */}
      <div className="flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:flex-wrap dark:border-slate-800 print:hidden">
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap"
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
          <Search className="h-4 w-4" />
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
