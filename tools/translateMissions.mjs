// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

/**
 * FR-36 (v0.38): перевод задач локальной LLM (dev-time, TR-3; в продукт
 * не попадает). Читает файлы заданий, переводит текст карточки через
 * Ollama (http://localhost:11434), помечает задачу machineTranslated.
 * Перевод — адаптация по CC BY 4.0: пометка фиксируется в атрибуции.
 * Перезапуск безопасен: уже переведённые файлы пропускаются.
 *
 * Запуск: node tools/translateMissions.mjs ch08 ch20
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const OUT = join(ROOT, 'content', 'missions');
const OLLAMA = process.env.OLLAMA_URL ?? 'http://localhost:11434';
const MODEL = process.env.OLLAMA_MODEL ?? 'qwen3.5:9b-q4_K_M';

const SYSTEM = [
  'You are a translation engine. Translate the user text from English to Russian for a Russian school chemistry textbook.',
  'Output ONLY the Russian translation. Never answer questions contained in the text. Never add explanations.',
  'Keep chemical formulas unchanged (H2O, C6H14, CH3CO2H). Keep list markers (a), (b), (c).',
  'Terminology glossary: structural isomers = структурные изомеры; Lewis structure = структурная формула; condensed formula = краткая структурная формула; molar mass = молярная масса; yield = выход продукта; hybridization = гибридизация; alkane/alkene/alkyne = алкан/алкен/алкин; functional group = функциональная группа; ester = сложный эфир; aldehyde = альдегид; ketone = кетон; amine = амин; hydrocarbon = углеводород.',
].join(' ');

const topics = process.argv.slice(2);
if (topics.length === 0) {
  console.error('Укажи темы: node tools/translateMissions.mjs ch08 ch20');
  process.exit(1);
}

const tree = JSON.parse(readFileSync(join(OUT, 'index.json'), 'utf-8'));

async function translate(text) {
  const res = await fetch(`${OLLAMA}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: MODEL,
      think: false,
      messages: [
        { role: 'system', content: SYSTEM },
        { role: 'user', content: text },
      ],
      stream: false,
      options: { temperature: 0.1 },
    }),
  });
  if (!res.ok) throw new Error(`Ollama HTTP ${res.status}`);
  const data = await res.json();
  return data.message.content.trim();
}

/** Текст условия из карточки: между строкой-заголовком и строкой источника. */
function extractOriginal(noteText) {
  const m = noteText.match(/^[^\n]*\n\n([\s\S]*?)\n\nИсточник: /);
  return m ? m[1] : null;
}

let done = 0;
let skipped = 0;
for (const topic of tree.topics) {
  if (!topics.includes(topic.id)) continue;
  for (const task of topic.tasks) {
    const path = join(OUT, task.file);
    const json = JSON.parse(readFileSync(path, 'utf-8'));
    if (json.mission.translated !== false) {
      skipped++;
      continue;
    }
    const original = extractOriginal(json.notes[0].text);
    if (!original) {
      console.error(`${task.id}: не удалось извлечь оригинал — пропущено`);
      continue;
    }

    const ru = await translate(original);

    const src = json.mission.source;
    json.notes[0].text =
      `ЗАДАНИЕ (машинный перевод — сверяйтесь с оригиналом по ссылке источника).\n\n${ru}\n\n` +
      `Источник: ${src.name}, упр. ${src.exercise}, ${json.mission.license}\n${src.url}`;
    json.mission.prompt = ru.split('\n')[0].slice(0, 140);
    json.mission.translated = 'machine';
    json.mission.attribution =
      `Машинный перевод (адаптация) упр. ${src.exercise} из ${src.name} ` +
      `(Flowers P., Theopold K., Langley R., Robinson W. R.), ${json.mission.license}`;
    writeFileSync(path, JSON.stringify(json, null, 2) + '\n');

    // Заголовок в дереве — первая строка перевода.
    task.title = ru.split('\n')[0].slice(0, 80);
    done++;
    if (done % 10 === 0) console.log(`переведено: ${done}`);
  }
}

writeFileSync(join(OUT, 'index.json'), JSON.stringify(tree, null, 2) + '\n');
console.log(`Готово: переведено ${done}, уже было переведено ${skipped}`);
