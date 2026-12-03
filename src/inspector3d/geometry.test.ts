// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest';
import type { AtomInstance, Bond, BondOrder } from '../domain/types';
import { computeGeometry } from './geometry';
import { SUBSTANCES } from '../domain/data/substances';
import { SUBSTANCE_FACTS } from '../domain/data/substanceFacts.generated';

let seq = 0;
function atom(element: string): AtomInstance {
  seq += 1;
  return { id: `a${seq}`, element, position: { x: 0, y: 0 } };
}

function bond(a: AtomInstance, b: AtomInstance, order: BondOrder): Bond {
  seq += 1;
  return { id: `b${seq}`, atomIds: [a.id, b.id], order, kind: 'covalent' };
}

type Vec3 = [number, number, number];

function angleDeg(p1: Vec3, center: Vec3, p2: Vec3): number {
  const v1: Vec3 = [p1[0] - center[0], p1[1] - center[1], p1[2] - center[2]];
  const v2: Vec3 = [p2[0] - center[0], p2[1] - center[1], p2[2] - center[2]];
  const dot = v1[0] * v2[0] + v1[1] * v2[1] + v1[2] * v2[2];
  const l1 = Math.hypot(...v1);
  const l2 = Math.hypot(...v2);
  return (Math.acos(dot / (l1 * l2)) * 180) / Math.PI;
}

describe('FR-11: справочная геометрия каталожных веществ', () => {
  it('вода — угловая, ~104,5°', () => {
    const o = atom('O');
    const h1 = atom('H');
    const h2 = atom('H');
    const result = computeGeometry([o, h1, h2], [bond(o, h1, 1), bond(o, h2, 1)]);

    expect(result.schematic).toBe(false);
    const angle = angleDeg(
      result.positions.get(h1.id)!,
      result.positions.get(o.id)!,
      result.positions.get(h2.id)!,
    );
    expect(angle).toBeCloseTo(104.5, 1);
  });

  it('CO₂ — линейная, 180°', () => {
    const c = atom('C');
    const o1 = atom('O');
    const o2 = atom('O');
    const result = computeGeometry([c, o1, o2], [bond(c, o1, 2), bond(c, o2, 2)]);

    expect(result.schematic).toBe(false);
    const angle = angleDeg(
      result.positions.get(o1.id)!,
      result.positions.get(c.id)!,
      result.positions.get(o2.id)!,
    );
    expect(angle).toBeCloseTo(180, 1);
  });

  it('метан — тетраэдр, ~109,5°', () => {
    const c = atom('C');
    const hs = [atom('H'), atom('H'), atom('H'), atom('H')];
    const result = computeGeometry(
      [c, ...hs],
      hs.map((h) => bond(c, h, 1)),
    );

    expect(result.schematic).toBe(false);
    const angle = angleDeg(
      result.positions.get(hs[0].id)!,
      result.positions.get(c.id)!,
      result.positions.get(hs[1].id)!,
    );
    expect(angle).toBeCloseTo(109.47, 1);
  });
});

describe('FR-11/R2: эвристическая геометрия помечается как схематичная', () => {
  it('NaCl: ни справочной геометрии, ни 3D-конформера PubChem нет — schematic', () => {
    const na = atom('Na');
    const cl = atom('Cl');
    seq += 1;
    const result = computeGeometry(
      [na, cl],
      [{ id: `b${seq}`, atomIds: [na.id, cl.id], order: 1, kind: 'ionic' }],
    );

    expect(result.schematic).toBe(true);
    expect(result.positions.size).toBe(2);
  });

  it('некаталожное соединение (CH3): эвристика, все атомы размещены', () => {
    const c = atom('C');
    const hs = [atom('H'), atom('H'), atom('H')];
    const result = computeGeometry(
      [c, ...hs],
      hs.map((h) => bond(c, h, 1)),
    );

    expect(result.schematic).toBe(true);
    expect(result.positions.size).toBe(4);
    // Три соседа — треугольник 120°.
    const angle = angleDeg(
      result.positions.get(hs[0].id)!,
      result.positions.get(c.id)!,
      result.positions.get(hs[1].id)!,
    );
    expect(angle).toBeCloseTo(120, 1);
  });
});

describe('FR-11: геометрия M1', () => {
  it('аммиак — треугольная пирамида, ~107,8°', () => {
    const n = atom('N');
    const hs = [atom('H'), atom('H'), atom('H')];
    const result = computeGeometry(
      [n, ...hs],
      hs.map((h) => bond(n, h, 1)),
    );

    expect(result.schematic).toBe(false);
    const angle = angleDeg(
      result.positions.get(hs[0].id)!,
      result.positions.get(n.id)!,
      result.positions.get(hs[1].id)!,
    );
    expect(angle).toBeCloseTo(107.8, 1);
  });

  it('SO₃ — плоский треугольник, 120°', () => {
    const s = atom('S');
    const os_ = [atom('O'), atom('O'), atom('O')];
    const result = computeGeometry(
      [s, ...os_],
      os_.map((o) => bond(s, o, 2)),
    );

    expect(result.schematic).toBe(false);
    const angle = angleDeg(
      result.positions.get(os_[0].id)!,
      result.positions.get(s.id)!,
      result.positions.get(os_[1].id)!,
    );
    expect(angle).toBeCloseTo(120, 1);
  });
});

describe('TR-7: 3D-геометрия из конформеров PubChem (снапшоты)', () => {
  it('H₂O₂ без справочной геометрии в каталоге — конформер PubChem, не эвристика', () => {
    const h1 = atom('H');
    const o1 = atom('O');
    const o2 = atom('O');
    const h2 = atom('H');
    const result = computeGeometry(
      [h1, o1, o2, h2],
      [bond(h1, o1, 1), bond(o1, o2, 1), bond(o2, h2, 1)],
    );

    expect(result.schematic).toBe(false);
    const angle = angleDeg(
      result.positions.get(h1.id)!,
      result.positions.get(o1.id)!,
      result.positions.get(o2.id)!,
    );
    // H–O–O у H₂O₂ ~95° (справочно 94,8°; конформер PubChem — расчётный).
    expect(angle).toBeGreaterThan(90);
    expect(angle).toBeLessThan(105);
  });

  it('вещества до v0.40 покрыты фактами снапшота; ионные — честно без 3D (P1)', () => {
    // Дополнение v0.40 (SPEC.md 7.2): без фактов — схематичная геометрия (R2),
    // покрытие снапшотами — отдельный инкремент (TR-7).
    const v040 = new Set([
      'f2', 'i2', 'o3', 'li', 'k', 'mg', 'ca', 'al', 'ba', 'cu', 'ag', 'si',
      'na2o', 'k2o', 'mgo', 'bao', 'al2o3', 'feo', 'p2o5', 'sio2', 'mno2',
      'hf', 'hbr', 'hi', 'hno3', 'h2so3', 'h3po4', 'h2co3',
      'mgoh2', 'baoh2', 'aloh3', 'cuoh2', 'znoh2', 'feoh2', 'feoh3',
      'cacl2', 'mgcl2', 'bacl2', 'alcl3', 'fecl3', 'cucl2', 'ki', 'fes', 'kmno4',
      'na2so4', 'k2so4', 'caso4', 'baso4', 'cuso4', 'feso4', 'znso4', 'mgso4',
      'nano3', 'kno3', 'agno3', 'na2co3', 'k2co3', 'nahco3',
      'c2h6', 'c2h4', 'c2h2', 'ch3oh', 'c2h5oh', 'ch2o', 'hcooh', 'ch3cooh',
    ]);
    for (const substance of SUBSTANCES) {
      if (v040.has(substance.id)) continue;
      expect(SUBSTANCE_FACTS[substance.id], substance.id).toBeDefined();
    }
    expect(SUBSTANCE_FACTS.h2o.coords).toHaveLength(3);
    expect(SUBSTANCE_FACTS.nacl.coords).toBeUndefined();
    expect(SUBSTANCE_FACTS.zncl2.coords).toBeUndefined();
  });
});

  it('свойства из PUG View извлечены в факты; кураторские значения не подменяются', () => {
    const waterFacts = SUBSTANCE_FACTS.h2o.properties;
    expect(waterFacts?.mp).toBeCloseTo(0, 0);
    expect(waterFacts?.bp).toBeCloseTo(100, 0);
    expect(waterFacts?.density).toBeCloseTo(1, 1);
    // Отображаются кураторские значения каталога (P1): факты — для сверки.
    const water = SUBSTANCES.find((s) => s.id === 'h2o')!;
    expect(water.properties?.bp).toBe(100);
    expect(water.properties?.mp).toBe(0);
  });
