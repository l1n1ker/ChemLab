// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { newId } from '../ids';
import {
  type LabState,
  moleculeIdsInRect,
  type ReactionZone,
  ZONE_DEFAULT_HEIGHT,
  ZONE_DEFAULT_WIDTH,
  ZONE_MIN_HEIGHT,
  ZONE_MIN_WIDTH,
} from '../labStore';
import { connectedComponents } from '../moleculeGraph';
import type { Vec2 } from '../types';

/**
 * FR-13 (v0.22…v0.24): зоны-явления — чистые CRUD-операции над состоянием.
 * Запуск/возврат реакций и клонирование содержимого остаются в фасаде
 * LabStore: они переплетены с движком реакций и молекулами (review P2).
 */

type Patch = Partial<LabState>;

export function createZone(zones: ReactionZone[], origin: Vec2): ReactionZone {
  const index = zones.length;
  return {
    id: newId(),
    title: '',
    x: origin.x + index * 40,
    y: origin.y + index * 40,
    width: ZONE_DEFAULT_WIDTH,
    height: ZONE_DEFAULT_HEIGHT,
  };
}

/** Удаление зоны: содержимое остаётся на столе, призраки возвращаются активными (v0.23). */
export function removeZonePatch(state: LabState, zoneId: string): Patch {
  const ghost = state.ghosts[zoneId];
  const atoms = { ...state.atoms, ...(ghost ? ghost.atoms : {}) };
  const bonds = { ...state.bonds, ...(ghost ? ghost.bonds : {}) };
  const ghosts = { ...state.ghosts };
  delete ghosts[zoneId];
  return { atoms, bonds, ghosts, zones: state.zones.filter((z) => z.id !== zoneId) };
}

export function renameZonePatch(state: LabState, zoneId: string, title: string): Patch {
  return { zones: state.zones.map((z) => (z.id === zoneId ? { ...z, title } : z)) };
}

/** Перемещение зоны вместе со всем содержимым (молекулы и призраки). */
export function moveZonePatch(state: LabState, zoneId: string, delta: Vec2): Patch | null {
  const zone = state.zones.find((z) => z.id === zoneId);
  if (!zone) return null;
  const inside = new Set(
    moleculeIdsInRect(state, zone).flatMap((id) => {
      const component = connectedComponents(state.atoms, state.bonds).find((c) => c.id === id);
      return component ? component.atomIds : [];
    }),
  );
  const atoms = { ...state.atoms };
  for (const atomId of inside) {
    const atom = atoms[atomId];
    atoms[atomId] = {
      ...atom,
      position: { x: atom.position.x + delta.x, y: atom.position.y + delta.y },
    };
  }
  const zones = state.zones.map((z) =>
    z.id === zoneId ? { ...z, x: z.x + delta.x, y: z.y + delta.y } : z,
  );
  // Призраки израсходованных реагентов (v0.23) — часть содержимого зоны:
  // переносятся вместе с ней, иначе пунктирный след отстаёт.
  const ghost = state.ghosts[zoneId];
  const ghosts = ghost
    ? {
        ...state.ghosts,
        [zoneId]: {
          ...ghost,
          atoms: Object.fromEntries(
            Object.entries(ghost.atoms).map(([id, atom]) => [
              id,
              {
                ...atom,
                position: { x: atom.position.x + delta.x, y: atom.position.y + delta.y },
              },
            ]),
          ),
        },
      }
    : state.ghosts;
  return { atoms, zones, ghosts };
}

export function resizeZonePatch(
  state: LabState,
  zoneId: string,
  width: number,
  height: number,
): Patch {
  return {
    zones: state.zones.map((z) =>
      z.id === zoneId
        ? {
            ...z,
            width: Math.max(ZONE_MIN_WIDTH, width),
            height: Math.max(ZONE_MIN_HEIGHT, height),
          }
        : z,
    ),
  };
}
