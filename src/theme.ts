// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { useEffect, useState } from 'react';

/**
 * FR-38: тема оформления — светлая/тёмная/системная.
 * Режим хранится в localStorage (NFR-3), класс `dark` — на <html>;
 * «Системная» следует за prefers-color-scheme и слушает его изменения.
 */

export type ThemeMode = 'light' | 'dark' | 'system';

const STORAGE_KEY = 'chemlab.theme';

function systemPrefersDark(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function readStoredTheme(): ThemeMode {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    if (value === 'light' || value === 'dark' || value === 'system') return value;
  } catch {
    // localStorage недоступен — работаем с дефолтом.
  }
  return 'system';
}

export function applyTheme(mode: ThemeMode): void {
  const dark = mode === 'dark' || (mode === 'system' && systemPrefersDark());
  document.documentElement.classList.toggle('dark', dark);
}

/** Событие смены темы — синхронизация переключателя при установке темы извне (FR-23). */
export const THEME_CHANGED = 'chemlab:theme-changed';

/** Установить тему извне (загрузка файла рабочего пространства, FR-23). */
export function setStoredTheme(mode: ThemeMode): void {
  try {
    localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // игнорируем — тема просто не сохранится между сессиями
  }
  applyTheme(mode);
  window.dispatchEvent(new CustomEvent(THEME_CHANGED, { detail: mode }));
}

export function useTheme(): { mode: ThemeMode; setMode: (mode: ThemeMode) => void } {
  const [mode, setModeState] = useState<ThemeMode>(readStoredTheme);

  useEffect(() => {
    applyTheme(mode);
    if (mode !== 'system') return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyTheme('system');
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [mode]);

  // FR-23: тема, пришедшая из файла рабочего пространства, отражается в переключателе.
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
