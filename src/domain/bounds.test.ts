// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest';
import { ATOM_BOUNDS_SIZE, atomBounds, boundsOf, moleculeBounds, occupiedRects } from './bounds';
import { LabStore } from './labStore';
import { placeRect, placeRects, type Rect, rectsOverlap } from './placement';

/**
 * FR-48 (v0.87): авторазмещение по bounding box без наложений
 * и с уважением границ зон и заметок.
 */

function waterState() {
  const store = new LabStore();
  store.addSubstance('h2o', { x: 200, y: 200 });
  return store;
}

describe('boundsOf (FR-48): габариты объектов стола', () => {
  it('одиночный атом — квадрат ATOM_BOUNDS_SIZE вокруг позиции', () => {
    const rect = atomBounds({ x: 100, y: 50 });
    expect(rect).toEqual({
      x: 100 - ATOM_BOUNDS_SIZE / 2,
      y: 50 - ATOM_BOUNDS_SIZE / 2,
      width: ATOM_BOUNDS_SIZE,
      height: ATOM_BOUNDS_SIZE,
    });
  });

  it('молекула — bbox атомов с полями и местом под подпись', () => {
    const store = waterState();
    const state = store.getSnapshot();
    const atomIds = Object.keys(state.atoms);
    const rect = moleculeBounds(state, atomIds);
    const xs = atomIds.map((id) => state.atoms[id].position.x);
    const ys = atomIds.map((id) => state.atoms[id].position.y);
    expect(rect.x).toBeLessThan(Math.min(...xs));
    expect(rect.y).toBeLessThan(Math.min(...ys));
    expect(rect.x + rect.width).toBeGreaterThan(Math.max(...xs));
    // Снизу больше места — подпись молекулы.
    expect(rect.y + rect.height).toBeGreaterThan(Math.max(...ys) + 32);
    expect(boundsOf(state, atomIds[0])).toEqual(rect);
  });

  it('зоны и заметки — их прямоугольники, занятые rect-ы не внутри молекул', () => {
    const store = waterState();
    store.addZone({ x: 500, y: 500 });
    store.addNote({ x: 700, y: 700 });
    const state = store.getSnapshot();
    const rects = occupiedRects(state);
    // Одна молекула + зона + заметка = 3 rect-а.
    expect(rects).toHaveLength(3);
    const zone = state.zones[0];
    expect(boundsOf(state, zone.id)).toEqual({
      x: zone.x,
      y: zone.y,
      width: zone.width,
      height: zone.height,
    });
  });
});

describe('placeRect (FR-48): первый свободный прямоугольник', () => {
  it('возвращает стартовый угол, если область свободна', () => {
    const pos = placeRect(100, 100, [], 800, { x: 60, y: 70 });
    expect(pos).toEqual({ x: 60, y: 70 });
  });

  it('смещается вправо от занятого прямоугольника и не пересекается с ним', () => {
    const occupied: Rect[] = [{ x: 60, y: 70, width: 120, height: 120 }];
    const pos = placeRect(100, 100, occupied, 800, { x: 60, y: 70 });
    const placed: Rect = { ...pos, width: 100, height: 100 };
    expect(rectsOverlap(placed, occupied[0])).toBe(false);
  });

  it('уважает границы зоны: объект не накладывается на зону реакции', () => {
    const zoneRect: Rect = { x: 60, y: 70, width: 480, height: 260 };
    const pos = placeRect(96, 96, [zoneRect], 800, { x: 60, y: 70 });
    const placed: Rect = { ...pos, width: 96, height: 96 };
    expect(rectsOverlap(placed, zoneRect)).toBe(false);
  });
});

describe('placeRects (FR-48): поднос по реальным габаритам', () => {
  it('Given занятая область, When поднос из трёх атомов, Then bbox не пересекаются', () => {
    const occupied: Rect[] = [{ x: 60, y: 70, width: 200, height: 150 }];
    const sizes = [
      { width: ATOM_BOUNDS_SIZE, height: ATOM_BOUNDS_SIZE },
      { width: ATOM_BOUNDS_SIZE, height: ATOM_BOUNDS_SIZE },
      { width: ATOM_BOUNDS_SIZE, height: ATOM_BOUNDS_SIZE },
    ];
    const positions = placeRects(sizes, occupied, 800, { x: 60, y: 70 });
    expect(positions).toHaveLength(3);
    const placed: Rect[] = positions.map((p, i) => ({
      ...p,
      width: sizes[i].width,
      height: sizes[i].height,
    }));
    for (const rect of placed) {
      expect(rectsOverlap(rect, occupied[0])).toBe(false);
    }
    for (let i = 1; i < placed.length; i++) {
      expect(rectsOverlap(placed[i], placed[i - 1])).toBe(false);
    }
  });

  it('молекула с большим bbox не наползает на молекулу на столе', () => {
    const store = waterState();
    const state = store.getSnapshot();
    const occupied = occupiedRects(state);
    const sizes = [{ width: 240, height: 200 }];
    const [pos] = placeRects(sizes, occupied, 800, { x: 60, y: 70 });
    const placed: Rect = { ...pos, width: 240, height: 200 };
    for (const rect of occupied) {
      expect(rectsOverlap(placed, rect)).toBe(false);
    }
  });
});
