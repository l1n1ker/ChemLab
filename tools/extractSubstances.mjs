// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

/**
 * TR-8 (v0.65), этап 1: извлечение упоминаний веществ из задач локальной LLM
 * (dev-time; в продукт не попадает). Читает все карточки content/missions/,
 * просит LLM (OpenAI-совместимый сервер, llama.cpp `llama-server`) выписать
 * упомянутые вещества и ионы в машинном формате, складывает результат
 * в снимок content/sources/mission-substances.json.
 *
 * Снимок — content-as-code: дифф ревьюится, LLM-вывод не является
 * справочными данными (P1) и в каталог напрямую не попадает.
 *
 * Перезапуск безопасен: уже обработанные задания пропускаются.
 *
 * Конфиг: env LLM_URL (по умолчанию http://127.0.0.1:9931),
 *         env LLM_MODEL (по умолчанию — первая модель из /v1/models).
 *
 * Запуск:
 *   node tools/extractSubstances.mjs --all            # все необработанные
 *   node tools/extractSubstances.mjs ch01 ch02        # только главы
 *   node tools/extractSubstances.mjs --all --batch 8 --limit 10
 *   node tools/extractSubstances.mjs --retry-failed   # повтор ошибок
 */

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const MISSIONS = join(ROOT, 'content', 'missions');
const SNAPSHOT = join(ROOT, 'content', 'sources', 'mission-substances.json');

const LLM_URL = (process.env.LLM_URL ?? 'http://127.0.0.1:9931').replace(/\/$/, '');
const REQUEST_TIMEOUT_MS = 15 * 60 * 1000;
// Ollama (порт 11434 или LLM_API=ollama) — нативный /api/chat: единственный
// способ отключить thinking у qwen3.x (OpenAI-эндпойнт `think` игнорирует).
const LLM_API = process.env.LLM_API ?? (LLM_URL.includes(':11434') ? 'ollama' : 'openai');

const SYSTEM = [
  'Ты извлекаешь упоминания химических веществ из школьных задач по химии.',
  'Ответ — СТРОГО один JSON-объект без markdown, без пояснений, без комментариев.',
  'Формат: {"<id задания>": [{"name_ru": "...", "name_en": "...", "formula": "...", "kind": "substance"}]}',
  'Правила:',
  '- Включай только КОНКРЕТНЫЕ вещества и ионы, упомянутые в тексте по названию или формуле.',
  '- Не включай общие слова: «вещество», «металл», «кислота», «раствор», «газ» без конкретного referenta.',
  '- name_ru — русское название в именительном падеже (вода, серная кислота, хлорид натрия).',
  '- name_en — английское название (water, sulfuric acid, sodium chloride).',
  '- formula — формула ASCII с обычными цифрами: H2SO4, Ca(OH)2, CH3COOH. Если уверенной формулы нет — null.',
  '- kind: "substance" для веществ, "ion" для ионов; для ионов заряд в формуле: SO4^2-, NH4^+.',
  '- Дубликаты внутри одного задания объединяй.',
  '- Если в задании нет конкретных веществ — пустой массив [].',
].join('\n');

// --- Аргументы ----------------------------------------------------------------

const args = process.argv.slice(2);
const chapters = args.filter((a) => /^ch\d+$/.test(a));
const runAll = args.includes('--all');
const retryFailed = args.includes('--retry-failed');
const batchSize = Number(args[args.indexOf('--batch') + 1] || 6);
const limit = args.includes('--limit') ? Number(args[args.indexOf('--limit') + 1]) : Infinity;

if (!runAll && chapters.length === 0 && !retryFailed) {
  console.error('Укажи --all или главы: node tools/extractSubstances.mjs ch01');
  process.exit(1);
}

// --- Снимок -------------------------------------------------------------------

function loadSnapshot() {
  if (!existsSync(SNAPSHOT)) {
    return { kind: 'mission-substances', model: '', updated: '', exercises: {} };
  }
  return JSON.parse(readFileSync(SNAPSHOT, 'utf-8'));
}

function saveSnapshot(snapshot) {
  snapshot.updated = new Date().toISOString();
  writeFileSync(SNAPSHOT, `${JSON.stringify(snapshot, null, 1)}\n`, 'utf-8');
}

// --- Задания ------------------------------------------------------------------

function loadTasks() {
  const tree = JSON.parse(readFileSync(join(MISSIONS, 'index.json'), 'utf-8'));
  const tasks = [];
  for (const topic of tree.topics) {
    for (const task of topic.tasks) {
      tasks.push({ id: task.id, file: task.file, exercise: task.exercise });
    }
  }
  return tasks;
}

/** Текст условия: между строкой-заголовком и строкой источника. */
function extractBody(noteText) {
  let text = noteText;
  const lines = text.split('\n');
  if (lines[0].startsWith('ЗАДАНИЕ')) {
    text = lines.slice(1).join('\n').trim();
  }
  const cut = text.indexOf('\nИсточник:');
  if (cut >= 0) text = text.slice(0, cut).trim();
  return text;
}

// --- LLM ----------------------------------------------------------------------

let modelId = process.env.LLM_MODEL ?? '';

async function resolveModel() {
  if (modelId) return;
  if (LLM_API === 'ollama') {
    const res = await fetch(`${LLM_URL}/api/tags`);
    if (!res.ok) throw new Error(`Ollama /api/tags HTTP ${res.status}`);
    const data = await res.json();
    modelId = data.models?.[0]?.name;
  } else {
    const res = await fetch(`${LLM_URL}/v1/models`);
    if (!res.ok) throw new Error(`LLM /v1/models HTTP ${res.status}`);
    const data = await res.json();
    modelId = data.data?.[0]?.id;
  }
  if (!modelId) throw new Error('LLM не вернул ни одной модели');
}

async function chat(messages) {
  if (LLM_API === 'ollama') {
    // Нативный /api/chat: единственный способ отключить thinking у qwen3.x
    // (OpenAI-эндпойнт Ollama поле think игнорирует, а thinking при
    // temperature 0 может зациклить рассуждение на десятки минут).
    const res = await fetch(`${LLM_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: modelId,
        messages,
        stream: false,
        think: false,
        // num_ctx: батч из 6 задач с системным промптом может не влезть
        // в дефолтные 4096 — Ollama молча обрезает вход.
        options: { temperature: 0, num_ctx: 8192 },
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`Ollama HTTP ${res.status}`);
    const data = await res.json();
    return data.message.content;
  }
  const res = await fetch(`${LLM_URL}/v1/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: modelId,
      messages,
      temperature: 0,
      stream: false,
    }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`LLM HTTP ${res.status}`);
  const data = await res.json();
  return data.choices[0].message.content;
}

/** Разбор ответа: вырезает JSON даже из ```json-ограждений. */
function parseJsonObject(raw) {
  let text = raw.trim();
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fence) text = fence[1].trim();
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('в ответе нет JSON-объекта');
  return JSON.parse(text.slice(start, end + 1));
}

const VALID_KINDS = new Set(['substance', 'ion']);

function sanitizeMentions(value) {
  if (!Array.isArray(value)) return [];
  const out = [];
  for (const item of value) {
    if (!item || typeof item !== 'object') continue;
    const mention = {
      name_ru: typeof item.name_ru === 'string' ? item.name_ru.trim() : '',
      name_en: typeof item.name_en === 'string' ? item.name_en.trim() : '',
      formula:
        typeof item.formula === 'string' && item.formula.trim() !== '' ? item.formula.trim() : null,
      kind: VALID_KINDS.has(item.kind) ? item.kind : 'substance',
    };
    if (mention.name_ru === '' && mention.name_en === '' && mention.formula === null) continue;
    out.push(mention);
  }
  return out;
}

async function extractBatch(batch) {
  const userText = batch.map((t) => `### ${t.id}\n${t.body}`).join('\n\n');
  const messages = [
    { role: 'system', content: SYSTEM },
    { role: 'user', content: userText },
  ];
  let parsed;
  try {
    parsed = parseJsonObject(await chat(messages));
  } catch (err) {
    // Одна повторная попытка с напоминанием о формате.
    const raw2 = await chat([
      ...messages,
      { role: 'assistant', content: '(невалидный ответ)' },
      {
        role: 'user',
        content: 'Повтори ответ: СТРОГО один JSON-объект, без markdown и пояснений.',
      },
    ]);
    try {
      parsed = parseJsonObject(raw2);
    } catch {
      throw new Error(`JSON не распарсился: ${err.message}`);
    }
  }
  const result = {};
  for (const t of batch) {
    result[t.id] = sanitizeMentions(parsed[t.id]);
  }
  return result;
}

// --- Основной цикл ------------------------------------------------------------

async function main() {
  await resolveModel();
  console.log(`LLM: ${LLM_URL}, модель: ${modelId}`);

  const snapshot = loadSnapshot();
  snapshot.models = [
    ...new Set([...(snapshot.models ?? (snapshot.model ? [snapshot.model] : [])), modelId]),
  ];
  delete snapshot.model;

  let tasks = loadTasks();
  if (chapters.length > 0) {
    const set = new Set(chapters);
    tasks = tasks.filter((t) => set.has(t.file.split('/')[0]));
  }

  const pending = tasks.filter((t) => {
    const entry = snapshot.exercises[t.id];
    if (!entry) return true;
    if (entry.error && retryFailed) return true;
    return false;
  });
  console.log(`Всего заданий: ${tasks.length}, к обработке: ${pending.length}`);

  let processed = 0;
  let failed = 0;
  outer: for (let i = 0; i < pending.length; i += batchSize) {
    const batch = [];
    for (const t of pending.slice(i, i + batchSize)) {
      const file = JSON.parse(readFileSync(join(MISSIONS, t.file), 'utf-8'));
      const note = file.notes?.[0];
      if (!note) continue;
      batch.push({ id: t.id, exercise: t.exercise, body: extractBody(note.text) });
    }
    if (batch.length === 0) continue;

    try {
      const mentions = await extractBatch(batch);
      for (const t of batch) {
        snapshot.exercises[t.id] = { exercise: t.exercise, mentions: mentions[t.id] };
      }
      processed += batch.length;
    } catch (err) {
      // Батч целиком не удался — по одному заданию, чтобы не терять остальные.
      for (const t of batch) {
        try {
          const mentions = await extractBatch([t]);
          snapshot.exercises[t.id] = { exercise: t.exercise, mentions: mentions[t.id] };
          processed += 1;
        } catch (err2) {
          snapshot.exercises[t.id] = { exercise: t.exercise, error: String(err2.message ?? err2) };
          failed += 1;
        }
      }
    }

    if ((i / batchSize) % 5 === 0 || i + batchSize >= pending.length) {
      saveSnapshot(snapshot);
      console.log(
        `…${Math.min(i + batchSize, pending.length)}/${pending.length} (ошибок: ${failed})`,
      );
    }
    if (processed + failed >= limit) {
      console.log(`Достигнут --limit ${limit}`);
      break outer;
    }
  }

  saveSnapshot(snapshot);
  console.log(`Готово: обработано ${processed}, ошибок ${failed}. Снимок: ${SNAPSHOT}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
