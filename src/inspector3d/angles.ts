// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import type { AtomInstance, Bond, BondOrder } from '../domain/types';

/**
 * FR-11 (v0.97): углы связей вычисляются из геометрии молекулы (справочной
 * или схематичной — ярлык инспектора указывает источник, P1). Дуги на модели
 * и панель значений — по образцу открытых 3D-просмотрщиков.
 */

export interface BondAngleInfo {
  centerId: string;
  aId: string;
  bId: string;
  /** Угол в градусах. */
  degrees: number;
  centerSymbol: string;
  aSymbol: string;
  bSymbol: string;
  aOrder: BondOrder;
  bOrder: BondOrder;
  /** Ключ эквивалентности (элементы + значение): общий цвет дуги и строки. */
  key: string;
}

type Vec3 = [number, number, number];

function angleDeg(p1: Vec3, center: Vec3, p2: Vec3): number {
  const v1: Vec3 = [p1[0] - center[0], p1[1] - center[1], p1[2] - center[2]];
  const v2: Vec3 = [p2[0] - center[0], p2[1] - center[1], p2[2] - center[2]];
  const dot = v1[0] * v2[0] + v1[1] * v2[1] + v1[2] * v2[2];
  const l1 = Math.hypot(...v1);
  const l2 = Math.hypot(...v2);
  return (Math.acos(Math.min(1, Math.max(-1, dot / (l1 * l2)))) * 180) / Math.PI;
}

/**
 * Углы при каждом атоме с двумя и более связями (все пары соседей) — без
 * дедупликации: дуги рисуются у каждой пары, строки панели собираются
 * через dedupeAngles (у H₂SO₄ два эквивалентных «O=S=O» — одна строка,
 * как в открытых просмотрщиках).
 */
export function computeBondAngles(
  atoms: AtomInstance[],
  bonds: Bond[],
  positions: Map<string, Vec3>,
): BondAngleInfo[] {
  const byId = new Map(atoms.map((a) => [a.id, a]));
  const adjacency = new Map<string, { to: string; order: BondOrder }[]>();
  for (const atom of atoms) adjacency.set(atom.id, []);
  for (const bond of bonds) {
    const [a, b] = bond.atomIds;
    adjacency.get(a)?.push({ to: b, order: bond.order });
    adjacency.get(b)?.push({ to: a, order: bond.order });
  }

  const result: BondAngleInfo[] = [];
  for (const center of atoms) {
    const neighbors = adjacency.get(center.id) ?? [];
    const centerPos = positions.get(center.id);
    if (neighbors.length < 2 || !centerPos) continue;
    for (let i = 0; i < neighbors.length; i++) {
      for (let j = i + 1; j < neighbors.length; j++) {
        const a = byId.get(neighbors[i].to);
        const b = byId.get(neighbors[j].to);
        const pa = positions.get(neighbors[i].to);
        const pb = positions.get(neighbors[j].to);
        if (!a || !b || !pa || !pb) continue;
        const degrees = angleDeg(pa, centerPos, pb);
        const pair = [a.element, b.element].sort().join(',');
        result.push({
          centerId: center.id,
          aId: a.id,
          bId: b.id,
          degrees,
          centerSymbol: center.element,
          aSymbol: a.element,
          bSymbol: b.element,
          aOrder: neighbors[i].order,
          bOrder: neighbors[j].order,
          key: `${pair}@${center.element}:${degrees.toFixed(1)}`,
        });
      }
    }
  }
  return result.sort((a, b) => a.degrees - b.degrees);
}

/** Уникальные ключи эквивалентности в порядке появления — индекс = цвет. */
export function angleKeys(angles: BondAngleInfo[]): string[] {
  return [...new Set(angles.map((a) => a.key))];
}

/** Панель значений: по одной строке на уникальный угол. */
export function dedupeAngles(angles: BondAngleInfo[]): BondAngleInfo[] {
  const seen = new Set<string>();
  return angles.filter((angle) => {
    if (seen.has(angle.key)) return false;
    seen.add(angle.key);
    return true;
  });
}

/** Знак связи для подписи угла: – одинарная, = двойная, ≡ тройная. */
export function bondSign(order: BondOrder): string {
  return order === 2 ? '=' : order === 3 ? '≡' : '–';
}
