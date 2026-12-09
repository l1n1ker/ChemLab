// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

/**
 * TR-8 (v0.66): генератор src/domain/data/substancesCandidates.generated.ts
 * из content/sources/substance-candidates.json + substance-verification.json.
 *
 * Правило включения (v0.66):
 *  verified-structure / verified-formula → в каталог без флага;
 *  not-found → в каталог с unverified: true (ярлык «на сверке», P1);
 *  conflict / formula-mismatch → пропускаются (до ручной сверки).
 * Свойств сверх формулы/массы записи не дают; обогащение — PubChem-view (TR-7).
 *
 * Запуск: node tools/buildCandidates.mjs
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const CANDIDATES = join(ROOT, 'content', 'sources', 'substance-candidates.json');
const VERIFICATION = join(ROOT, 'content', 'sources', 'substance-verification.json');
const EXISTING = join(ROOT, 'src', 'domain', 'data', 'substances.ts');
const OUT = join(ROOT, 'src', 'domain', 'data', 'substancesCandidates.generated.ts');
const ELEMENTS_SRC = join(ROOT, 'src', 'domain', 'data', 'elementsFacts.generated.ts');

// --- Атомные массы (для контрольной проверки состава; mm в рантайме) -----------

function loadAtomicMasses() {
  const src = readFileSync(ELEMENTS_SRC, 'utf-8');
  const masses = new Map();
  const re = /^ {2}([A-Z][a-z]?): \{[^}]*atomicMass: ([\d.]+)/gm;
  let m;
  while ((m = re.exec(src)) !== null) masses.set(m[1], Number(m[2]));
  return masses;
}

// --- id ------------------------------------------------------------------------

function loadExistingIds() {
  const src = readFileSync(EXISTING, 'utf-8');
  const ids = new Set();
  const re = /id: '([^']+)'/g;
  let m;
  while ((m = re.exec(src)) !== null) ids.add(m[1]);
  return ids;
}

function slugify(key, taken) {
  let slug = key
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .replace(/^(\d+)/, '_$1');
  if (!slug) slug = 'substance';
  let id = slug;
  let n = 2;
  while (taken.has(id)) {
    id = `${slug}-${n}`;
    n++;
  }
  taken.add(id);
  return id;
}

// --- displayFormula с подстрочными цифрами --------------------------------------

const SUBS = { 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉' };

function subscriptDigits(formula) {
  return formula.replace(
    /([A-Za-z)\]])(\d+)/g,
    (_, prev, digits) => prev + [...digits].map((d) => SUBS[d]).join(''),
  );
}

// --- Генерация ------------------------------------------------------------------

function tsEntry(entry, id) {
  const lines = [];
  lines.push(`  {`);
  lines.push(
    `    id: '${id}', formula: '${entry.formula}', displayFormula: '${subscriptDigits(entry.displayFormula ?? entry.formula)}',`,
  );
  lines.push(
    `    name: '${entry.name.replace(/'/g, "\\'")}', molarMass: mm(${JSON.stringify(countAtoms(entry)).replace(/\[/g, '[').replace(/\]/g, ']')}),`,
  );
  if (entry.class) lines.push(`    class: '${entry.class}',`);
  if (entry.stateAtSTP) lines.push(`    stateAtSTP: '${entry.stateAtSTP}',`);
  if (entry.unverified) lines.push(`    unverified: true,`);
  lines.push(`    structure: {`);
  lines.push(
    `      atoms: [${entry.structure.atoms.map((a) => `atom('${a.element}')`).join(', ')}],`,
  );
  const bonds = entry.structure.bonds.map(
    (b) => `bond(${b.atoms[0]}, ${b.atoms[1]}, ${b.order}${b.kind === 'ionic' ? ", 'ionic'" : ''})`,
  );
  lines.push(`      bonds: [${bonds.join(', ')}],`);
  lines.push(`    },`);
  lines.push(`  },`);
  return lines.join('\n');
}

function countAtoms(entry) {
  const counts = new Map();
  for (const a of entry.structure.atoms) counts.set(a.element, (counts.get(a.element) ?? 0) + 1);
  return [...counts.entries()];
}

function main() {
  const store = JSON.parse(readFileSync(CANDIDATES, 'utf-8'));
  const verification = JSON.parse(readFileSync(VERIFICATION, 'utf-8'));
  const taken = loadExistingIds();

  const include = [];
  const skipped = [];
  for (const [key, entry] of Object.entries(store.candidates)) {
    const status = verification.results[key]?.status;
    if (status === 'verified-structure' || status === 'verified-formula') {
      include.push({ key, entry, unverified: false });
    } else if (status === 'not-found') {
      include.push({ key, entry, unverified: true });
    } else {
      skipped.push({ key, status });
    }
  }

  const header = `// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

/**
 * СГЕНЕРИРОВАНО tools/buildCandidates.mjs — не редактировать вручную (TR-8, v0.66).
 * Кандидаты из задач (TR-8): verified — свёрнуты с PubChem-снапшотом;
 * unverified: true — CID не найден, запись «на сверке» (P1).
 * Обновление: повторный запуск генератора после сверки.
 */

import type { Substance } from '../types';
import { ELEMENTS } from './elements';

type Vec3 = [number, number, number];

function atom(element: string, position?: Vec3) {
  return { element, position };
}

function bond(a: number, b: number, order: 1 | 2 | 3, kind: 'covalent' | 'ionic' = 'covalent') {
  return { atoms: [a, b] as [number, number], order, kind };
}

function mm(counts: [string, number][]): number {
  return counts.reduce((sum, [symbol, n]) => sum + ELEMENTS[symbol].atomicMass * n, 0);
}

export const SUBSTANCE_CANDIDATES: Substance[] = [
`;

  const entries = [];
  for (const { key, entry, unverified } of include) {
    const id = slugify(key, taken);
    const withId = { ...entry, ...(unverified ? { unverified: true } : {}) };
    delete withId.verification;
    entries.push(tsEntry(withId, id));
  }

  const body = `${header}${entries.join('\n')}\n];\n`;
  writeFileSync(OUT, body, 'utf-8');

  console.log(
    `Включено: ${include.length} (из них на сверке: ${include.filter((i) => i.unverified).length})`,
  );
  console.log(`Пропущено: ${skipped.length}`);
  console.log(`Файл: ${OUT}`);
}

main();
