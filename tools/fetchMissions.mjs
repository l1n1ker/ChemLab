// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

/**
 * FR-36 (v0.38): массовый занос задач из OpenStax Chemistry 2e (CC BY 4.0).
 * Dev-time инструмент (TR-3): снимает страницы упражнений, отбрасывает
 * задачи, построенные на рисунках (карточки — только текст), и генерирует
 * файлы заданий (задание = файл рабочего пространства, v0.35) + index.json.
 * Оригиналы заносятся как есть (EN), перевод — tools/translateMissions.mjs.
 *
 * Запуск: node tools/fetchMissions.mjs
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const OUT = join(ROOT, 'content', 'missions');

const SOURCE_NAME = 'OpenStax Chemistry 2e';
const LICENSE = 'CC BY 4.0';
const AUTHORS = 'Flowers P., Theopold K., Langley R., Robinson W. R.';

/** Главы Chemistry 2e → темы дерева + класс программы (раздел 14, v0.39). */
const CHAPTERS = [
  { n: 1, ru: 'Основные идеи химии', grade: 8 },
  { n: 2, ru: 'Атомы, молекулы и ионы', grade: 8 },
  { n: 3, ru: 'Состав веществ и растворы', grade: 8 },
  { n: 4, ru: 'Стехиометрия химических реакций', grade: 8 },
  { n: 5, ru: 'Термохимия', grade: 11 },
  { n: 6, ru: 'Электронное строение и периодичность', grade: 11 },
  { n: 7, ru: 'Химическая связь и геометрия молекул', grade: 8 },
  { n: 8, ru: 'Теории ковалентной связи (углублённо)', grade: 10 },
  { n: 9, ru: 'Газы', grade: 9 },
  { n: 10, ru: 'Жидкости и твёрдые тела', grade: 9 },
  { n: 11, ru: 'Растворы и коллоиды', grade: 9 },
  { n: 12, ru: 'Кинетика', grade: 11 },
  { n: 13, ru: 'Химическое равновесие', grade: 11 },
  { n: 14, ru: 'Кислотно-основные равновесия', grade: 11 },
  { n: 15, ru: 'Другие виды равновесий', grade: 11 },
  { n: 16, ru: 'Термодинамика', grade: 11 },
  { n: 17, ru: 'Электрохимия', grade: 11 },
  { n: 18, ru: 'Металлы, металлоиды, неметаллы', grade: 9 },
  { n: 19, ru: 'Переходные металлы и комплексные соединения', grade: 11 },
  { n: 20, ru: 'Органическая химия', grade: 10 },
  { n: 21, ru: 'Ядерная химия', grade: 11 },
];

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

/** HTML фрагмента задачи → чистый текст (абзацы через \n). */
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

/** Разбор страницы упражнений главы → задачи (без «рисуночных»). */
function parseExercises(html) {
  const tasks = [];
  // Порядок следования: секции (h3) и задачи (data-type="exercise").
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
    // Задачи с рисунками/медиа карточки не поддерживают — пропускаем.
    if (/<img|<figure|data-type="media"/.test(boxM[1])) continue;
    const text = htmlToText(boxM[1]);
    if (text.length < 12) continue;
    tasks.push({ number: Number(numM[1]), section, text });
  }
  return tasks;
}

function taskJson(chapter, task) {
  const id = `os-ch${chapter.n}-ex${task.number}`;
  const url = `https://openstax.org/books/chemistry-2e/pages/${chapter.n}-exercises`;
  const exercise = `${chapter.n}.${task.number}`;
  const lines = task.text.split('\n').length;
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
        x: 60,
        y: 60,
        width: 320,
        height: Math.min(430, 140 + lines * 22),
      },
    ],
    settings: {},
    mission: {
      id,
      topic: chapter.ru,
      prompt: task.text.split('\n')[0].slice(0, 140),
      license: LICENSE,
      translated: false,
      source: { name: SOURCE_NAME, url, exercise },
      attribution: `Оригинал упр. ${exercise} из ${SOURCE_NAME} (${AUTHORS}), ${LICENSE}`,
    },
  };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const tree = { topics: [] };
for (const chapter of CHAPTERS) {
  const url = `https://openstax.org/books/chemistry-2e/pages/${chapter.n}-exercises`;
  const res = await fetch(url);
  if (!res.ok) {
    console.error(`Глава ${chapter.n}: HTTP ${res.status} — пропущена`);
    continue;
  }
  const html = await res.text();
  const tasks = parseExercises(html);
  const dir = join(OUT, `ch${String(chapter.n).padStart(2, '0')}`);
  mkdirSync(dir, { recursive: true });

  const topic = { id: `ch${chapter.n}`, title: chapter.ru, grade: chapter.grade, tasks: [] };
  for (const task of tasks) {
    const file = `ch${String(chapter.n).padStart(2, '0')}/ex-${task.number}.json`;
    writeFileSync(join(OUT, file), JSON.stringify(taskJson(chapter, task), null, 2) + '\n');
    topic.tasks.push({
      id: `os-ch${chapter.n}-ex${task.number}`,
      title: task.text.split('\n')[0].slice(0, 80),
      file,
    });
  }
  tree.topics.push(topic);
  console.log(`Глава ${chapter.n} (${chapter.ru}): ${tasks.length} задач`);
  await sleep(800); // вежливая частота запросов
}

writeFileSync(join(OUT, 'index.json'), JSON.stringify(tree, null, 2) + '\n');
console.log(
  `Итого тем: ${tree.topics.length}, задач: ${tree.topics.reduce((s, t) => s + t.tasks.length, 0)}`,
);
