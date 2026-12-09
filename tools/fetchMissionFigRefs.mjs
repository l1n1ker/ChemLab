// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

/**
 * FR-36/FR-35 (v0.55…v0.57): второй проход иллюстраций — задачи, которые
 * ссылаются на рисунок текстом («Figure 5.12»): сам рисунок живёт на
 * странице раздела. Скрипт читает со страницы упражнений маппинг
 * «Figure X.Y → (slug раздела, якорь)» из ссылок aria-label="View Figure…",
 * скачивает рисунки со страниц разделов, склеивает и подключает к карточке
 * задания (поле image). Dev-time (TR-3), перезапуск безопасен: задачи
 * с уже заполненным image пропускаются.
 *
 * Запуск: node tools/fetchMissionFigRefs.mjs
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const OUT = join(ROOT, 'content', 'missions');
const ASSETS = join(OUT, 'assets');

/** Главы, где задачи ссылаются на рисунки текстом (разведка 2026-12). */
const REF_CHAPTERS = [5, 9, 10, 11, 14, 15];

const REF_RE = /(?:Figure|рис(?:унок|\.)?)\s*(\d+\.\d+)/g;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchText(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} для ${url}`);
  return res.text();
}

/** Маппинг «Figure X.Y → { slug, fragment }» со страницы упражнений главы. */
function figureMap(html) {
  const map = new Map();
  const re =
    /aria-label="View Figure (\d+\.\d+)"[^>]*data-page-slug="([^"]+)"[^>]*data-page-fragment="([^"]+)"/g;
  for (const m of html.matchAll(re)) {
    map.set(m[1], { slug: m[2], fragment: m[3] });
  }
  return map;
}

/** Хэш ресурса рисунка внутри блока с заданным якорем на странице раздела. */
function figureHash(page, fragment) {
  const i = page.indexOf(`id="${fragment}"`);
  if (i < 0) return null;
  const m = page.slice(i, i + 8000).match(/\/apps\/archive\/[^/]+\/resources\/([0-9a-f]{40})/);
  return m?.[1] ?? null;
}

async function fetchImage(version, hash) {
  const res = await fetch(`https://openstax.org/apps/archive/${version}/resources/${hash}`);
  if (!res.ok) throw new Error(`HTTP ${res.status} для ресурса ${hash}`);
  return Buffer.from(await res.arrayBuffer());
}

/** Склейка рисунков в один JPEG (≤720 px, белые промежутки). */
async function buildImage(buffers) {
  const parts = await Promise.all(
    buffers.map((b) =>
      sharp(b)
        .resize({ width: 720, withoutEnlargement: true })
        .flatten({ background: '#ffffff' })
        .toBuffer(),
    ),
  );
  const metas = await Promise.all(parts.map((p) => sharp(p).metadata()));
  const gap = 8;
  const width = Math.max(...metas.map((m) => m.width));
  const height = metas.reduce((s, m) => s + m.height, 0) + gap * (parts.length - 1);
  let top = 0;
  const composite = parts.map((input, i) => {
    const entry = { input, top, left: Math.floor((width - metas[i].width) / 2) };
    top += metas[i].height + gap;
    return entry;
  });
  return sharp({ create: { width, height, channels: 3, background: '#ffffff' } })
    .composite(composite)
    .jpeg({ quality: 80 })
    .toBuffer();
}

let attached = 0;
for (const n of REF_CHAPTERS) {
  const chDir = `ch${String(n).padStart(2, '0')}`;
  const html = await fetchText(`https://openstax.org/books/chemistry-2e/pages/${n}-exercises`);
  const figMap = figureMap(html);
  if (figMap.size === 0) {
    console.error(`Глава ${n}: нет ссылок на рисунки разделов — пропущена`);
    continue;
  }
  const pages = new Map(); // slug → html (ленивый кэш)
  const tree = JSON.parse(readFileSync(join(OUT, 'index.json'), 'utf-8'));
  const topic = tree.topics.find((t) => t.id === `ch${n}`);
  if (!topic) continue;

  for (const task of topic.tasks) {
    const path = join(OUT, task.file);
    const json = JSON.parse(readFileSync(path, 'utf-8'));
    const note = json.notes[0];
    if (note.image) continue; // иллюстрация уже есть (рисуночные задачи первого прохода)
    const refs = [...new Set([...note.text.matchAll(REF_RE)].map((m) => m[1]))];
    if (refs.length === 0) continue;

    const buffers = [];
    for (const ref of refs) {
      const target = figMap.get(ref);
      if (!target) {
        console.error(`  ${task.id}: Figure ${ref} не найдена на странице упражнений`);
        continue;
      }
      if (!pages.has(target.slug)) {
        pages.set(
          target.slug,
          await fetchText(`https://openstax.org/books/chemistry-2e/pages/${target.slug}`),
        );
        await sleep(400);
      }
      const page = pages.get(target.slug);
      const hash = figureHash(page, target.fragment);
      // Версия архива — со страницы раздела (на странице упражнений может не быть ресурсов).
      const version = page.match(/\/apps\/archive\/(\d{8}\.\d+)\/resources\//)?.[1];
      if (!hash || !version) {
        console.error(
          `  ${task.id}: Figure ${ref} — хэш/версия не найдены (${target.slug}#${target.fragment})`,
        );
        continue;
      }
      buffers.push(await fetchImage(version, hash));
      await sleep(300);
    }
    if (buffers.length === 0) continue;

    const imagePath = `${chDir}/ex-${json.mission.source.exercise.split('.')[1]}-fig.jpg`;
    const absImg = join(ASSETS, imagePath);
    mkdirSync(dirname(absImg), { recursive: true });
    writeFileSync(absImg, await buildImage(buffers));
    note.image = imagePath;
    note.height = Math.min(640, note.height + 220);
    json.mission.attribution = `${json.mission.attribution}; рис. — там же`;
    writeFileSync(path, JSON.stringify(json, null, 2) + '\n');
    attached++;
    console.log(`  ${task.id}: +${buffers.length} рис. (${refs.join(', ')})`);
  }
  console.log(`Глава ${n}: готово`);
  await sleep(800);
}

console.log(`Итого задач с иллюстрациями второго прохода: ${attached}`);
