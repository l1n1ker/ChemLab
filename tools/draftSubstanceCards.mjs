// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

/**
 * TR-8 (v0.65), этап 3: черновые карточки веществ-кандидатов.
 * Берёт отсутствующие в каталоге вещества из отчёта
 * content/sources/mission-substances-match.json (matchMissionSubstances.mjs)
 * и просит локальную LLM построить черновик карточки Substance:
 * формула, состав атомов и связей, класс. Результат — ТОЛЬКО в
 * content/sources/substance-candidates.json, каждая запись с
 * "unverified": true (P1: LLM ≠ справочник; в каталог src/domain/data/
 * запись попадает только после сверки с PubChem-снапшотом, TR-7).
 *
 * Жёсткие проверки до записи кандидата:
 * - состав атомов обязан совпадать с формулой;
 * - элементы — только из PERIODIC_TABLE;
 * - циклические структуры отклоняются (SPEC.md TBD: циклы не поддержаны);
 * - валентности не превышают максимум из справочника (мягкая проверка —
 *   предупреждение, не отказ: LLM может предложить реальную, но нешкольную
 *   структуру).
 *
 * Запуск:
 *   node tools/draftSubstanceCards.mjs            # все без кандидата
 *   node tools/draftSubstanceCards.mjs --limit 5  # пилот
 */

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const MATCH = join(ROOT, 'content', 'sources', 'mission-substances-match.json');
const CANDIDATES = join(ROOT, 'content', 'sources', 'substance-candidates.json');
const PERIODIC = join(ROOT, 'src', 'domain', 'data', 'periodicTable.ts');
const ELEMENTS_SRC = join(ROOT, 'src', 'domain', 'data', 'elementsFacts.generated.ts');

const LLM_URL = (process.env.LLM_URL ?? 'http://127.0.0.1:9931').replace(/\/$/, '');
const REQUEST_TIMEOUT_MS = 15 * 60 * 1000;
// Ollama (порт 11434 или LLM_API=ollama) — нативный /api/chat: единственный
// способ отключить thinking у qwen3.x.
const LLM_API = process.env.LLM_API ?? (LLM_URL.includes(':11434') ? 'ollama' : 'openai');

const SYSTEM = [
  'Ты строишь структурную формулу химического вещества для школьной лаборатории.',
  'Ответ — СТРОГО один JSON-объект без markdown и пояснений.',
  'Формат:',
  '{',
  '  "formula": "H2SO4",',
  '  "displayFormula": "H2SO4",',
  '  "name_ru": "серная кислота",',
  '  "class": "acid",',
  '  "stateAtSTP": "liquid",',
  '  "atoms": [{"element": "S"}, {"element": "O"}, ...],',
  '  "bonds": [{"atoms": [0, 1], "order": 2}, ...]',
  '}',
  'Правила:',
  '- atoms/bonds описывают СТРУКТУРУ (граф связей), атомы нумеруются с 0 в порядке списка atoms.',
  '- order: 1, 2 или 3 (кратность связи). Ионные связи — {"atoms": [..], "order": 1, "kind": "ionic"}.',
  '- Количество атомов каждого элемента обязано совпадать с формулой.',
  '- Соблюдай валентности (H=1, O=2, C=4, галогены=1).',
  '- class: одно из simple | oxide | acid | base | salt — только для неорганики школьного курса; для органики и прочего — null.',
  '- stateAtSTP: solid | liquid | gas при н.у.; если не уверен — null.',
  '- displayFormula — каноническая школьная запись (H2SO4, Ca(OH)2, CH3COOH).',
  '- Если структура циклическая (бензол, циклоалканы) или ты не уверен в структуре — ответь {"unsupported": "причина"}.',
].join('\n');

// --- Аргументы ----------------------------------------------------------------

const args = process.argv.slice(2);
const limit = args.includes('--limit') ? Number(args[args.indexOf('--limit') + 1]) : Infinity;

// --- Справочники ---------------------------------------------------------------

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

// --- Проверка формул -----------------------------------------------------------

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

/** Цикл в графе связей — только по ковалентным (SPEC TBD); ионные связи металл-анион структурного кольца не образуют (конвенция каталога, см. CaCO3). */
function hasCycle(atomCount, bonds) {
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
    body: JSON.stringify({ model: modelId, messages, temperature: 0, stream: false }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`LLM HTTP ${res.status}`);
  const data = await res.json();
  return data.choices[0].message.content;
}

function parseJsonObject(raw) {
  let text = raw.trim();
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fence) text = fence[1].trim();
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('в ответе нет JSON-объекта');
  return JSON.parse(text.slice(start, end + 1));
}

const VALID_CLASSES = new Set(['simple', 'oxide', 'acid', 'base', 'salt']);
const VALID_STATES = new Set(['solid', 'liquid', 'gas']);

async function draftCard(mention) {
  const user = [
    `Вещество: ${mention.name_ru} (${mention.name_en})`,
    mention.formula ? `Формула: ${mention.formula}` : 'Формула неизвестна — определи по названию.',
  ].join('\n');
  const messages = [
    { role: 'system', content: SYSTEM },
    { role: 'user', content: user },
  ];
  let parsed;
  try {
    parsed = parseJsonObject(await chat(messages));
  } catch {
    const raw2 = await chat([
      ...messages,
      {
        role: 'user',
        content: 'Повтори ответ: СТРОГО один JSON-объект, без markdown и пояснений.',
      },
    ]);
    parsed = parseJsonObject(raw2);
  }
  return parsed;
}

/** Проверки черновика. Возвращает { ok, warnings, reason } */
function validateDraft(draft, symbols, maxValences) {
  if (draft.unsupported) return { ok: false, reason: `unsupported: ${draft.unsupported}` };
  const warnings = [];
  if (
    typeof draft.formula !== 'string' ||
    !Array.isArray(draft.atoms) ||
    !Array.isArray(draft.bonds)
  ) {
    return { ok: false, reason: 'неполный черновик (formula/atoms/bonds)' };
  }
  const formulaCounts = parseFormulaLoose(draft.formula);
  if (!formulaCounts) return { ok: false, reason: `формула не парсится: ${draft.formula}` };
  const atomCounts = new Map();
  for (const a of draft.atoms) {
    if (!symbols.has(a.element)) return { ok: false, reason: `неизвестный элемент: ${a.element}` };
    atomCounts.set(a.element, (atomCounts.get(a.element) ?? 0) + 1);
  }
  if (!sameCounts(formulaCounts, atomCounts)) {
    return { ok: false, reason: 'состав атомов не совпадает с формулой' };
  }
  for (const b of draft.bonds) {
    const [x, y] = b.atoms ?? [];
    if (
      !Number.isInteger(x) ||
      !Number.isInteger(y) ||
      x === y ||
      x < 0 ||
      y < 0 ||
      x >= draft.atoms.length ||
      y >= draft.atoms.length
    ) {
      return { ok: false, reason: `битая связь: ${JSON.stringify(b)}` };
    }
    if (![1, 2, 3].includes(b.order))
      return { ok: false, reason: `кратность не 1–3: ${JSON.stringify(b)}` };
  }
  // Связность графа
  if (draft.atoms.length > 1) {
    const adj = Array.from({ length: draft.atoms.length }, () => []);
    for (const b of draft.bonds) {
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
    if (seen.size !== draft.atoms.length) return { ok: false, reason: 'структура несвязна' };
  }
  if (hasCycle(draft.atoms.length, draft.bonds)) {
    return { ok: false, reason: 'циклическая структура (не поддерживается, SPEC TBD)' };
  }
  // Мягкая проверка валентностей
  const bondSums = new Array(draft.atoms.length).fill(0);
  for (const b of draft.bonds) {
    bondSums[b.atoms[0]] += b.order;
    bondSums[b.atoms[1]] += b.order;
  }
  draft.atoms.forEach((a, i) => {
    const max = maxValences.get(a.element);
    if (max !== undefined && bondSums[i] > max) {
      warnings.push(`${a.element}[${i}]: сумма связей ${bondSums[i]} > валентность ${max}`);
    }
  });
  return { ok: true, warnings };
}

// --- Снимок кандидатов ----------------------------------------------------------

function loadCandidates() {
  if (!existsSync(CANDIDATES)) {
    return { kind: 'substance-candidates', model: '', updated: '', candidates: {}, rejected: {} };
  }
  return JSON.parse(readFileSync(CANDIDATES, 'utf-8'));
}

function saveCandidates(data) {
  data.updated = new Date().toISOString();
  writeFileSync(CANDIDATES, `${JSON.stringify(data, null, 1)}\n`, 'utf-8');
}

function candidateKey(mention) {
  return mention.formula ?? `name:${(mention.name_en || mention.name_ru).toLowerCase()}`;
}

// --- Основной цикл ---------------------------------------------------------------

async function main() {
  await resolveModel();
  console.log(`LLM: ${LLM_URL}, модель: ${modelId}`);

  const symbols = loadElementSymbols();
  const maxValences = loadMaxValences();
  const match = JSON.parse(readFileSync(MATCH, 'utf-8'));
  const store = loadCandidates();
  store.model = modelId;

  const queue = match.missing.filter((m) => {
    if (m.kind === 'ion') return false;
    const key = candidateKey(m);
    return !store.candidates[key] && !store.rejected[key];
  });
  console.log(`Отсутствует в каталоге: ${match.missing.length}, к обработке: ${queue.length}`);

  let done = 0;
  let rejected = 0;
  for (const mention of queue) {
    if (done + rejected >= limit) {
      console.log(`Достигнут --limit ${limit}`);
      break;
    }
    const key = candidateKey(mention);
    try {
      const draft = await draftCard(mention);
      const check = validateDraft(draft, symbols, maxValences);
      if (!check.ok) {
        store.rejected[key] = {
          name_ru: mention.name_ru,
          name_en: mention.name_en,
          formula: mention.formula,
          reason: check.reason,
          exercises: mention.exercises,
        };
        rejected++;
        console.log(`✗ ${mention.formula ?? mention.name_ru}: ${check.reason}`);
      } else {
        store.candidates[key] = {
          formula: draft.formula,
          displayFormula:
            typeof draft.displayFormula === 'string' ? draft.displayFormula : draft.formula,
          name:
            typeof draft.name_ru === 'string' && draft.name_ru.trim() !== ''
              ? draft.name_ru.trim()
              : mention.name_ru,
          name_en: mention.name_en,
          ...(VALID_CLASSES.has(draft.class) ? { class: draft.class } : {}),
          ...(VALID_STATES.has(draft.stateAtSTP) ? { stateAtSTP: draft.stateAtSTP } : {}),
          structure: {
            atoms: draft.atoms.map((a) => ({ element: a.element })),
            bonds: draft.bonds.map((b) => ({
              atoms: [b.atoms[0], b.atoms[1]],
              order: b.order,
              kind: b.kind === 'ionic' ? 'ionic' : 'covalent',
            })),
          },
          unverified: true,
          source: 'llm-draft',
          ...(check.warnings.length > 0 ? { warnings: check.warnings } : {}),
          exercises: mention.exercises,
        };
        done++;
        console.log(
          `✓ ${draft.formula} — ${store.candidates[key].name}${check.warnings.length ? ` (⚠ ${check.warnings.join('; ')})` : ''}`,
        );
      }
    } catch (err) {
      store.rejected[key] = {
        name_ru: mention.name_ru,
        name_en: mention.name_en,
        formula: mention.formula,
        reason: `llm-error: ${String(err.message ?? err)}`,
        exercises: mention.exercises,
      };
      rejected++;
      console.log(`✗ ${mention.formula ?? mention.name_ru}: ${err.message}`);
    }
    if ((done + rejected) % 10 === 0) saveCandidates(store);
  }

  saveCandidates(store);
  console.log(`Готово: кандидатов ${done}, отклонено ${rejected}. Файл: ${CANDIDATES}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
