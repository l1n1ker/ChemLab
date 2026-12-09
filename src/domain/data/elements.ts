// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import type { Element } from '../types';
import { ELEMENT_FACTS } from './elementsFacts.generated';
import { CPK_COLORS, ELEMENT_OVERLAY } from './elementsOverlay';
import { PERIODIC_TABLE } from './periodicTable';

/**
 * Справочник активных элементов (SPEC.md 7.1) — собирается по TR-7:
 * факты из сгенерированного снапшота (elementsFacts.generated.ts),
 * редакторская надстройка из elementsOverlay.ts (валентности DR-2, CPK),
 * русские названия из periodicTable.ts.
 * NFR-4: данные версионируются как часть спеки; изменение = ревизия спеки.
 * Активный набор (v0.40) — все 118 элементов: валентности 31 школьного —
 * рукописный overlay (DR-2), остальных — из степеней окисления снапшота;
 * пустой список (часть благородных, сверхтяжёлые) — соединений нет (FR-5, P1).
 * v0.67: Xe и Kr — с валентностями в overlay (есть устойчивые соединения).
 */
export const ELEMENTS: Record<string, Element> = Object.fromEntries(
  PERIODIC_TABLE.map((entry) => {
    const symbol = entry.symbol;
    const facts = ELEMENT_FACTS[symbol];
    if (!facts) throw new Error(`Нет фактов для элемента: ${symbol}`);
    const overlay = ELEMENT_OVERLAY[symbol];
    const element: Element = {
      symbol,
      name: entry.name,
      atomicNumber: facts.atomicNumber,
      atomicMass: facts.atomicMass,
      valences: overlay ? overlay.valences : facts.valences,
      cpkColor: overlay ? overlay.cpkColor : (CPK_COLORS[symbol] ?? '#D9D9D9'),
      ...(facts.electronegativity !== undefined
        ? { electronegativity: facts.electronegativity }
        : {}),
    };
    return [symbol, element];
  }),
);

export function getElement(symbol: string): Element {
  const element = ELEMENTS[symbol];
  if (!element) {
    throw new Error(`Неизвестный элемент: ${symbol}`);
  }
  return element;
}
