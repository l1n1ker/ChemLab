// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest';
import { atomToParticles, builderReadout, formatCharge } from './atomBuilder';

/** FR-44 (v0.61): сборка атома из частиц — доменная логика зоны сборки. */

describe('FR-44 (v0.61): итог зоны сборки', () => {
  it('8p + 8n + 10e → кислород, изотоп ¹⁶O, заряд −2, конфигурация 2,8 (упрощённо)', () => {
    const r = builderReadout({ protons: 8, neutrons: 8, electrons: 10 });
    expect(r.symbol).toBe('O');
    expect(r.massNumber).toBe(16);
    expect(r.charge).toBe(-2);
    expect(r.shells).toEqual([2, 8]);
    expect(r.simplified).toBe(true);
  });

  it('нейтральный атом — справочная конфигурация с аномалиями (Cu: 2,8,18,1)', () => {
    const r = builderReadout({ protons: 29, neutrons: 34, electrons: 29 });
    expect(r.symbol).toBe('Cu');
    expect(r.charge).toBe(0);
    expect(r.shells).toEqual([2, 8, 18, 1]);
    expect(r.simplified).toBe(false);
  });

  it('катион: электроны снимаются с внешнего слоя (Fe²⁺ → 2,8,14)', () => {
    const r = builderReadout({ protons: 26, neutrons: 30, electrons: 24 });
    expect(r.charge).toBe(2);
    expect(r.shells).toEqual([2, 8, 14]);
    expect(r.simplified).toBe(true);
  });

  it('без протонов элемента нет', () => {
    expect(builderReadout({ protons: 0, neutrons: 0, electrons: 0 }).symbol).toBeNull();
  });

  it('разбор атома: нейтроны по основному изотопу', () => {
    expect(atomToParticles('O', -2)).toEqual({ protons: 8, neutrons: 8, electrons: 10 });
    expect(atomToParticles('Na', 1)).toEqual({ protons: 11, neutrons: 12, electrons: 10 });
  });

  it('подпись заряда', () => {
    expect(formatCharge(0)).toBe('');
    expect(formatCharge(1)).toBe('+');
    expect(formatCharge(-2)).toBe('2−');
    expect(formatCharge(3)).toBe('3+');
  });
});
