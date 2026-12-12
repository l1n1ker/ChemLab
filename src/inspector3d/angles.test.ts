// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest';
import type { AtomInstance, Bond, BondOrder } from '../domain/types';
import { bondSign, computeBondAngles, dedupeAngles } from './angles';
import { computeGeometry } from './geometry';

/**
 * FR-11 (v0.97): углы связей из геометрии молекулы — дедупликация
 * одинаковых, справочные значения для каталожных веществ.
 */

let seq = 0;
function atom(element: string): AtomInstance {
  seq += 1;
  return { id: `a${seq}`, element, position: { x: 0, y: 0 } };
}

function bond(a: AtomInstance, b: AtomInstance, order: BondOrder): Bond {
  seq += 1;
  return { id: `b${seq}`, atomIds: [a.id, b.id], order, kind: 'covalent' };
}

describe('computeBondAngles (FR-11, v0.97): углы связей из геометрии', () => {
  it('вода: один угол H–O–H ≈ 104,5°', () => {
    const o = atom('O');
    const h1 = atom('H');
    const h2 = atom('H');
    const atoms = [o, h1, h2];
    const bonds = [bond(o, h1, 1), bond(o, h2, 1)];
    const geometry = computeGeometry(atoms, bonds);
    const angles = computeBondAngles(atoms, bonds, geometry.positions);

    expect(angles).toHaveLength(1);
    expect(angles[0].centerSymbol).toBe('O');
    expect(angles[0].aSymbol).toBe('H');
    expect(angles[0].bSymbol).toBe('H');
    expect(angles[0].degrees).toBeCloseTo(104.5, 1);
    expect(angles[0].aOrder).toBe(1);
  });

  it('метан: шесть пар H–C–H дедуплируются до одного угла ≈ 109,5°', () => {
    const c = atom('C');
    const hs = [atom('H'), atom('H'), atom('H'), atom('H')];
    const atoms = [c, ...hs];
    const bonds = hs.map((h) => bond(c, h, 1));
    const geometry = computeGeometry(atoms, bonds);
    const angles = computeBondAngles(atoms, bonds, geometry.positions);

    // Все пары соседей рисуются дугами, панель — по одной строке на уникальный угол.
    expect(angles).toHaveLength(6);
    const unique = dedupeAngles(angles);
    expect(unique).toHaveLength(1);
    expect(unique[0].degrees).toBeCloseTo(109.5, 1);
  });

  it('углерод в CO₂: 180° и знак двойной связи', () => {
    const c = atom('C');
    const o1 = atom('O');
    const o2 = atom('O');
    const atoms = [c, o1, o2];
    const bonds = [bond(c, o1, 2), bond(c, o2, 2)];
    const geometry = computeGeometry(atoms, bonds);
    const angles = computeBondAngles(atoms, bonds, geometry.positions);

    expect(angles).toHaveLength(1);
    expect(angles[0].degrees).toBeCloseTo(180, 1);
    expect(bondSign(angles[0].aOrder)).toBe('=');
    expect(bondSign(1)).toBe('–');
    expect(bondSign(3)).toBe('≡');
  });

  it('линейная молекула без разветвлений (H₂) — углов нет', () => {
    const h1 = atom('H');
    const h2 = atom('H');
    const atoms = [h1, h2];
    const bonds = [bond(h1, h2, 1)];
    const geometry = computeGeometry(atoms, bonds);
    expect(computeBondAngles(atoms, bonds, geometry.positions)).toHaveLength(0);
  });
});
