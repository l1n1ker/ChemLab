// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import type { Element } from '../types';
import { ELEMENT_FACTS } from './elementsFacts.generated';
import { ELEMENT_OVERLAY } from './elementsOverlay';
import { PERIODIC_TABLE } from './periodicTable';

/**
 * Справочник активных элементов (SPEC.md 7.1) — собирается по TR-7:
 * факты из сгенерированного снапшота (elementsFacts.generated.ts),
 * редакторская надстройка из elementsOverlay.ts (валентности DR-2, CPK),
 * русские названия из periodicTable.ts.
 * NFR-4: данные версионируются как часть спеки; изменение = ревизия спеки.
 * Активный набор — ключи overlay; у благородных газов список валентностей
 * пуст — соединений нет (v0.28), ЭО не задана (P1).
 */
export const ELEMENTS: Record<string, Element> = Object.fromEntries(
  Object.entries(ELEMENT_OVERLAY).map(([symbol, overlay]) => {
    const facts = ELEMENT_FACTS[symbol];
    if (!facts) throw new Error(`Нет фактов для элемента: ${symbol}`);
    const entry = PERIODIC_TABLE.find((e) => e.symbol === symbol);
    if (!entry) throw new Error(`Нет позиции в таблице для элемента: ${symbol}`);
    const element: Element = {
      symbol,
      name: entry.name,
      atomicNumber: facts.atomicNumber,
      atomicMass: facts.atomicMass,
      valences: overlay.valences,
      cpkColor: overlay.cpkColor,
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
