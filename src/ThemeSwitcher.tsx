// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { IconButton } from './components/ui';
import { t } from './i18n/ru';
import { IconMoon, IconSun } from './icons';
import { useTheme } from './theme';

/** FR-38 (v0.45): тумблер темы — одна иконка светлая ↔ тёмная. */
export function ThemeSwitcher() {
  const { mode, setMode } = useTheme();
  const next = mode === 'dark' ? 'light' : 'dark';

  return (
    <IconButton
      aria-label={t(next === 'dark' ? 'theme.dark' : 'theme.light')}
      title={t(next === 'dark' ? 'theme.dark' : 'theme.light')}
      aria-pressed={mode === 'dark'}
      onClick={() => setMode(next)}
    >
      {mode === 'dark' ? <IconSun /> : <IconMoon />}
    </IconButton>
  );
}
