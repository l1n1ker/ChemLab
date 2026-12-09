// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

/**
 * FR-25 (v0.30): живой шаблон ввода формулы. Как бы ни была набрана формула,
 * поле приводит её к химической записи: символ элемента — заглавная (+ строчная),
 * цифры — нижними индексами. Ввод названия (кириллица) не изменяется.
 * Неоднозначность токенизации (CO₂ vs Co₂) разрешается в пользу разбора,
 * где больше токенов встречаются в кураторском каталоге (P1: не угадываем).
 */

import { PERIODIC_TABLE } from './data/periodicTable';
import { SUBSTANCES } from './data/substances';
import { SUBSTANCE_CANDIDATES } from './data/substancesCandidates.generated';

const SYMBOLS = new Set(PERIODIC_TABLE.map((e) => e.symbol));

/**
 * Элементы кураторского каталога (база п. 7.2) — приоритет при неоднозначности.
 * Кандидаты TR-8 в приоритет не входят: они вторичны (v0.66), иначе редкий
 * элемент-кандидат (например U) менял бы устоявшийся разбор ('cuo' → CUO
 * вместо CuO — CO₂ vs Co₂ правило P1).
 */
const CANDIDATE_IDS = new Set(SUBSTANCE_CANDIDATES.map((s) => s.id));
const CATALOG_ELEMENTS = new Set(
  SUBSTANCES.filter((s) => !CANDIDATE_IDS.has(s.id)).flatMap((s) =>
    s.structure.atoms.map((a) => a.element),
  ),
);

const SUBSCRIPT = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉'];

/** Токенизация буквенного фрагмента на символы элементов (динамическое программирование). */
function tokenize(letters: string): string[] {
  const n = letters.length;
  // best[i] = { score, tokens } для суффикса с позиции i.
  const best: ({ score: number; tokens: string[] } | null)[] = new Array(n + 1).fill(null);
  best[n] = { score: 0, tokens: [] };

  for (let i = n - 1; i >= 0; i--) {
    const candidates: string[] = [];
    const single = letters[i].toUpperCase();
    if (SYMBOLS.has(single)) candidates.push(single);
    if (i + 1 < n) {
      const pair = letters[i].toUpperCase() + letters[i + 1].toLowerCase();
      if (SYMBOLS.has(pair)) candidates.push(pair);
    }
    for (const token of candidates) {
      const rest = best[i + token.length];
      if (!rest) continue;
      const score = rest.score + (CATALOG_ELEMENTS.has(token) ? 1 : 0);
      const current = best[i];
      // Приоритет: больше каталожных токенов; при равенстве — меньше токенов.
      if (
        !current ||
        score > current.score ||
        (score === current.score && rest.tokens.length + 1 < current.tokens.length)
      ) {
        best[i] = { score, tokens: [token, ...rest.tokens] };
      }
    }
    if (!best[i]) {
      // Неразборчивый символ — оставляем заглавным как есть.
      const rest = best[i + 1];
      best[i] = rest
        ? { score: rest.score, tokens: [letters[i].toUpperCase(), ...rest.tokens] }
        : { score: 0, tokens: [letters[i].toUpperCase()] };
    }
  }
  return best[0]!.tokens;
}

/** Живое форматирование ввода: химическая запись формулы; кириллица — без изменений. */
export function formatFormulaInput(raw: string): string {
  if (/[А-Яа-яЁё]/.test(raw)) return raw;

  let out = '';
  let letters = '';
  const flush = () => {
    if (letters !== '') {
      out += tokenize(letters).join('');
      letters = '';
    }
  };

  for (const ch of raw) {
    if (/[A-Za-z]/.test(ch)) {
      letters += ch;
    } else if (/[0-9]/.test(ch)) {
      flush();
      out += SUBSCRIPT[Number(ch)];
    } else if (/[₀-₉]/.test(ch)) {
      flush();
      out += ch;
    } else {
      flush();
      out += ch;
    }
  }
  flush();
  return out;
}
