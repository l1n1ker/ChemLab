// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

/**
 * Dev-time инструмент (TR-7, SPEC.md 15.5): снимает снапшоты PubChem
 * (public domain, CC0-совместимо) для веществ каталога в content/sources/pubchem/.
 * Запись: PUG-REST record JSON (record_type=3d: атомы, связи, 3D-конформер).
 * Обновление данных = перезапуск этого скрипта + node tools/buildSubstances.mjs.
 * Запуск: node tools/fetchPubChem.mjs
 */

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const MAP_FILE = 'tools/substances.map.json';
const OUT_DIR = 'content/sources/pubchem';
const VIEW_DIR = 'content/sources/pubchem-view';
const DELAY_MS = 300;

const map = JSON.parse(readFileSync(MAP_FILE, 'utf-8'));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return response.json();
}

async function resolveCid(queries) {
  for (const query of queries) {
    try {
      const data = await fetchJson(
        `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/${encodeURIComponent(query)}/cids/JSON`,
      );
      const cids = data?.IdentifierList?.CID;
      if (cids?.length) return { cid: cids[0], query };
    } catch {
      // следующий вариант имени
    }
    await sleep(DELAY_MS);
  }
  return null;
}

mkdirSync(OUT_DIR, { recursive: true });
mkdirSync(VIEW_DIR, { recursive: true });

const results = [];
for (const entry of map) {
  const found = await resolveCid(entry.queries);
  if (!found) {
    console.log(`FAIL: ${entry.id} — CID не найден по ${JSON.stringify(entry.queries)}`);
    results.push({ ...entry, cid: null });
    continue;
  }
  try {
    let record;
    try {
      record = await fetchJson(
        `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${found.cid}/JSON?record_type=3d`,
      );
    } catch {
      // Нет 3D-конформера (ионные твёрдые, атомарные) — полная запись с 2D.
      record = await fetchJson(
        `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${found.cid}/JSON`,
      );
    }
    writeFileSync(join(OUT_DIR, `${found.cid}.json`), JSON.stringify(record));
    // PUG View: физические свойства (mp/bp/density) живут только здесь.
    try {
      const view = await fetchJson(
        `https://pubchem.ncbi.nlm.nih.gov/rest/pug_view/data/compound/${found.cid}/JSON`,
      );
      writeFileSync(join(VIEW_DIR, `${found.cid}.json`), JSON.stringify(view));
    } catch {
      console.log(`NOTE: ${entry.id} → CID ${found.cid}: нет PUG View (свойства не сняты)`);
    }
    console.log(`OK: ${entry.id} → CID ${found.cid} (${found.query})`);
    results.push({ ...entry, cid: found.cid });
  } catch (error) {
    console.log(`FAIL: ${entry.id} → CID ${found.cid}: ${error.message}`);
    results.push({ ...entry, cid: null });
  }
  await sleep(DELAY_MS);
}

writeFileSync(MAP_FILE, JSON.stringify(results, null, 2) + '\n');
console.log('Готово.');
