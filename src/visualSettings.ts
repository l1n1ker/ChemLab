// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { useSyncExternalStore } from 'react';
import type { ElementColorGroup } from './workspace/elementColors';

/**
 * FR-42 (v0.58/v0.59): настройки визуала — живые параметры оформления.
 * Размеры и акцентные цвета применяются через CSS-переменные (--vs-*,
 * см. index.css) мгновенно и без ререндера; палитра групп элементов —
 * через подписку в компонентах. Хранение — localStorage (NFR-3).
 * Экспорт JSON — инструмент подбора пресетов (фиксация пресетов позже, TBD).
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
  /** Цвет границы атома. */
  atomBorderColor: string;
  /** Толщина границы атома, px. */
  atomBorderWidth: number;
  /** Цвет линий ковалентных связей (ионная — фиолетовая, тип связи DR-4). */
  bondColor: string;
  /** Толщина линий связей, px. */
  bondWidth: number;
  /** Цвет карточки-заметки. */
  noteColor: string;
  /** Акцентный цвет зоны реакции. */
  zoneColor: string;
  /** Переопределения цвета групп элементов: группа → hex. */
  groupColors: Partial<Record<ElementColorGroup, string>>;
}

export const VISUAL_DEFAULTS: VisualSettings = {
  atomSize: 48,
  atomFontSize: 16,
  controlSize: 16,
  uiFontScale: 100,
  atomBorderColor: '#94a3b8',
  atomBorderWidth: 2,
  bondColor: '#64748b',
  bondWidth: 2.5,
  noteColor: '#f59e0b',
  zoneColor: '#059669',
  groupColors: {},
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
        groupColors: { ...(parsed.groupColors ?? {}) },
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
  root.style.setProperty('--vs-atom-border', s.atomBorderColor);
  root.style.setProperty('--vs-atom-border-w', `${s.atomBorderWidth}px`);
  root.style.setProperty('--vs-bond', s.bondColor);
  root.style.setProperty('--vs-bond-w', `${s.bondWidth}px`);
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

/** Переопределить цвет группы элементов; null — убрать переопределение. */
export function setGroupColorOverride(group: ElementColorGroup, color: string | null): void {
  const groupColors = { ...current.groupColors };
  if (color) groupColors[group] = color;
  else delete groupColors[group];
  current = { ...current, groupColors };
  emit();
}

export function resetVisualSettings(): void {
  current = { ...VISUAL_DEFAULTS, groupColors: {} };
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
