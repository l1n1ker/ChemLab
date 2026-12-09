// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

/**
 * TR-8 (v0.65), этап 2: сопоставление извлечённых упоминаний с каталогом.
 * Читает снимок content/sources/mission-substances.json (extractSubstances.mjs),
 * собирает уникальные вещества, сверяет с каталогом src/domain/data/substances.ts
 * (по каноническому ключу формулы и по названию), пишет отчёт
 * content/sources/mission-substances-match.json.
 *
 * Запуск: node tools/matchMissionSubstances.mjs
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const SNAPSHOT = join(ROOT, 'content', 'sources', 'mission-substances.json');
const CATALOG_SRC = join(ROOT, 'src', 'domain', 'data', 'substances.ts');
const OUT = join(ROOT, 'content', 'sources', 'mission-substances-match.json');

// --- Канонический ключ формулы (копия логики src/domain/formulaSearch.ts) -----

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
    for (const [symbol, n] of source) {
      target.set(symbol, (target.get(symbol) ?? 0) + n * mult);
    }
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

function canonicalFormulaKey(raw) {
  const counts = parseFormulaLoose(raw);
  if (!counts) return null;
  return [...counts.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([symbol, n]) => `${symbol}${n}`)
    .join('');
}

// --- Каталог (заголовочные строки записей — компактные, парсятся регэкспом) ---

function loadCatalog() {
  const src = readFileSync(CATALOG_SRC, 'utf-8');
  const entries = [];
  const re = /id: '([^']+)', formula: '([^']+)', name: '([^']+)'/g;
  let m;
  while ((m = re.exec(src)) !== null) {
    entries.push({ id: m[1], formula: m[2], name: m[3] });
  }
  return entries;
}

// --- Сбор уникальных упоминаний -----------------------------------------------

function main() {
  const snapshot = JSON.parse(readFileSync(SNAPSHOT, 'utf-8'));
  const catalog = loadCatalog();
  const byFormulaKey = new Map();
  const byName = new Map();
  for (const entry of catalog) {
    const key = canonicalFormulaKey(entry.formula);
    if (key) byFormulaKey.set(key, entry);
    byName.set(entry.name.toLowerCase(), entry);
  }

  /** mentionKey → { mention, exercises: [], errors... } */
  const unique = new Map();
  let totalMentions = 0;
  let exercisesWithMentions = 0;
  let failedExercises = 0;

  for (const [missionId, entry] of Object.entries(snapshot.exercises)) {
    if (entry.error) {
      failedExercises++;
      continue;
    }
    if (!entry.mentions || entry.mentions.length === 0) continue;
    exercisesWithMentions++;
    for (const mention of entry.mentions) {
      totalMentions++;
      const key =
        (mention.formula && canonicalFormulaKey(mention.formula)) ??
        `name:${(mention.name_en || mention.name_ru).toLowerCase()}`;
      if (!unique.has(key)) {
        unique.set(key, { mention, exercises: [] });
      }
      unique.get(key).exercises.push(missionId);
    }
  }

  const inCatalog = [];
  const missing = [];
  for (const [key, { mention, exercises }] of unique) {
    const hit =
      (mention.formula && byFormulaKey.get(canonicalFormulaKey(mention.formula))) ??
      byName.get((mention.name_ru ?? '').toLowerCase()) ??
      null;
    const record = {
      name_ru: mention.name_ru,
      name_en: mention.name_en,
      formula: mention.formula,
      kind: mention.kind,
      exercises: [...new Set(exercises)].sort(),
      catalogId: hit ? hit.id : null,
    };
    (hit ? inCatalog : missing).push(record);
  }

  inCatalog.sort((a, b) => b.exercises.length - a.exercises.length);
  missing.sort((a, b) => b.exercises.length - a.exercises.length);

  const report = {
    kind: 'mission-substances-match',
    generated: new Date().toISOString(),
    stats: {
      exercisesTotal: Object.keys(snapshot.exercises).length,
      exercisesWithMentions,
      failedExercises,
      totalMentions,
      uniqueMentions: unique.size,
      inCatalog: inCatalog.length,
      missing: missing.length,
    },
    inCatalog,
    missing,
  };
  writeFileSync(OUT, `${JSON.stringify(report, null, 1)}\n`, 'utf-8');

  const s = report.stats;
  console.log(
    `Заданий в снимке: ${s.exercisesTotal} (с упоминаниями: ${s.exercisesWithMentions}, ошибок: ${s.failedExercises})`,
  );
  console.log(`Упоминаний всего: ${s.totalMentions}, уникальных: ${s.uniqueMentions}`);
  console.log(`В каталоге: ${s.inCatalog}, отсутствуют: ${s.missing}`);
  console.log(`Отчёт: ${OUT}`);
  console.log('\nТоп-20 отсутствующих:');
  for (const m of missing.slice(0, 20)) {
    console.log(
      `  ${m.formula ?? '?'} — ${m.name_ru} (${m.name_en}) · задач: ${m.exercises.length}`,
    );
  }
}

main();
