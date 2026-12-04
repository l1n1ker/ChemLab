// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { IconMoon, IconSun } from './icons';
import { t } from './i18n/ru';
import { useTheme } from './theme';

/** FR-38 (v0.45): тумблер темы — одна иконка светлая ↔ тёмная. */
export function ThemeSwitcher() {
  const { mode, setMode } = useTheme();
  const next = mode === 'dark' ? 'light' : 'dark';

  return (
    <button
      type="button"
      aria-label={t(next === 'dark' ? 'theme.dark' : 'theme.light')}
      title={t(next === 'dark' ? 'theme.dark' : 'theme.light')}
      aria-pressed={mode === 'dark'}
      onClick={() => setMode(next)}
      className="rounded-md p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
    >
      {mode === 'dark' ? <IconSun /> : <IconMoon />}
    </button>
  );
}
