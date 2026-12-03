#!/usr/bin/env node
// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

/**
 * FR-37 / TR-3: валидатор контента базы знаний.
 * Проверяет схему карточек, допустимость лицензии и формат ссылок.
 * Привязку entityRef к каталогу проверяет контрактный тест
 * (src/domain/kb.test.ts) — здесь только файлуровневые правила.
 * Запуск: node tools/validateKb.mjs
 */

import { readdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIRS = ['content/kb', 'content/kb-sa'];
const ALLOWED_LICENSES = ['CC BY 4.0', 'CC BY-SA 4.0', 'CC0 1.0'];

let errors = 0;
let count = 0;
const ids = new Set();

for (const dir of DIRS) {
  const abs = join(ROOT, dir);
  let files = [];
  try {
    files = readdirSync(abs).filter((f) => f.endsWith('.json'));
  } catch {
    continue; // каталога нет — не ошибка
  }
  for (const file of files) {
    const path = join(dir, file);
    let card;
    try {
      card = JSON.parse(readFileSync(join(abs, file), 'utf8'));
    } catch (e) {
      console.error(`✗ ${path}: не JSON — ${e.message}`);
      errors++;
      continue;
    }
    count++;
    const fail = (msg) => {
      console.error(`✗ ${path}: ${msg}`);
      errors++;
    };
    if (!/^[a-z0-9-]+$/.test(card.id ?? '')) fail('id должен быть kebab-case');
    if (ids.has(card.id)) fail(`id «${card.id}» дублируется`);
    ids.add(card.id);
    if (!/^(element|substance):[A-Za-z0-9]+$/.test(card.entityRef ?? ''))
      fail('entityRef должен быть «element:<символ>» или «substance:<id>»');
    if (!card.topic) fail('нет темы');
    if (typeof card.text !== 'string' || card.text.length < 50) fail('текст слишком короткий');
    if (!card.source) fail('нет источника');
    if (!ALLOWED_LICENSES.includes(card.license))
      fail(`лицензия «${card.license}» недопустима (${ALLOWED_LICENSES.join(', ')})`);
    for (const link of card.links ?? []) {
      if (!link.label) fail('у ссылки нет подписи');
      if (!/^https?:\/\//.test(link.url ?? '')) fail(`ссылка «${link.url}» не http(s)`);
    }
  }
}

if (errors > 0) {
  console.error(`\nНайдено ошибок: ${errors} (карточек: ${count})`);
  process.exit(1);
}
console.log(`OK — проверено карточек: ${count}`);
