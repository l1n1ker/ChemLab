// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest';
import { ELEMENTS } from './data/elements';
import { SUBSTANCES } from './data/substances';

/**
 * Контракт каталога (SPEC.md 7.2, DR-2): каждая эталонная структура
 * валентно-корректна — суммарная связность каждого атома не превышает
 * максимальную школьную валентность его элемента (ионная связь считается
 * за 1); элементов с пустыми валентностями в связанных структурах нет (P1).
 */

describe('Каталог веществ (SPEC.md 7.2): контрактные инварианты', () => {
  it('id записей уникальны; обязательные поля заполнены', () => {
    const ids = SUBSTANCES.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of SUBSTANCES) {
      expect(s.formula.length).toBeGreaterThan(0);
      expect(s.displayFormula.length).toBeGreaterThan(0);
      expect(s.name.length).toBeGreaterThan(0);
      expect(s.molarMass).toBeGreaterThan(0);
    }
  });

  it('каждая структура валентно-корректна (DR-2)', () => {
    // Задокументированные исключения каталога: связь в CO принята тройной
    // при школьной валентности O=II (модель M0, сохранена для распознавания).
    const tolerated = new Set(['co']);
    for (const s of SUBSTANCES) {
      if (tolerated.has(s.id)) continue;
      const used = new Array(s.structure.atoms.length).fill(0);
      for (const b of s.structure.bonds) {
        const weight = b.kind === 'ionic' ? 1 : b.order;
        used[b.atoms[0]] += weight;
        used[b.atoms[1]] += weight;
      }
      s.structure.atoms.forEach((a, i) => {
        const element = ELEMENTS[a.element];
        expect(element, `${s.id}: элемент ${a.element} не в справочнике`).toBeDefined();
        if (used[i] > 0) {
          expect(
            element.valences.length,
            `${s.id}: ${a.element} со связями, но валентностей нет`,
          ).toBeGreaterThan(0);
        }
        const maxValence = Math.max(...element.valences, 0);
        expect(
          used[i],
          `${s.id}: у ${a.element} занято ${used[i]}, доступно ${maxValence}`,
        ).toBeLessThanOrEqual(maxValence);
      });
    }
  });
});
