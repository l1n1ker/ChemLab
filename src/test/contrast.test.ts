// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * NFR-6 / review P1: контраст ключевых текстовых пар по WCAG 2.1
 * (4,5:1 — обычный текст, 3:1 — крупный текст ≥18pt/14pt bold).
 * Палитра берётся из theme.css установленной Tailwind v4 (oklch),
 * конверсия oklch → sRGB — по спецификации Björn Ottosson.
 */

function loadPalette(): Record<string, [number, number, number]> {
  const css = readFileSync('node_modules/tailwindcss/theme.css', 'utf8');
  const palette: Record<string, [number, number, number]> = {};
  for (const m of css.matchAll(
    /--color-([a-z]+-\d+):\s*oklch\(([\d.]+)%\s+([\d.]+)\s+([\d.]+)\)/g,
  )) {
    const [, name, l, c, h] = m;
    palette[name] = oklchToSrgb(Number(l) / 100, Number(c), Number(h));
  }
  return palette;
}

function oklchToSrgb(L: number, C: number, hDeg: number): [number, number, number] {
  const h = (hDeg * Math.PI) / 180;
  const a = C * Math.cos(h);
  const b = C * Math.sin(h);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const l3 = l_ ** 3;
  const m3 = m_ ** 3;
  const s3 = s_ ** 3;
  const toSrgb = (v: number) => {
    const clamped = Math.min(1, Math.max(0, v));
    return clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * clamped ** (1 / 2.4) - 0.055;
  };
  return [
    toSrgb(4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3),
    toSrgb(-1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3),
    toSrgb(-0.0041960863 * l3 - 0.7034186147 * m3 + 1.707614701 * s3),
  ];
}

function luminance([r, g, b]: [number, number, number]): number {
  const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrastRatio(fg: [number, number, number], bg: [number, number, number]): number {
  const [l1, l2] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

/** Ключевые пары «текст на фоне» в обеих темах; min — требуемый коэффициент. */
const PAIRS: Array<{ fg: string; bg: string; min: number; note: string }> = [
  // Светлая тема: страница slate-100, панели white.
  { fg: 'slate-900', bg: 'slate-100', min: 4.5, note: 'основной текст на странице' },
  { fg: 'slate-800', bg: 'slate-100', min: 4.5, note: 'текст на странице' },
  { fg: 'slate-700', bg: 'slate-100', min: 4.5, note: 'текст на странице' },
  { fg: 'slate-600', bg: 'slate-100', min: 4.5, note: 'вторичный текст на странице' },
  { fg: 'slate-600', bg: 'slate-100', min: 4.5, note: 'подписи на странице' },
  { fg: 'slate-700', bg: 'slate-50', min: 4.5, note: 'текст в панели' },
  { fg: 'slate-600', bg: 'slate-50', min: 4.5, note: 'заголовки панелей' },
  { fg: 'slate-500', bg: 'slate-50', min: 4.5, note: 'подсказки-плейсхолдеры в панели' },
  { fg: 'slate-800', bg: 'slate-200', min: 4.5, note: 'текст на серой кнопке' },
  { fg: 'amber-800', bg: 'amber-100', min: 4.5, note: 'бейдж «схематичная геометрия»' },
  { fg: 'emerald-700', bg: 'emerald-100', min: 4.5, note: 'бейдж «справочная геометрия»' },
  { fg: 'sky-700', bg: 'sky-100', min: 4.5, note: 'инфо-бейдж' },
  { fg: 'red-700', bg: 'red-100', min: 4.5, note: 'ошибка на красном фоне' },
  // Тёмная тема: страница slate-900, панели slate-800.
  { fg: 'slate-100', bg: 'slate-900', min: 4.5, note: 'основной текст (тёмная)' },
  { fg: 'slate-200', bg: 'slate-900', min: 4.5, note: 'текст (тёмная)' },
  { fg: 'slate-300', bg: 'slate-900', min: 4.5, note: 'текст (тёмная)' },
  { fg: 'slate-300', bg: 'slate-800', min: 4.5, note: 'текст в панели (тёмная)' },
  { fg: 'slate-400', bg: 'slate-800', min: 4.5, note: 'вторичный текст (тёмная)' },
  { fg: 'slate-400', bg: 'slate-900', min: 4.5, note: 'вторичный текст на странице (тёмная)' },
  { fg: 'slate-500', bg: 'slate-800', min: 3, note: 'подсказки-плейсхолдеры (тёмная, 3:1)' },
  { fg: 'amber-200', bg: 'amber-900', min: 4.5, note: 'бейдж «схематичная» (тёмная)' },
  { fg: 'emerald-200', bg: 'emerald-900', min: 4.5, note: 'бейдж «справочная» (тёмная)' },
  { fg: 'red-300', bg: 'red-900', min: 4.5, note: 'ошибка (тёмная)' },
];

describe('NFR-6 (review P1): контраст текстовых пар по WCAG 2.1', () => {
  const palette = loadPalette();

  it('палитра Tailwind загружена (oklch)', () => {
    expect(Object.keys(palette).length).toBeGreaterThan(100);
  });

  for (const { fg, bg, min, note } of PAIRS) {
    it(`${note}: ${fg} на ${bg} ≥ ${min}:1`, () => {
      expect(palette[fg], `нет цвета ${fg} в палитре`).toBeDefined();
      expect(palette[bg], `нет цвета ${bg} в палитре`).toBeDefined();
      const ratio = contrastRatio(palette[fg], palette[bg]);
      expect(
        ratio,
        `контраст ${ratio.toFixed(2)}:1 ниже требуемого ${min}:1 (${note})`,
      ).toBeGreaterThanOrEqual(min);
    });
  }
});
