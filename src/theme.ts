// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { useEffect, useState } from 'react';

/**
 * FR-38 (v0.45): тема оформления — тумблер светлая/тёмная.
 * При первом запуске — по prefers-color-scheme ОС; выбор хранится
 * в localStorage (NFR-3), класс `dark` — на <html>.
 * Файлы рабочего пространства со значением 'system' (FR-23, ≤ v0.44)
 * резолвятся в текущую системную тему при загрузке.
 */

export type ThemeMode = 'light' | 'dark';

const STORAGE_KEY = 'chemlab.theme';

function systemPrefersDark(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function readStoredTheme(): ThemeMode {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    if (value === 'light' || value === 'dark') return value;
    if (value === 'system') return systemPrefersDark() ? 'dark' : 'light';
  } catch {
    // localStorage недоступен — работаем с дефолтом.
  }
  return systemPrefersDark() ? 'dark' : 'light';
}

export function applyTheme(mode: ThemeMode): void {
  document.documentElement.classList.toggle('dark', mode === 'dark');
}

/** Событие смены темы — синхронизация тумблера при установке темы извне (FR-23). */
export const THEME_CHANGED = 'chemlab:theme-changed';

/** Установить тему извне (загрузка файла рабочего пространства, FR-23). */
export function setStoredTheme(mode: ThemeMode | 'system'): void {
  const resolved: ThemeMode = mode === 'system' ? (systemPrefersDark() ? 'dark' : 'light') : mode;
  try {
    localStorage.setItem(STORAGE_KEY, resolved);
  } catch {
    // игнорируем — тема просто не сохранится между сессиями
  }
  applyTheme(resolved);
  window.dispatchEvent(new CustomEvent(THEME_CHANGED, { detail: resolved }));
}

export function useTheme(): { mode: ThemeMode; setMode: (mode: ThemeMode) => void } {
  const [mode, setModeState] = useState<ThemeMode>(readStoredTheme);

  useEffect(() => {
    applyTheme(mode);
  }, [mode]);

  // FR-23: тема, пришедшая из файла рабочего пространства, отражается в тумблере.
  useEffect(() => {
    const onExternal = (e: Event) => setModeState((e as CustomEvent<ThemeMode>).detail);
    window.addEventListener(THEME_CHANGED, onExternal);
    return () => window.removeEventListener(THEME_CHANGED, onExternal);
  }, []);

  const setMode = (next: ThemeMode) => {
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // игнорируем — тема просто не сохранится между сессиями
    }
    setModeState(next);
  };

  return { mode, setMode };
}
