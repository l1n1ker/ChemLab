// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

/**
 * FR-36/FR-35 (v0.55…v0.57): дозанос «рисуночных» задач OpenStax Chemistry 2e
 * (CC BY 4.0) — тех, что fetchMissions.mjs отбросил из-за медиа в условии.
 * Dev-time инструмент (TR-3): снимает страницы упражнений, вырезает задачи
 * с картинками, скачивает рисунки (склейка вертикально, сжатие ≤720 px,
 * JPEG q80) в content/missions/assets/ и создаёт файлы заданий с полем
 * `image` в карточке условия. Существующие файлы не перезаписываются
 * (там может быть вычитанный перевод). Новые задачи заносятся на языке
 * оригинала — перевод отдельным прогоном tools/translateMissions.mjs.
 *
 * Запуск: node tools/fetchMissionImages.mjs
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const OUT = join(ROOT, 'content', 'missions');
const ASSETS = join(OUT, 'assets');

const SOURCE_NAME = 'OpenStax Chemistry 2e';
const LICENSE = 'CC BY 4.0';
const AUTHORS = 'Flowers P., Theopold K., Langley R., Robinson W. R.';

/** Главы Chemistry 2e (как в tools/fetchMissions.mjs). */
const CHAPTER_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21];

const ENTITIES = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#x27;': "'",
  '&#39;': "'",
  '&rsquo;': '’',
  '&lsquo;': '‘',
  '&rdquo;': '”',
  '&ldquo;': '“',
  '&nbsp;': ' ',
  '&mdash;': '—',
  '&ndash;': '–',
  '&times;': '×',
  '&minus;': '−',
  '&deg;': '°',
  '&mu;': 'μ',
  '&pi;': 'π',
  '&Delta;': 'Δ',
  '&delta;': 'δ',
  '&alpha;': 'α',
  '&beta;': 'β',
  '&gamma;': 'γ',
  '&lambda;': 'λ',
  '&sigma;': 'σ',
  '&rarr;': '→',
  '&larr;': '←',
  '&harr;': '↔',
  '&hellip;': '…',
  '&prime;': '′',
};

function decodeEntities(text) {
  return text
    .replace(/&[a-zA-Z]+;/g, (m) => ENTITIES[m] ?? m)
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)));
}

function htmlToText(html) {
  return decodeEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<\/(p|div|li|h\d)>/gi, '\n')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, ''),
  )
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n');
}

/** Разбор страницы упражнений → задачи С картинками (обратный фильтр). */
function parseExercisesWithImages(html) {
  const tasks = [];
  const tokens = html.split(/(?=<h3)|(?=<div data-type="exercise")/);
  let section = '';
  for (const token of tokens) {
    if (token.startsWith('<h3')) {
      const m = token.match(/class="os-text"[^>]*>([^<]+)</);
      const num = token.match(/<span class="os-number"[^>]*>([\d.]+)</);
      section = num ? `${num[1]} ${m?.[1] ?? ''}`.trim() : (m?.[1] ?? section);
      continue;
    }
    const numM = token.match(/class="os-number"[^>]*>(\d+)</);
    const boxM = token.match(/<div class="os-problem-container">([\s\S]*?)<\/section>/);
    if (!numM || !boxM) continue;
    if (!/<img|<figure|data-type="media"/.test(boxM[1])) continue;
    const hashes = [
      ...new Set(
        [...boxM[1].matchAll(/\/apps\/archive\/[^/]+\/resources\/([0-9a-f]{40})/g)].map(
          (m) => m[1],
        ),
      ),
    ];
    if (hashes.length === 0) continue;
    const text = htmlToText(boxM[1]);
    if (text.length < 12) continue;
    tasks.push({ number: Number(numM[1]), section, text, hashes });
  }
  return tasks;
}

/** Версия архива ресурсов со страницы (для прямых ссылок на оригиналы). */
function archiveVersion(html) {
  const m = html.match(/\/apps\/archive\/(\d{8}\.\d+)\/resources\//);
  return m?.[1] ?? null;
}

/** Скачать и склеить рисунки задачи в один JPEG (≤720 px, белые промежутки). */
async function buildImage(version, hashes) {
  const parts = [];
  for (const hash of hashes) {
    const res = await fetch(`https://openstax.org/apps/archive/${version}/resources/${hash}`);
    if (!res.ok) throw new Error(`HTTP ${res.status} для ресурса ${hash}`);
    const buf = Buffer.from(await res.arrayBuffer());
    parts.push(
      await sharp(buf)
        .resize({ width: 720, withoutEnlargement: true })
        .flatten({ background: '#ffffff' })
        .toBuffer(),
    );
  }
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

function taskJson(chapterN, task, imagePath, lines) {
  const id = `os-ch${chapterN}-ex${task.number}`;
  const url = `https://openstax.org/books/chemistry-2e/pages/${chapterN}-exercises`;
  const exercise = `${chapterN}.${task.number}`;
  return {
    format: 'chemlab-workspace',
    version: 1,
    atoms: {},
    bonds: {},
    zones: [],
    notes: [
      {
        id: 'task-note',
        text: `ЗАДАНИЕ (пока на языке оригинала — перевод появится позже).\n\n${task.text}\n\nИсточник: ${SOURCE_NAME}, упр. ${exercise}, ${LICENSE}\n${url}`,
        image: imagePath,
        x: 60,
        y: 60,
        width: 360,
        height: Math.min(620, 380 + lines * 22),
      },
    ],
    settings: {},
    mission: {
      id,
      topic: '',
      prompt: task.text.split('\n')[0].slice(0, 140),
      license: LICENSE,
      translated: false,
      source: { name: SOURCE_NAME, url, exercise },
      attribution: `Оригинал упр. ${exercise} и рис. из ${SOURCE_NAME} (${AUTHORS}), ${LICENSE}`,
    },
  };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const indexPath = join(OUT, 'index.json');
const tree = JSON.parse(readFileSync(indexPath, 'utf-8'));
let added = 0;

for (const n of CHAPTER_NUMBERS) {
  const topic = tree.topics.find((t) => t.id === `ch${n}`);
  if (!topic) continue;
  const res = await fetch(`https://openstax.org/books/chemistry-2e/pages/${n}-exercises`);
  if (!res.ok) {
    console.error(`Глава ${n}: HTTP ${res.status} — пропущена`);
    continue;
  }
  const html = await res.text();
  const version = archiveVersion(html);
  if (!version) {
    console.error(`Глава ${n}: не найдена версия архива — пропущена`);
    continue;
  }
  const tasks = parseExercisesWithImages(html);
  const chDir = `ch${String(n).padStart(2, '0')}`;
  let chapterAdded = 0;

  for (const task of tasks) {
    const file = `${chDir}/ex-${task.number}.json`;
    if (existsSync(join(OUT, file))) continue; // уже занесена (с переводом) — не трогаем
    const imagePath = `${chDir}/ex-${task.number}.jpg`;
    try {
      const img = await buildImage(version, task.hashes);
      const absImg = join(ASSETS, imagePath);
      mkdirSync(dirname(absImg), { recursive: true });
      writeFileSync(absImg, img);
    } catch (err) {
      console.error(`  упр. ${n}.${task.number}: ${err.message} — пропущена`);
      continue;
    }
    const lines = task.text.split('\n').length;
    const json = taskJson(n, task, imagePath, lines);
    json.mission.topic = topic.title;
    writeFileSync(join(OUT, file), JSON.stringify(json, null, 2) + '\n');
    topic.tasks.push({
      id: json.mission.id,
      title: task.text.split('\n')[0].slice(0, 80),
      file,
      exercise: `${n}.${task.number}`,
    });
    chapterAdded += 1;
    await sleep(300); // вежливая частота запросов
  }

  if (chapterAdded > 0) {
    // Держим задачи темы в порядке номеров упражнений.
    topic.tasks.sort(
      (a, b) => Number(a.exercise?.split('.')[1] ?? 0) - Number(b.exercise?.split('.')[1] ?? 0),
    );
  }
  console.log(`Глава ${n}: +${chapterAdded} рисуночных задач`);
  added += chapterAdded;
  await sleep(800);
}

writeFileSync(indexPath, JSON.stringify(tree, null, 2) + '\n');
console.log(`Итого добавлено: ${added}`);
