// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import {
  atomToParticles,
  type BuilderState,
  builderReadout,
  type ParticleKind,
} from '../atomBuilder';
import { newId } from '../ids';
import type { LabState } from '../labStore';
import type { AtomInstance, Vec2 } from '../types';

/**
 * FR-44 (v0.61): зона сборки атома из частиц — чистые операции над состоянием.
 * Выделено из LabStore (review P2, вариант А): функции возвращают патч
 * состояния, мутацию и уведомление подписчиков выполняет фасад LabStore.
 */

type Patch = Partial<LabState>;

export function createBuilder(builders: BuilderState[], origin: Vec2): BuilderState {
  const index = builders.length;
  return {
    id: newId(),
    x: origin.x + index * 40,
    y: origin.y + index * 40,
    width: 340,
    height: 280,
    protons: 0,
    neutrons: 0,
    electrons: 0,
  };
}

export function removeBuilderPatch(state: LabState, builderId: string): Patch {
  return { builders: state.builders.filter((b) => b.id !== builderId) };
}

export function moveBuilderPatch(state: LabState, builderId: string, delta: Vec2): Patch {
  return {
    builders: state.builders.map((b) =>
      b.id === builderId ? { ...b, x: b.x + delta.x, y: b.y + delta.y } : b,
    ),
  };
}

export function builderAddPatch(
  state: LabState,
  builderId: string,
  kind: ParticleKind,
  delta: number,
): Patch {
  return {
    builders: state.builders.map((b) =>
      b.id === builderId ? { ...b, [kind]: Math.max(0, b[kind] + delta) } : b,
    ),
  };
}

/** FR-44 (v0.98): счётчик частиц вводится от руки — устанавливаем значение. */
export function builderSetPatch(
  state: LabState,
  builderId: string,
  kind: ParticleKind,
  value: number,
): Patch {
  const count = Math.max(0, Math.floor(value));
  return {
    builders: state.builders.map((b) => (b.id === builderId ? { ...b, [kind]: count } : b)),
  };
}

/** «Собрать»: атом с зарядом появляется рядом с зоной; null — частиц не хватает. */
export function buildAtomPatch(
  state: LabState,
  builderId: string,
): { patch: Patch; atomId: string } | null {
  const builder = state.builders.find((b) => b.id === builderId);
  if (!builder) return null;
  const readout = builderReadout(builder);
  if (!readout.symbol) return null;
  const atom: AtomInstance = {
    id: newId(),
    element: readout.symbol,
    position: { x: builder.x + builder.width + 60, y: builder.y + 90 },
    ...(readout.charge !== 0 ? { charge: readout.charge } : {}),
  };
  return {
    patch: { atoms: { ...state.atoms, [atom.id]: atom }, lastRejection: null },
    atomId: atom.id,
  };
}

/** «Разобрать»: атом внутри зоны возвращается частицами; null — атом не в зоне. */
export function dismantleAtomPatch(
  state: LabState,
  atomId: string,
  builderId: string,
): Patch | null {
  const builder = state.builders.find((b) => b.id === builderId);
  const atom = state.atoms[atomId];
  if (!builder || !atom) return null;
  const { x, y } = atom.position;
  const inside =
    x >= builder.x &&
    x <= builder.x + builder.width &&
    y >= builder.y &&
    y <= builder.y + builder.height;
  if (!inside) return null;
  const parts = atomToParticles(atom.element, atom.charge ?? 0);
  // v0.83 (issue #1): разбор заменяет содержимое зоны, а не складывает
  // счётчики — сложение порождало «третий атом», которого пользователь не собирал.
  const builders = state.builders.map((b) =>
    b.id === builderId
      ? { ...b, protons: parts.protons, neutrons: parts.neutrons, electrons: parts.electrons }
      : b,
  );
  const atoms = { ...state.atoms };
  delete atoms[atomId];
  const bonds = Object.fromEntries(
    Object.entries(state.bonds).filter(([, bond]) => !bond.atomIds.includes(atomId)),
  );
  return { atoms, bonds, builders };
}
