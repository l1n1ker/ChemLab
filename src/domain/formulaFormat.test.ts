// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest';
import { formatFormulaInput } from './formulaFormat';

describe('FR-25 (v0.30): живой шаблон ввода формулы', () => {
  it('строчный ввод приводится к химической записи', () => {
    expect(formatFormulaInput('h2so4')).toBe('H₂SO₄');
    expect(formatFormulaInput('h2o')).toBe('H₂O');
    expect(formatFormulaInput('nacl')).toBe('NaCl');
    expect(formatFormulaInput('ca(oh)2')).toBe('Ca(OH)₂');
  });

  it('цифры — нижние индексы, регистр уже верный — без изменений', () => {
    expect(formatFormulaInput('H2O')).toBe('H₂O');
    expect(formatFormulaInput('H₂O')).toBe('H₂O');
  });

  it('неоднозначность решается в пользу каталога: CO₂, CaCO₃, CuO', () => {
    expect(formatFormulaInput('co2')).toBe('CO₂');
    expect(formatFormulaInput('co')).toBe('CO');
    expect(formatFormulaInput('caco3')).toBe('CaCO₃');
    expect(formatFormulaInput('cuo')).toBe('CuO');
  });

  it('название (кириллица) не изменяется', () => {
    expect(formatFormulaInput('вода')).toBe('вода');
    expect(formatFormulaInput('Серная кислота')).toBe('Серная кислота');
  });

  it('незнакомые символы — просто заглавные (честный notFound потом)', () => {
    expect(formatFormulaInput('xef4')).toBe('XeF₄');
  });
});
