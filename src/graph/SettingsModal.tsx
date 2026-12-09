// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { useState } from 'react';
import { t } from '../i18n/ru';
import {
  getVisualSettings,
  resetVisualSettings,
  setGroupColorOverride,
  updateVisualSettings,
  useVisualSettings,
} from '../visualSettings';
import { ELEMENT_COLOR_GROUPS, type ElementColorGroup } from '../workspace/elementColors';
import { useDraggable } from './useDraggable';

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
  step = 1,
  unit,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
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
        step={step}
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
  // FR-43 (v0.60): модалка перетаскивается за заголовок.
  const { dragStyle, onHeaderPointerDown } = useDraggable();

  function copyJson() {
    const json = JSON.stringify(getVisualSettings(), null, 1);
    void navigator.clipboard?.writeText(json).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: backdrop-закрытие модалки (клик мимо); с клавиатуры — кнопка закрытия
    <div
      role="dialog"
      aria-label={t('settings.open')}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-xl bg-white p-5 shadow-2xl dark:bg-slate-900"
        style={dragStyle}
      >
        <h2
          data-modal-header
          className="cursor-move text-base font-bold text-slate-900 select-none dark:text-slate-100"
          onPointerDown={onHeaderPointerDown}
        >
          {t('settings.open')}
        </h2>

        <div className="mt-4 min-h-0 flex-1 space-y-5 overflow-y-auto pr-1">
          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {t('settings.sizes')}
            </h3>
            <div className="space-y-2">
              <SizeRow
                label={t('settings.atomSize')}
                value={vs.atomSize}
                min={32}
                max={80}
                unit="px"
                onChange={(v) => updateVisualSettings({ atomSize: v })}
              />
              <SizeRow
                label={t('settings.atomFont')}
                value={vs.atomFontSize}
                min={10}
                max={28}
                unit="px"
                onChange={(v) => updateVisualSettings({ atomFontSize: v })}
              />
              <SizeRow
                label={t('settings.controlSize')}
                value={vs.controlSize}
                min={12}
                max={28}
                unit="px"
                onChange={(v) => updateVisualSettings({ controlSize: v })}
              />
              <SizeRow
                label={t('settings.uiFontScale')}
                value={vs.uiFontScale}
                min={80}
                max={130}
                unit="%"
                onChange={(v) => updateVisualSettings({ uiFontScale: v })}
              />
              <SizeRow
                label={t('settings.atomBorderWidth')}
                value={vs.atomBorderWidth}
                min={0}
                max={6}
                unit="px"
                onChange={(v) => updateVisualSettings({ atomBorderWidth: v })}
              />
              <SizeRow
                label={t('settings.bondWidth')}
                value={vs.bondWidth}
                min={1}
                max={6}
                step={0.5}
                unit="px"
                onChange={(v) => updateVisualSettings({ bondWidth: v })}
              />
            </div>
          </section>

          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {t('settings.colors')}
            </h3>
            <div className="space-y-2">
              <ColorRow
                label={t('settings.noteColor')}
                value={vs.noteColor}
                onChange={(v) => updateVisualSettings({ noteColor: v })}
              />
              <ColorRow
                label={t('settings.zoneColor')}
                value={vs.zoneColor}
                onChange={(v) => updateVisualSettings({ zoneColor: v })}
              />
              <ColorRow
                label={t('settings.atomBorderColor')}
                value={vs.atomBorderColor}
                onChange={(v) => updateVisualSettings({ atomBorderColor: v })}
              />
              <ColorRow
                label={t('settings.bondColor')}
                value={vs.bondColor}
                onChange={(v) => updateVisualSettings({ bondColor: v })}
              />
            </div>
          </section>

          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {t('settings.palette')}
            </h3>
            <div className="space-y-2">
              {(Object.keys(ELEMENT_COLOR_GROUPS) as ElementColorGroup[]).map((group) => (
                <ColorRow
                  key={group}
                  label={t(`settings.group.${group}`)}
                  value={vs.groupColors[group] ?? ELEMENT_COLOR_GROUPS[group]}
                  onChange={(v) => setGroupColorOverride(group, v)}
                />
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
