import { type FormEvent, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, Pill, ShieldAlert } from 'lucide-react';
import type { TranslationStrings } from '../i18n';
import type { InteractionResult, Language } from '../types';

interface InteractionCheckerProps {
  medicineName: string;
  language: Language;
  t: TranslationStrings;
}

export function InteractionChecker({ medicineName, language, t }: InteractionCheckerProps) {
  const [secondMedicine, setSecondMedicine] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [interaction, setInteraction] = useState<InteractionResult | null>(null);
  const [lastLang, setLastLang] = useState<Language>(language);

  async function fetchInteraction(medB: string, targetLang: Language) {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/interaction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          medicineA: medicineName,
          medicineB: medB,
          language: targetLang,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || t.errorGeneric);
      }
      setInteraction(data as InteractionResult);
      setLastLang(targetLang);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : t.errorGeneric);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (interaction && lastLang !== language && secondMedicine.trim().length >= 2) {
      fetchInteraction(secondMedicine.trim(), language);
    }
  }, [language]);

  async function handleCheck(e: FormEvent) {
    e.preventDefault();
    const cleaned = secondMedicine.trim();
    if (cleaned.length < 2) {
      setError(t.errorEmptyTablet);
      return;
    }
    await fetchInteraction(cleaned, language);
  }

  const badgeStyle =
    interaction?.status === 'safe'
      ? {
          wrap: 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-800/60 dark:bg-emerald-950/30',
          badge:
            'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/70 dark:border-emerald-800 dark:text-emerald-200',
          Icon: CheckCircle2,
        }
      : interaction?.status === 'avoid'
        ? {
            wrap: 'border-red-200 bg-red-50/70 dark:border-red-800/60 dark:bg-red-950/30',
            badge:
              'bg-red-50 border-red-200 text-red-800 dark:bg-red-950/70 dark:border-red-800 dark:text-red-200',
            Icon: ShieldAlert,
          }
        : {
            wrap: 'border-amber-200 bg-amber-50/70 dark:border-amber-800/60 dark:bg-amber-950/30',
            badge:
              'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950/70 dark:border-amber-800 dark:text-amber-200',
            Icon: AlertTriangle,
          };

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-950/50 print:hidden">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-400">
          <Pill className="h-4 w-4" />
        </span>
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.interactionTitle}
          </h3>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
            {t.interactionSubtitle}
          </p>
        </div>
      </div>

      <form onSubmit={handleCheck} className="flex flex-col gap-2.5 sm:flex-row">
        <input
          type="text"
          value={secondMedicine}
          onChange={(e) => setSecondMedicine(e.target.value)}
          placeholder={t.interactionPlaceholder}
          aria-label={t.interactionTitle}
          className="min-h-[46px] flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>{loading ? t.interactionChecking : t.interactionBtn}</span>
        </button>
      </form>

      {error && <p className="text-sm font-medium text-red-700 dark:text-red-400">{error}</p>}

      {interaction && (
        <div className={`space-y-3 rounded-2xl border p-4 ${badgeStyle.wrap}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold ${badgeStyle.badge}`}
            >
              <badgeStyle.Icon className="h-4 w-4 shrink-0" />
              <span>{t.interactionStatusLabels[interaction.status]}</span>
            </span>
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              {interaction.medicineA} + {interaction.medicineB}
            </span>
          </div>

          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {interaction.summary}
          </p>

          {interaction.details.length > 0 && (
            <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-200">
              {interaction.details.map((line, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span
                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-500 dark:bg-slate-400"
                    aria-hidden="true"
                  />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          )}

          <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
            {interaction.advice}
          </p>
        </div>
      )}
    </div>
  );
}
