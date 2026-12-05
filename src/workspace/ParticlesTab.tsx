// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import type { ParticleKind } from '../domain/atomBuilder';
import { t } from '../i18n/ru';

/**
 * FR-44 (v0.61): вкладка «Частицы» в «Реактивах» — протон, нейтрон,
 * электрон для зоны сборки атома. Частицы не являются объектами стола:
 * при «Готово» они добавляются в первую зону сборки (или создают её).
 */

export const PARTICLES: { kind: ParticleKind; sign: string }[] = [
  { kind: 'protons', sign: 'p⁺' },
  { kind: 'neutrons', sign: 'n⁰' },
  { kind: 'electrons', sign: 'e⁻' },
];

interface ParticlesTabProps {
  onAdd: (kind: ParticleKind) => void;
  onHover: (kind: ParticleKind | null) => void;
}

export function ParticlesTab({ onAdd, onHover }: ParticlesTabProps) {
  return (
    <ul className="space-y-2">
      {PARTICLES.map(({ kind, sign }) => (
        <li key={kind}>
          <button
            type="button"
            data-particle={kind}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left ring-1 ring-slate-200 hover:bg-slate-50 dark:ring-slate-700 dark:hover:bg-slate-800"
            onClick={() => onAdd(kind)}
            onMouseEnter={() => onHover(kind)}
            onMouseLeave={() => onHover(null)}
            onFocus={() => onHover(kind)}
            onBlur={() => onHover(null)}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sm font-bold text-sky-900 dark:bg-sky-900/50 dark:text-sky-200">
              {sign}
            </span>
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              {t(`particle.${kind}.name`)}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
