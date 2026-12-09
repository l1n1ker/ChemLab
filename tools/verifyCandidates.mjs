// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

/**
 * TR-8 (v0.65), этап 4: сверка черновых карточек с PubChem-снапшотом (TR-7).
 * Для каждого кандидата из content/sources/substance-candidates.json:
 * 1) находит CID (по name_en, затем по формуле);
 * 2) снимает запись PubChem в content/sources/pubchem-candidates/<cid>.json;
 * 3) сравнивает состав и граф связей (ионные связи конвенции каталога при
 *    сравнении игнорируются — PubChem ионные не хранит).
 *
 * Статусы:
 *  verified-structure — состав и мультимножество связей совпали;
 *  verified-formula   — состав совпал, структура сверяется по конвенции
 *                       (ионные твёрдые: у PubChem нет графа связей);
 *  conflict           — состав совпал, граф разошёлся;
 *  formula-mismatch   — состав разошёлся;
 *  not-found          — CID не найден.
 * Статус пишется в substance-verification.json; у verified-* флаг
 * unverified в substance-candidates.json снимается (остальные остаются
 * «на сверке», P1). Перезапуск безопасен: повторно сверяются только
 * записи без статуса или со статусом not-found.
 *
 * Запуск: node tools/verifyCandidates.mjs [--retry] [--limit N]
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const CANDIDATES = join(ROOT, 'content', 'sources', 'substance-candidates.json');
const VERIFICATION = join(ROOT, 'content', 'sources', 'substance-verification.json');
const RECORDS = join(ROOT, 'content', 'sources', 'pubchem-candidates');
const ELEMENTS_SRC = join(ROOT, 'src', 'domain', 'data', 'elementsFacts.generated.ts');

const DELAY_MS = 300;

const args = process.argv.slice(2);
const retry = args.includes('--retry');
const limit = args.includes('--limit') ? Number(args[args.indexOf('--limit') + 1]) : Infinity;

// --- Атомный номер → символ ----------------------------------------------------

function loadSymbolByNumber() {
  const src = readFileSync(ELEMENTS_SRC, 'utf-8');
  const map = new Map();
  const re = /^ {2}([A-Z][a-z]?): \{ symbol: '[^']*', atomicNumber: (\d+)/gm;
  let m;
  while ((m = re.exec(src)) !== null) map.set(Number(m[2]), m[1]);
  return map;
}

// --- Состав кандидата ------------------------------------------------------------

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

function countsToHill(counts) {
  const parts = [];
  const c = counts.get('C');
  if (c) parts.push(`C${c}`);
  const h = counts.get('H');
  if (h) parts.push(`H${h}`);
  for (const [symbol, n] of [...counts.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    if (symbol === 'C' || symbol === 'H') continue;
    parts.push(`${symbol}${n}`);
  }
  return parts.join('');
}

// --- PubChem -------------------------------------------------------------------

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return response.json();
}

async function resolveCid(candidate) {
  const queries = [];
  if (candidate.name_en) queries.push(candidate.name_en);
  if (candidate.name) queries.push(candidate.name);
  for (const query of queries) {
    try {
      const data = await fetchJson(
        `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/${encodeURIComponent(query)}/cids/JSON`,
      );
      const cids = data?.IdentifierList?.CID;
      if (cids?.length) return { cid: cids[0], query };
    } catch {
      // следующий вариант
    }
    await sleep(DELAY_MS);
  }
  // По формуле: fastformula принимает формулу без скобок-представлений, но
  // PubChem понимает Hill-запись — конвертируем.
  const counts = parseFormulaLoose(candidate.formula);
  if (counts) {
    try {
      const hill = countsToHill(counts);
      const data = await fetchJson(
        `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/fastformula/${encodeURIComponent(hill)}/cids/JSON?MaxRecords=5`,
      );
      const cids = data?.IdentifierList?.CID;
      if (cids?.length) return { cid: cids[0], query: `formula:${hill}` };
    } catch {
      // не нашлось
    }
  }
  return null;
}

async function fetchRecord(cid) {
  const file = join(RECORDS, `${cid}.json`);
  if (existsSync(file)) {
    return JSON.parse(readFileSync(file, 'utf-8'));
  }
  let record;
  try {
    record = await fetchJson(
      `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${cid}/JSON?record_type=3d`,
    );
  } catch {
    record = await fetchJson(`https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${cid}/JSON`);
  }
  writeFileSync(file, JSON.stringify(record));
  return record;
}

// --- Сравнение ------------------------------------------------------------------

/** Состав из PubChem-записи: элемент → количество. */
function pubchemCounts(compound, symbolByNumber) {
  const counts = new Map();
  for (const num of compound.atoms.element) {
    const symbol = symbolByNumber.get(num);
    if (!symbol) return null;
    counts.set(symbol, (counts.get(symbol) ?? 0) + 1);
  }
  return counts;
}

function sameCounts(a, b) {
  if (a.size !== b.size) return false;
  for (const [k, v] of a) if (b.get(k) !== v) return false;
  return true;
}

/**
 * Мультимножество связей кандидата: «элементы пары по алфавиту + кратность».
 * Ионные связи (конвенция каталога) исключаются — PubChem их не хранит.
 */
function candidateBondSet(structure) {
  const set = new Map();
  for (const bond of structure.bonds) {
    if (bond.kind === 'ionic') continue;
    const pair = [structure.atoms[bond.atoms[0]].element, structure.atoms[bond.atoms[1]].element]
      .sort()
      .join('-');
    const key = `${pair}:${bond.order}`;
    set.set(key, (set.get(key) ?? 0) + 1);
  }
  return set;
}

function pubchemBondSet(compound, symbolByNumber) {
  const set = new Map();
  const elements = compound.atoms.element;
  const aid1 = compound.bonds?.aid1 ?? [];
  const aid2 = compound.bonds?.aid2 ?? [];
  const order = compound.bonds?.order ?? [];
  for (let i = 0; i < aid1.length; i++) {
    const o = order[i];
    if (![1, 2, 3].includes(o)) return null; // ароматические и пр. — честный конфликт
    const pair = [
      symbolByNumber.get(elements[aid1[i] - 1]),
      symbolByNumber.get(elements[aid2[i] - 1]),
    ]
      .sort()
      .join('-');
    const key = `${pair}:${o}`;
    set.set(key, (set.get(key) ?? 0) + 1);
  }
  return set;
}

function sameBondSet(a, b) {
  if (a.size !== b.size) return false;
  for (const [k, v] of a) if (b.get(k) !== v) return false;
  return true;
}

// --- Основной цикл ---------------------------------------------------------------

async function main() {
  mkdirSync(RECORDS, { recursive: true });
  const symbolByNumber = loadSymbolByNumber();
  const store = JSON.parse(readFileSync(CANDIDATES, 'utf-8'));
  const verification = existsSync(VERIFICATION)
    ? JSON.parse(readFileSync(VERIFICATION, 'utf-8'))
    : { kind: 'substance-verification', updated: '', results: {} };

  const queue = Object.entries(store.candidates).filter(([key, candidate]) => {
    const prev = verification.results[key];
    if (!prev) return true;
    return retry && prev.status === 'not-found';
  });
  console.log(`Кандидатов: ${Object.keys(store.candidates).length}, к сверке: ${queue.length}`);

  let done = 0;
  const stats = {
    'verified-structure': 0,
    'verified-formula': 0,
    conflict: 0,
    'formula-mismatch': 0,
    'not-found': 0,
  };

  for (const [key, candidate] of queue) {
    if (done >= limit) break;
    try {
      const found = await resolveCid(candidate);
      await sleep(DELAY_MS);
      if (!found) {
        verification.results[key] = { status: 'not-found', name: candidate.name };
        stats['not-found']++;
        console.log(`? ${candidate.formula} — ${candidate.name}: CID не найден`);
      } else {
        const record = await fetchRecord(found.cid);
        const compound = record.PC_Compounds?.[0];
        const ourCounts = parseFormulaLoose(candidate.formula);
        const theirCounts = compound ? pubchemCounts(compound, symbolByNumber) : null;
        if (!compound || !ourCounts || !theirCounts) {
          verification.results[key] = {
            status: 'formula-mismatch',
            cid: found.cid,
            name: candidate.name,
            via: found.query,
          };
          stats['formula-mismatch']++;
        } else if (!sameCounts(ourCounts, theirCounts)) {
          verification.results[key] = {
            status: 'formula-mismatch',
            cid: found.cid,
            name: candidate.name,
            via: found.query,
            ours: countsToHill(ourCounts),
            theirs: countsToHill(theirCounts),
          };
          stats['formula-mismatch']++;
          console.log(
            `✗ ${candidate.formula} — ${candidate.name}: состав разошёлся (${countsToHill(theirCounts)})`,
          );
        } else {
          const ourBonds = candidateBondSet(candidate.structure);
          const theirBonds = pubchemBondSet(compound, symbolByNumber);
          if (theirBonds === null) {
            verification.results[key] = {
              status: 'conflict',
              cid: found.cid,
              name: candidate.name,
              via: found.query,
              detail: 'у PubChem ароматические/нестандартные связи',
            };
            stats.conflict++;
            console.log(
              `⚠ ${candidate.formula} — ${candidate.name}: ароматические связи у PubChem`,
            );
          } else if (theirBonds.size === 0 && ourBonds.size === 0) {
            verification.results[key] = {
              status: 'verified-formula',
              cid: found.cid,
              name: candidate.name,
              via: found.query,
            };
            stats['verified-formula']++;
          } else if (theirBonds.size === 0 && ourBonds.size > 0) {
            // Ионное твёрдое: PubChem не хранит граф — сверка по конвенции.
            verification.results[key] = {
              status: 'verified-formula',
              cid: found.cid,
              name: candidate.name,
              via: found.query,
              detail: 'у PubChem нет графа связей (ионное)',
            };
            stats['verified-formula']++;
          } else if (sameBondSet(ourBonds, theirBonds)) {
            verification.results[key] = {
              status: 'verified-structure',
              cid: found.cid,
              name: candidate.name,
              via: found.query,
            };
            stats['verified-structure']++;
          } else {
            verification.results[key] = {
              status: 'conflict',
              cid: found.cid,
              name: candidate.name,
              via: found.query,
              detail: `наши: ${[...ourBonds.entries()].map(([k, v]) => `${k}x${v}`).join(' ')}; pubchem: ${[...theirBonds.entries()].map(([k, v]) => `${k}x${v}`).join(' ')}`,
            };
            stats.conflict++;
            console.log(`✗ ${candidate.formula} — ${candidate.name}: граф разошёлся`);
          }
        }
      }
    } catch (err) {
      verification.results[key] = {
        status: 'not-found',
        name: candidate.name,
        detail: String(err.message ?? err),
      };
      stats['not-found']++;
      console.log(`? ${candidate.formula} — ${candidate.name}: ${err.message}`);
    }
    done++;
    if (done % 25 === 0) {
      verification.updated = new Date().toISOString();
      writeFileSync(VERIFICATION, `${JSON.stringify(verification, null, 1)}\n`, 'utf-8');
      console.log(`…${done}/${queue.length}`);
    }
  }

  // Снятие unverified у сверенных (P1: только после сверки).
  let unflagged = 0;
  for (const [key, result] of Object.entries(verification.results)) {
    if (
      (result.status === 'verified-structure' || result.status === 'verified-formula') &&
      store.candidates[key]
    ) {
      delete store.candidates[key].unverified;
      store.candidates[key].verification = {
        source: 'pubchem',
        cid: result.cid,
        status: result.status,
      };
      unflagged++;
    }
  }
  store.updated = new Date().toISOString();
  writeFileSync(CANDIDATES, `${JSON.stringify(store, null, 1)}\n`, 'utf-8');
  verification.updated = new Date().toISOString();
  writeFileSync(VERIFICATION, `${JSON.stringify(verification, null, 1)}\n`, 'utf-8');

  console.log(`\nСверено: ${done}; флаг unverified снят у ${unflagged}`);
  console.log('Статусы:', JSON.stringify(stats));
  console.log(`Отчёт: ${VERIFICATION}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
