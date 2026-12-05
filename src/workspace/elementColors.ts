// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import type { PeriodicEntry } from '../domain/data/periodicTable';

/**
 * Школьная окраска групп (FR-28, v0.12): единая для таблицы магазина
 * и атомов на столе. CPK остаётся в 3D-инспекторе.
 * FR-42 (v0.59): переопределения цвета — по группам элементов.
 */

export type ElementColorGroup =
  | 'frow'
  | 'alkali'
  | 'alkaline'
  | 'halogen'
  | 'noble'
  | 'metalloid'
  | 'nonmetal'
  | 'metal';

export const ELEMENT_COLOR_GROUPS: Record<ElementColorGroup, string> = {
  frow: '#fbcfe8',
  alkali: '#fecaca',
  alkaline: '#fed7aa',
  halogen: '#bbf7d0',
  noble: '#e9d5ff',
  metalloid: '#fde68a',
  nonmetal: '#a7f3d0',
  metal: '#bfdbfe',
};

export function elementColorGroup(entry: PeriodicEntry): ElementColorGroup {
  if (entry.fRow) return 'frow';
  if (entry.iupacGroup === 1 && entry.number > 1) return 'alkali';
  if (entry.iupacGroup === 2) return 'alkaline';
  if (entry.iupacGroup === 17) return 'halogen';
  if (entry.iupacGroup === 18) return 'noble';
  if (entry.category === 'metalloid') return 'metalloid';
  if (entry.category === 'nonmetal') return 'nonmetal';
  return 'metal';
}

export function elementColor(
  entry: PeriodicEntry,
  overrides?: Partial<Record<ElementColorGroup, string>>,
): string {
  const group = elementColorGroup(entry);
  return overrides?.[group] ?? ELEMENT_COLOR_GROUPS[group];
}
