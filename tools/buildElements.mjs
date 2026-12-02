// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

/**
 * Dev-time инструмент (TR-7, SPEC.md 15.5): генерирует
 * src/domain/data/elementsFacts.generated.ts из снапшота komed3/periodic-table
 * (MIT, tools/elements.src.json, снимок 2025-09-25).
 *
 * Факты на элемент: номер, стандартная атомная масса (fallback — atomic_mass),
 * электроотрицательность по Полингу (отсутствует у благородных газов — P1).
 * Активный набор, валентности и CPK — рукописный overlay elementsOverlay.ts,
 * генератором не затирается. Запуск: node tools/buildElements.mjs
 */

import { readFileSync, writeFileSync } from 'node:fs';

const SOURCE = 'tools/elements.src.json';
const TARGET = 'src/domain/data/elementsFacts.generated.ts';

const snapshot = JSON.parse(readFileSync(SOURCE, 'utf-8'));

function round3(value) {
  return Math.round(value * 1000) / 1000;
}

const facts = {};
for (const [key, entry] of Object.entries(snapshot)) {
  const symbol = entry.symbol;
  const mass = entry.standard_atomic_weight?.value ?? entry.atomic_mass?.value;
  if (mass === undefined) {
    throw new Error(`Нет атомной массы для ${symbol}`);
  }
  const pauling = entry.negativity?.pauling;
  facts[symbol] = {
    symbol,
    atomicNumber: entry.number,
    atomicMass: round3(mass),
    ...(typeof pauling === 'number' ? { electronegativity: pauling } : {}),
  };
  void key;
}

const body = Object.values(facts)
  .sort((a, b) => a.atomicNumber - b.atomicNumber)
  .map((f) => {
    const en = f.electronegativity === undefined ? '' : `, electronegativity: ${f.electronegativity}`;
    return `  ${f.symbol}: { symbol: '${f.symbol}', atomicNumber: ${f.atomicNumber}, atomicMass: ${f.atomicMass}${en} },`;
  })
  .join('\n');

const out = `// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

/**
 * СГЕНЕРИРОВАНО tools/buildElements.mjs — не редактировать вручную (TR-7).
 * Факты элементов из снапшота komed3/periodic-table (MIT, снимок 2025-09-25).
 */
export interface ElementFacts {
  symbol: string;
  atomicNumber: number;
  /** Стандартная атомная масса, округление до 3 знаков (школьная точность). */
  atomicMass: number;
  /** ЭО Полинга; отсутствует, где справочно не определена (благородные газы, P1). */
  electronegativity?: number;
}

export const ELEMENT_FACTS: Record<string, ElementFacts> = {
${body}
};
`;

writeFileSync(TARGET, out);
console.log(`OK: ${TARGET} — ${Object.keys(facts).length} элементов`);
