// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import type { Vec2 } from './types';

/**
 * FR-28/FR-31: авторазмещение содержимого корзины на столе —
 * рядком от верхнего левого угла свободной зоны вправо с равномерным шагом;
 * занятая позиция → следующая свободная вправо, далее следующий ряд ниже.
 * FR-48 (v0.87): размещение по bounding box — placeRect работает с
 * прямоугольниками объектов и уважает границы зон и заметок.
 */

export interface PlacementItem {
  /** Условная ширина единицы размещения: атом или молекула целиком (FR-31). */
  width: number;
}

export const PLACEMENT_STEP = 80;
export const PLACEMENT_START: Vec2 = { x: 60, y: 70 };
const OCCUPY_RADIUS = 48;

function isFree(slot: Vec2, occupied: Vec2[]): boolean {
  return !occupied.some(
    (p) => Math.abs(p.x - slot.x) < OCCUPY_RADIUS && Math.abs(p.y - slot.y) < OCCUPY_RADIUS,
  );
}

export function placeCart(
  items: PlacementItem[],
  occupied: Vec2[],
  areaWidth: number,
  start: Vec2 = PLACEMENT_START,
): Vec2[] {
  const taken = [...occupied];
  const result: Vec2[] = [];
  // Правая граница — абсолютная координата: start.x + ширина области (v0.17).
  const maxX = start.x + Math.max(areaWidth - 60, PLACEMENT_STEP);
  let x = start.x;
  let y = start.y;
  // Высота ряда — по самой крупной единице в ряду: молекулы не наползают друг на друга (v0.17).
  let rowHeight = 0;

  const wrap = () => {
    x = start.x;
    y += rowHeight;
    rowHeight = 0;
  };

  for (const item of items) {
    const size = Math.max(PLACEMENT_STEP, item.width) + 10;
    rowHeight = Math.max(rowHeight, size);
    while (!isFree({ x, y }, taken)) {
      x += PLACEMENT_STEP;
      if (x > maxX) wrap();
    }
    result.push({ x, y });
    taken.push({ x, y });
    x += Math.max(PLACEMENT_STEP, item.width);
    if (x > maxX) wrap();
  }
  return result;
}

/** FR-48 (v0.87): прямоугольник габаритов объекта стола. */
export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

/** Зазор между соседними объектами при размещении по bbox. */
const RECT_GAP = 16;

/**
 * FR-48 (v0.87): первый свободный прямоугольник width×height сканированием
 * от левого верхнего угла видимой области вправо рядком, затем рядом ниже
 * (шаг ряда — высота объекта плюс зазор). Пересечение с любым прямоугольником
 * из occupied — занято (зоны, заметки, молекулы по реальному bbox).
 * Возвращает координаты верхнего левого угла.
 */
export function placeRect(
  width: number,
  height: number,
  occupied: Rect[],
  areaWidth: number,
  start: Vec2 = PLACEMENT_START,
): Vec2 {
  const maxX = start.x + Math.max(areaWidth - width, PLACEMENT_STEP);
  const rowStep = height + RECT_GAP;
  let x = start.x;
  let y = start.y;
  const candidate = (): Rect => ({ x, y, width, height });
  // Защита от бесконечного цикла: холст конечен (4000×3000), дно — гарантия выхода.
  const bottomLimit = start.y + 4000;
  while (occupied.some((rect) => rectsOverlap(candidate(), rect)) && y < bottomLimit) {
    x += PLACEMENT_STEP;
    if (x > maxX) {
      x = start.x;
      y += rowStep;
    }
  }
  return { x, y };
}

/**
 * FR-48: раскладка ряда объектов по реальным габаритам — обобщение placeRect
 * для подноса (FR-28): каждый объект — отдельный rect, шаг ряда по габаритам.
 * Возвращает верхние левые углы в порядке входа.
 */
export function placeRects(
  sizes: { width: number; height: number }[],
  occupied: Rect[],
  areaWidth: number,
  start: Vec2 = PLACEMENT_START,
): Vec2[] {
  const taken = [...occupied];
  const result: Vec2[] = [];
  const rowHeight = Math.max(...sizes.map((s) => s.height), PLACEMENT_STEP) + RECT_GAP;
  let x = start.x;
  let y = start.y;
  let rowBottom = y + rowHeight;

  const wrap = () => {
    x = start.x;
    y = rowBottom;
    rowBottom = y + rowHeight;
  };

  for (const size of sizes) {
    const maxX = start.x + Math.max(areaWidth - size.width, PLACEMENT_STEP);
    const candidate = (): Rect => ({ x, y, width: size.width, height: size.height });
    let guard = 0;
    while (taken.some((rect) => rectsOverlap(candidate(), rect)) && guard < 10000) {
      x += PLACEMENT_STEP;
      if (x > maxX) wrap();
      guard += 1;
    }
    result.push({ x, y });
    taken.push(candidate());
    x += size.width + RECT_GAP;
    if (x > maxX) wrap();
  }
  return result;
}
