// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { useState } from 'react';
import { PERIODIC_TABLE } from '../domain/data/periodicTable';
import { t } from '../i18n/ru';
import {
  getVisualSettings,
  resetVisualSettings,
  setElementColorOverride,
  updateVisualSettings,
  useVisualSettings,
} from '../visualSettings';
import { elementColor } from '../workspace/elementColors';

/**
 * FR-42 (v0.58): окно настроек визуала — живые параметры оформления
 * для подбора пресетов. Размеры и акценты — CSS-переменные (мгновенно),
 * палитра — через стор; экспорт JSON — заготовка будущих пресетов (TBD).
 */

function SizeRow({
  label,
  value,
  min,
  max,
  unit,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  unit: string;
  onChange: (value: number) => void;
}) {
  return (
    <label className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-300">
      <span className="w-48 shrink-0">{label}</span>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        value={value}
        className="min-w-0 flex-1"
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <span className="w-14 shrink-0 text-right text-xs text-slate-500 dark:text-slate-400">
        {value} {unit}
      </span>
    </label>
  );
}

function ColorRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-300">
      <span className="w-48 shrink-0">{label}</span>
      <input
        type="color"
        aria-label={label}
        value={value}
        className="h-7 w-10 cursor-pointer rounded border border-slate-300 dark:border-slate-600"
        onChange={(e) => onChange(e.target.value)}
      />
      <span className="text-xs text-slate-500 dark:text-slate-400">{value}</span>
    </label>
  );
}

export function SettingsModal({ onClose }: { onClose: () => void }) {
  const vs = useVisualSettings();
  const [copied, setCopied] = useState(false);

  function copyJson() {
    const json = JSON.stringify(getVisualSettings(), null, 1);
    void navigator.clipboard?.writeText(json).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }

  return (
    <div
      role="dialog"
      aria-label={t('settings.open')}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-xl bg-white p-5 shadow-2xl dark:bg-slate-900">
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">{t('settings.open')}</h2>

        <div className="mt-4 min-h-0 flex-1 space-y-5 overflow-y-auto pr-1">
          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {t('settings.sizes')}
            </h3>
            <div className="space-y-2">
              <SizeRow label={t('settings.atomSize')} value={vs.atomSize} min={32} max={80} unit="px" onChange={(v) => updateVisualSettings({ atomSize: v })} />
              <SizeRow label={t('settings.atomFont')} value={vs.atomFontSize} min={10} max={28} unit="px" onChange={(v) => updateVisualSettings({ atomFontSize: v })} />
              <SizeRow label={t('settings.controlSize')} value={vs.controlSize} min={12} max={28} unit="px" onChange={(v) => updateVisualSettings({ controlSize: v })} />
              <SizeRow label={t('settings.uiFontScale')} value={vs.uiFontScale} min={80} max={130} unit="%" onChange={(v) => updateVisualSettings({ uiFontScale: v })} />
            </div>
          </section>

          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {t('settings.colors')}
            </h3>
            <div className="space-y-2">
              <ColorRow label={t('settings.noteColor')} value={vs.noteColor} onChange={(v) => updateVisualSettings({ noteColor: v })} />
              <ColorRow label={t('settings.zoneColor')} value={vs.zoneColor} onChange={(v) => updateVisualSettings({ zoneColor: v })} />
            </div>
          </section>

          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {t('settings.palette')}
            </h3>
            <div className="grid max-h-56 grid-cols-4 gap-x-3 gap-y-1 overflow-y-auto sm:grid-cols-6">
              {PERIODIC_TABLE.map((entry) => (
                <label key={entry.symbol} className="flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300">
                  <input
                    type="color"
                    aria-label={t('settings.elementColor', { symbol: entry.symbol })}
                    value={elementColor(entry, vs.elementColors)}
                    className="h-6 w-7 shrink-0 cursor-pointer rounded border border-slate-300 dark:border-slate-600"
                    onChange={(e) => setElementColorOverride(entry.symbol, e.target.value)}
                  />
                  {entry.symbol}
                </label>
              ))}
            </div>
          </section>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-200 pt-3 dark:border-slate-700">
          <button
            type="button"
            className="rounded-md bg-slate-200 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600"
            onClick={resetVisualSettings}
          >
            {t('settings.reset')}
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="rounded-md bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-500"
              onClick={copyJson}
            >
              {copied ? t('settings.copied') : t('settings.copy')}
            </button>
            <button
              type="button"
              className="rounded-md bg-slate-200 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600"
              onClick={onClose}
            >
              {t('settings.close')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
