// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

/**
 * TR-8 (v0.65), этап 3b: применение ручных черновиков карточек.
 * Принимает JSON-файл вида:
 *   {
 *     "accept": [{ key, formula, displayFormula?, name, name_en?, class?,
 *                  stateAtSTP?, atoms: ["Na","Cl"],
 *                  bonds: [{ atoms: [0,1], order: 1, kind: "ionic" }] }],
 *     "reject": [{ key, formula?, name_ru, reason }]
 *   }
 * key — ключ из отчёта mission-substances-match.json (формула или
 * "name:<en>"); оттуда же подтягивается список задач (exercises).
 *
 * Проверки приёма — те же, что в draftSubstanceCards.mjs:
 * состав атомов = формуле, элементы из таблицы, граф связен, без циклов
 * (SPEC TBD), валентности — предупреждение.
 * Кандидаты пишутся в content/sources/substance-candidates.json с
 * unverified: true, source: 'manual-draft'.
 *
 * Запуск: node tools/applyCandidateDrafts.mjs <file.json>
 */

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const MATCH = join(ROOT, 'content', 'sources', 'mission-substances-match.json');
const CANDIDATES = join(ROOT, 'content', 'sources', 'substance-candidates.json');
const PERIODIC = join(ROOT, 'src', 'domain', 'data', 'periodicTable.ts');
const ELEMENTS_SRC = join(ROOT, 'src', 'domain', 'data', 'elementsFacts.generated.ts');

const inputFile = process.argv[2];
if (!inputFile) {
  console.error('Запуск: node tools/applyCandidateDrafts.mjs <file.json>');
  process.exit(1);
}

// --- Справочники (копия логики draftSubstanceCards.mjs) ------------------------

function loadElementSymbols() {
  const src = readFileSync(PERIODIC, 'utf-8');
  const symbols = new Set();
  const re = /"symbol":\s*"([A-Z][a-z]?)"/g;
  let m;
  while ((m = re.exec(src)) !== null) symbols.add(m[1]);
  return symbols;
}

function loadMaxValences() {
  const src = readFileSync(ELEMENTS_SRC, 'utf-8');
  const maxes = new Map();
  const re = /^ {2}([A-Z][a-z]?): \{[^}]*valences: \[([^\]]*)\]/gm;
  let m;
  while ((m = re.exec(src)) !== null) {
    const nums = m[2]
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => n > 0);
    if (nums.length > 0) maxes.set(m[1], Math.max(...nums));
  }
  return maxes;
}

// --- Формулы -------------------------------------------------------------------

const SUBSCRIPTS = {
  '₀': '0',
  '₁': '1',
  '₂': '2',
  '₃': '3',
  '₄': '4',
  '₅': '5',
  '₆': '6',
  '₇': '7',
  '₈': '8',
  '₉': '9',
};

function parseFormulaLoose(raw) {
  const normalized = raw.trim().replace(/[₀-₉]/g, (c) => SUBSCRIPTS[c]);
  if (normalized === '') return null;
  let i = 0;
  function readCount() {
    let digits = '';
    while (i < normalized.length && /\d/.test(normalized[i])) digits += normalized[i++];
    return digits === '' ? 1 : Number(digits);
  }
  function merge(target, source, mult) {
    for (const [symbol, n] of source) target.set(symbol, (target.get(symbol) ?? 0) + n * mult);
  }
  function parseGroup(closing) {
    const counts = new Map();
    while (i < normalized.length) {
      const ch = normalized[i];
      if (ch === ')') {
        if (closing === null) return null;
        i++;
        return counts;
      }
      if (ch === '(') {
        i++;
        const inner = parseGroup(')');
        if (inner === null) return null;
        merge(counts, inner, readCount());
      } else if (/[A-Z]/.test(ch)) {
        let symbol = ch;
        i++;
        if (i < normalized.length && /[a-z]/.test(normalized[i])) symbol += normalized[i++];
        counts.set(symbol, (counts.get(symbol) ?? 0) + readCount());
      } else {
        return null;
      }
    }
    return closing === null && counts.size > 0 ? counts : null;
  }
  const result = parseGroup(null);
  return result !== null && i === normalized.length ? result : null;
}

function sameCounts(a, b) {
  if (a.size !== b.size) return false;
  for (const [k, v] of a) if (b.get(k) !== v) return false;
  return true;
}

function hasCycle(atomCount, bonds) {
  // Циклы считаем только по ковалентным связям: ионные связи металл-анион
  // не образуют структурного кольца (конвенция каталога, см. CaCO3 в
  // substances.ts) — иначе любая соль с двумя ионными связями к одному
  // аниону дала бы ложный «цикл».
  const adj = Array.from({ length: atomCount }, () => []);
  for (const b of bonds) {
    if (b.kind === 'ionic') continue;
    adj[b.atoms[0]].push(b.atoms[1]);
    adj[b.atoms[1]].push(b.atoms[0]);
  }
  const visited = new Set();
  function dfs(node, parent) {
    visited.add(node);
    for (const next of adj[node]) {
      if (!visited.has(next)) {
        if (dfs(next, node)) return true;
      } else if (next !== parent) {
        return true;
      }
    }
    return false;
  }
  for (let i = 0; i < atomCount; i++) {
    if (!visited.has(i) && dfs(i, -1)) return true;
  }
  return false;
}

// --- Проверка карточки ----------------------------------------------------------

const VALID_CLASSES = new Set(['simple', 'oxide', 'acid', 'base', 'salt']);
const VALID_STATES = new Set(['solid', 'liquid', 'gas']);

function validateCard(card, symbols, maxValences) {
  const warnings = [];
  if (
    typeof card.formula !== 'string' ||
    !Array.isArray(card.atoms) ||
    !Array.isArray(card.bonds)
  ) {
    return { ok: false, reason: 'неполная карточка (formula/atoms/bonds)' };
  }
  const formulaCounts = parseFormulaLoose(card.formula);
  if (!formulaCounts) return { ok: false, reason: `формула не парсится: ${card.formula}` };
  const atomCounts = new Map();
  for (const element of card.atoms) {
    if (!symbols.has(element)) return { ok: false, reason: `неизвестный элемент: ${element}` };
    atomCounts.set(element, (atomCounts.get(element) ?? 0) + 1);
  }
  if (!sameCounts(formulaCounts, atomCounts)) {
    return { ok: false, reason: 'состав атомов не совпадает с формулой' };
  }
  for (const b of card.bonds) {
    const [x, y] = b.atoms ?? [];
    if (
      !Number.isInteger(x) ||
      !Number.isInteger(y) ||
      x === y ||
      x < 0 ||
      y < 0 ||
      x >= card.atoms.length ||
      y >= card.atoms.length
    ) {
      return { ok: false, reason: `битая связь: ${JSON.stringify(b)}` };
    }
    if (![1, 2, 3].includes(b.order))
      return { ok: false, reason: `кратность не 1–3: ${JSON.stringify(b)}` };
  }
  if (card.atoms.length > 1) {
    const adj = Array.from({ length: card.atoms.length }, () => []);
    for (const b of card.bonds) {
      adj[b.atoms[0]].push(b.atoms[1]);
      adj[b.atoms[1]].push(b.atoms[0]);
    }
    const seen = new Set([0]);
    const stack = [0];
    while (stack.length) {
      for (const n of adj[stack.pop()])
        if (!seen.has(n)) {
          seen.add(n);
          stack.push(n);
        }
    }
    if (seen.size !== card.atoms.length) return { ok: false, reason: 'структура несвязна' };
  }
  if (hasCycle(card.atoms.length, card.bonds)) {
    return { ok: false, reason: 'циклическая структура (не поддерживается, SPEC TBD)' };
  }
  const bondSums = new Array(card.atoms.length).fill(0);
  for (const b of card.bonds) {
    bondSums[b.atoms[0]] += b.order;
    bondSums[b.atoms[1]] += b.order;
  }
  card.atoms.forEach((element, i) => {
    const max = maxValences.get(element);
    if (max !== undefined && bondSums[i] > max) {
      warnings.push(`${element}[${i}]: сумма связей ${bondSums[i]} > валентность ${max}`);
    }
  });
  return { ok: true, warnings };
}

// --- Применение -----------------------------------------------------------------

function main() {
  const symbols = loadElementSymbols();
  const maxValences = loadMaxValences();
  const match = JSON.parse(readFileSync(MATCH, 'utf-8'));
  const draft = JSON.parse(readFileSync(inputFile, 'utf-8'));

  const store = existsSync(CANDIDATES)
    ? JSON.parse(readFileSync(CANDIDATES, 'utf-8'))
    : { kind: 'substance-candidates', updated: '', candidates: {}, rejected: {} };
  store.candidates ??= {};
  store.rejected ??= {};

  const byKey = new Map();
  for (const m of match.missing)
    byKey.set(m.formula ?? `name:${(m.name_en || m.name_ru).toLowerCase()}`, m);

  let accepted = 0;
  let declined = 0;
  const problems = [];

  for (const card of draft.accept ?? []) {
    const key = card.key ?? card.formula;
    const mention = byKey.get(key);
    const check = validateCard(card, symbols, maxValences);
    if (!check.ok) {
      problems.push(`✗ ${key}: ${check.reason}`);
      continue;
    }
    if (!VALID_CLASSES.has(card.class)) delete card.class;
    if (!VALID_STATES.has(card.stateAtSTP)) delete card.stateAtSTP;
    store.candidates[key] = {
      formula: card.formula,
      displayFormula: card.displayFormula ?? card.formula,
      name: card.name,
      ...(card.name_en ? { name_en: card.name_en } : {}),
      ...(card.class ? { class: card.class } : {}),
      ...(card.stateAtSTP ? { stateAtSTP: card.stateAtSTP } : {}),
      structure: {
        atoms: card.atoms.map((element) => ({ element })),
        bonds: card.bonds.map((b) => ({
          atoms: [b.atoms[0], b.atoms[1]],
          order: b.order,
          kind: b.kind === 'ionic' ? 'ionic' : 'covalent',
        })),
      },
      unverified: true,
      source: 'manual-draft',
      ...(check.warnings.length > 0 ? { warnings: check.warnings } : {}),
      exercises: mention ? mention.exercises : [],
    };
    accepted++;
  }

  for (const rej of draft.reject ?? []) {
    const key =
      rej.key ?? rej.formula ?? `name:${(rej.name_en || rej.name_ru || '').toLowerCase()}`;
    if (store.rejected[key] || store.candidates[key]) continue;
    const mention = byKey.get(key);
    store.rejected[key] = {
      name_ru: rej.name_ru ?? mention?.name_ru ?? '',
      ...(mention?.name_en ? { name_en: mention.name_en } : {}),
      formula: rej.formula ?? mention?.formula ?? null,
      reason: rej.reason,
      exercises: mention ? mention.exercises : [],
    };
    declined++;
  }

  store.updated = new Date().toISOString();
  writeFileSync(CANDIDATES, `${JSON.stringify(store, null, 1)}\n`, 'utf-8');

  console.log(`Принято: ${accepted}, отклонено: ${declined}`);
  for (const p of problems) console.log(p);
  console.log(
    `Итого в хранилище: кандидатов ${Object.keys(store.candidates).length}, отклонённых ${Object.keys(store.rejected).length}`,
  );
}

main();
