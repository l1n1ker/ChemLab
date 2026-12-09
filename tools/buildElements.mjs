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
  // v0.40: валентности из степеней окисления снапшота — модули ненулевых
  // степеней; скобочные (экзотические) исключаются; вики-разметка снимается.
  const osRaw = entry.oxidation_state;
  const valences = [];
  if (typeof osRaw === 'string') {
    for (const token of osRaw.replace(/'''/g, '').split(',')) {
      const t = token.trim();
      if (!t || t.startsWith('(')) continue;
      const n = parseInt(t.replace('±', ''), 10);
      if (!Number.isNaN(n) && n !== 0) {
        const v = Math.abs(n);
        if (!valences.includes(v)) valences.push(v);
      }
    }
  }
  valences.sort((a, b) => a - b);
  const shells = Array.isArray(entry.shell) ? entry.shell : null;
  if (!shells) {
    throw new Error(`Нет конфигурации по слоям для ${symbol}`);
  }
  facts[symbol] = {
    symbol,
    atomicNumber: entry.number,
    atomicMass: round3(mass),
    valences,
    shells,
    ...(typeof pauling === 'number' ? { electronegativity: pauling } : {}),
  };
  void key;
}

const body = Object.values(facts)
  .sort((a, b) => a.atomicNumber - b.atomicNumber)
  .map((f) => {
    const en =
      f.electronegativity === undefined ? '' : `, electronegativity: ${f.electronegativity}`;
    const val = `, valences: [${f.valences.join(', ')}]`;
    const sh = `, shells: [${f.shells.join(', ')}]`;
    return `  ${f.symbol}: { symbol: '${f.symbol}', atomicNumber: ${f.atomicNumber}, atomicMass: ${f.atomicMass}${en}${val}${sh} },`;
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
  /**
   * Валентности из степеней окисления снапшота (v0.40): модули ненулевых
   * степеней без скобочных; пустой список — нет данных (благородные газы,
   * сверхтяжёлые) — соединений в школьной модели не образуют (FR-5, P1).
   */
  valences: number[];
  /** Электроны по слоям нейтрального атома (FR-44, v0.61) — с аномалиями Cr/Cu. */
  shells: number[];
}

export const ELEMENT_FACTS: Record<string, ElementFacts> = {
${body}
};
`;

writeFileSync(TARGET, out);
console.log(`OK: ${TARGET} — ${Object.keys(facts).length} элементов`);
