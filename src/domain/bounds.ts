// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import type { LabState } from './labStore';
import { connectedComponents } from './moleculeGraph';
import type { Rect } from './placement';

/**
 * FR-48 (v0.87): единый источник габаритов объектов стола для размещения
 * по bounding box. Атом — квадрат с запасом под бейдж валентности и контролы
 * (+/✕); молекула — bbox её атомов по финальной древовидной раскладке (FR-2),
 * расширенный под подпись (формула + кнопки); зона реакции, заметка и зона
 * сборки — их прямоугольники.
 */

/** Квадрат габаритов атома: диаметр кружка + бейдж и контролы по краям. */
export const ATOM_BOUNDS_SIZE = 96;
/** Поля молекулы вокруг атомов под ветви раскладки и бейджи крайних атомов. */
export const MOLECULE_PADDING = 48;
/** Дополнительная высота молекулы снизу — подпись (формула + ⓘ/+ ✕). */
export const MOLECULE_LABEL_HEIGHT = 32;

/**
 * Оценка bbox молекулы каталога до построения (конструктор FR-25, поднос
 * FR-31, продукты FR-17): древовидная раскладка FR-2 у большинства записей
 * укладывается в эти габариты; точный bbox считается после построения.
 */
export const SUBSTANCE_PLACEMENT_WIDTH = 240;
export const SUBSTANCE_PLACEMENT_HEIGHT = 200;

export function atomBounds(position: { x: number; y: number }): Rect {
  return {
    x: position.x - ATOM_BOUNDS_SIZE / 2,
    y: position.y - ATOM_BOUNDS_SIZE / 2,
    width: ATOM_BOUNDS_SIZE,
    height: ATOM_BOUNDS_SIZE,
  };
}

export function moleculeBounds(state: LabState, atomIds: string[]): Rect {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const id of atomIds) {
    const p = state.atoms[id].position;
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  }
  return {
    x: minX - MOLECULE_PADDING,
    y: minY - MOLECULE_PADDING,
    width: maxX - minX + MOLECULE_PADDING * 2,
    height: maxY - minY + MOLECULE_PADDING * 2 + MOLECULE_LABEL_HEIGHT,
  };
}

/**
 * Габариты объекта по id: атом (id в atoms), молекула (id компоненты),
 * зона реакции, заметка или зона сборки. null — объект не найден.
 */
export function boundsOf(state: LabState, id: string): Rect | null {
  const atom = state.atoms[id];
  if (atom) {
    const component = connectedComponents(state.atoms, state.bonds).find((c) =>
      c.atomIds.includes(id),
    );
    if (!component) return atomBounds(atom.position);
    return component.atomIds.length > 1
      ? moleculeBounds(state, component.atomIds)
      : atomBounds(atom.position);
  }
  const component = connectedComponents(state.atoms, state.bonds).find((c) => c.id === id);
  if (component) return moleculeBounds(state, component.atomIds);
  const zone = state.zones.find((z) => z.id === id);
  if (zone) return { x: zone.x, y: zone.y, width: zone.width, height: zone.height };
  const note = state.notes.find((n) => n.id === id);
  if (note) return { x: note.x, y: note.y, width: note.width, height: note.height };
  const builder = state.builders.find((b) => b.id === id);
  if (builder) return { x: builder.x, y: builder.y, width: builder.width, height: builder.height };
  return null;
}

/**
 * Все занятые прямоугольники стола: одиночные атомы — квадраты, молекулы —
 * bbox компонент, зоны/заметки/зоны сборки — прямоугольники.
 * Молекулы сгруппированы, чтобы внутренние атомы не считались занятыми точками.
 */
export function occupiedRects(state: LabState): Rect[] {
  const rects: Rect[] = [];
  for (const component of connectedComponents(state.atoms, state.bonds)) {
    if (component.atomIds.length > 1) {
      rects.push(moleculeBounds(state, component.atomIds));
    } else {
      rects.push(atomBounds(state.atoms[component.atomIds[0]].position));
    }
  }
  for (const zone of state.zones)
    rects.push({ x: zone.x, y: zone.y, width: zone.width, height: zone.height });
  for (const note of state.notes)
    rects.push({ x: note.x, y: note.y, width: note.width, height: note.height });
  for (const builder of state.builders)
    rects.push({ x: builder.x, y: builder.y, width: builder.width, height: builder.height });
  return rects;
}
