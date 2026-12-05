// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { useSyncExternalStore } from 'react';

/**
 * FR-42 (v0.58): настройки визуала — живые параметры оформления.
 * Размеры и акцентные цвета применяются через CSS-переменные (--vs-*,
 * см. index.css) мгновенно и без ререндера; палитра элементов — через
 * подписку в компонентах. Хранение — localStorage (NFR-3). Экспорт JSON —
 * инструмент подбора пресетов (фиксация пресетов позже, TBD).
 */

export interface VisualSettings {
  /** Диаметр атома на столе, px. */
  atomSize: number;
  /** Размер шрифта символа элемента, px. */
  atomFontSize: number;
  /** Размер мелких контролов (ручка связи, +/✕, бейдж валентности), px. */
  controlSize: number;
  /** Масштаб шрифта интерфейса, %. */
  uiFontScale: number;
  /** Цвет карточки-заметки. */
  noteColor: string;
  /** Акцентный цвет зоны реакции. */
  zoneColor: string;
  /** Переопределения цвета элементов: символ → hex. */
  elementColors: Record<string, string>;
}

export const VISUAL_DEFAULTS: VisualSettings = {
  atomSize: 48,
  atomFontSize: 16,
  controlSize: 16,
  uiFontScale: 100,
  noteColor: '#f59e0b',
  zoneColor: '#059669',
  elementColors: {},
};

const STORAGE_KEY = 'chemlab.visual';

function load(): VisualSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<VisualSettings>;
      return {
        ...VISUAL_DEFAULTS,
        ...parsed,
        elementColors: { ...(parsed.elementColors ?? {}) },
      };
    }
  } catch {
    // localStorage недоступен — дефолт.
  }
  return { ...VISUAL_DEFAULTS };
}

let current: VisualSettings = load();
const listeners = new Set<() => void>();

function applyCssVars(s: VisualSettings): void {
  const root = document.documentElement;
  root.style.setProperty('--vs-atom-size', `${s.atomSize}px`);
  root.style.setProperty('--vs-atom-font', `${s.atomFontSize}px`);
  root.style.setProperty('--vs-ctrl-size', `${s.controlSize}px`);
  root.style.setProperty('--vs-note', s.noteColor);
  root.style.setProperty('--vs-zone', s.zoneColor);
  root.style.fontSize = `${s.uiFontScale}%`;
}

function emit(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch {
    // не сохранится между сессиями — не страшно
  }
  applyCssVars(current);
  for (const listener of listeners) listener();
}

export function getVisualSettings(): VisualSettings {
  return current;
}

export function updateVisualSettings(patch: Partial<VisualSettings>): void {
  current = { ...current, ...patch };
  emit();
}

/** Переопределить цвет элемента; null — убрать переопределение. */
export function setElementColorOverride(symbol: string, color: string | null): void {
  const elementColors = { ...current.elementColors };
  if (color) elementColors[symbol] = color;
  else delete elementColors[symbol];
  current = { ...current, elementColors };
  emit();
}

export function resetVisualSettings(): void {
  current = { ...VISUAL_DEFAULTS, elementColors: {} };
  emit();
}

export function subscribeVisualSettings(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useVisualSettings(): VisualSettings {
  return useSyncExternalStore(subscribeVisualSettings, getVisualSettings, getVisualSettings);
}

// Применить сохранённые настройки при загрузке модуля.
applyCssVars(current);
