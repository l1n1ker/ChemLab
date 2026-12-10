// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { occupiedRects, SUBSTANCE_PLACEMENT_HEIGHT, SUBSTANCE_PLACEMENT_WIDTH } from '../bounds';
import { buildMoleculeFromSubstance } from '../builder';
import type { Reaction } from '../data/reactions';
import { newId } from '../ids';
import type { DecomposeResult } from '../labStore';
import {
  deriveMolecules,
  growZoneToFit,
  type LabState,
  moleculeIdsInRect,
  type ReactionZone,
  zoneInputRect,
  zoneResultRect,
} from '../labStore';
import { connectedComponents } from '../moleculeGraph';
import { placeRects, type Rect, rectsOverlap } from '../placement';
import {
  findProductionReaction,
  formatReactionNote,
  planRun,
  type RunResult,
} from '../reactionEngine';
import type { AtomInstance, Bond, MoleculeView, Vec2 } from '../types';
import type { TextNote } from '../workspaceFile';

/**
 * FR-13…17, FR-39: запуск реакций, откат и разложение — чистые операции
 * над состоянием. Выделено из LabStore (review P2, вариант А): функции
 * возвращают патч состояния и результат команды; мутацию, подписчиков
 * и undo-снапшоты (FR-47) выполняет фасад LabStore.
 */

type Patch = Partial<LabState>;

/**
 * FR-13…17: запуск реакции. Продукты размещаются рядком в области результата,
 * избыток остаётся; израсходованные реагенты становятся призраками зоны (v0.23);
 * успех оформляется карточкой-отчётом (FR-15, v0.70); зона подрастает.
 */
export function runReactionPatch(
  state: LabState,
  moleculeIds: string[],
  area: { origin: Vec2; width: number },
  zoneId?: string,
): { patch: Patch; result: RunResult } {
  const molecules = deriveMolecules(state).filter((m) => moleculeIds.includes(m.id));
  const result = planRun(
    molecules.map((m) => ({ id: m.id, substanceId: m.substance?.id ?? null })),
  );

  let { atoms, bonds, zones, notes } = state;
  let ghosts = state.ghosts;
  if (result.ok) {
    const consumed = new Set(result.consumeMoleculeIds);
    const components = connectedComponents(atoms, bonds).filter((c) => consumed.has(c.id));
    atoms = { ...atoms };
    bonds = { ...bonds };
    const ghostAtoms: Record<string, AtomInstance> = {};
    const ghostBonds: Record<string, Bond> = {};
    for (const component of components) {
      for (const atomId of component.atomIds) {
        ghostAtoms[atomId] = atoms[atomId];
        delete atoms[atomId];
      }
      for (const bondId of component.bondIds) {
        ghostBonds[bondId] = bonds[bondId];
        delete bonds[bondId];
      }
    }
    // FR-17: продукты появляются на столе как реальные молекулы.
    // FR-48 (v0.87): раскладка по bbox — без наложений на уже стоящие объекты области.
    // v0.93: компактные rect 120×100 (как у реагентов в «Вернуть реагенты») —
    // в область результата (~396 px) помещаются 2–3 продукта в ряд; прежняя
    // сетка 240×200 давала один продукт на ряд, стопка уезжала вниз, а зона
    // разрасталась на соседнюю (перекрытие зон при повторном запуске).
    // Собственный rect зоны из занятых исключается: продукты размещаются ВНУТРИ
    // неё, иначе раскладка выталкивает их вниз, а growZoneToFit раздувает зону.
    const productSizes = result.productSubstanceIds.map(() => ({
      width: SUBSTANCE_PLACEMENT_WIDTH / 2,
      height: SUBSTANCE_PLACEMENT_HEIGHT / 2,
    }));
    const areaRect = { x: area.origin.x, y: area.origin.y, width: area.width, height: 2000 };
    const containsArea = (rect: Rect): boolean =>
      rect.x <= areaRect.x &&
      rect.y <= areaRect.y &&
      rect.x + rect.width >= areaRect.x + areaRect.width &&
      rect.y + rect.height >= areaRect.y + SUBSTANCE_PLACEMENT_HEIGHT;
    const occupied = occupiedRects({ ...state, atoms, bonds }).filter(
      (rect) => rectsOverlap(rect, areaRect) && !containsArea(rect),
    );
    const rects = placeRects(productSizes, occupied, area.width, area.origin);
    const productAtomIds: string[] = [];
    result.productSubstanceIds.forEach((substanceId, i) => {
      const anchor = {
        x: rects[i].x + productSizes[i].width / 2,
        y: rects[i].y + productSizes[i].height / 2,
      };
      const built = buildMoleculeFromSubstance(substanceId, anchor, newId);
      // Центроид молекулы — в центр rect: принадлежность области считается по центроиду.
      const cx = built.atoms.reduce((s, a) => s + a.position.x, 0) / built.atoms.length;
      const cy = built.atoms.reduce((s, a) => s + a.position.y, 0) / built.atoms.length;
      const dx = anchor.x - cx;
      const dy = anchor.y - cy;
      for (const atom of built.atoms) {
        atoms[atom.id] = {
          ...atom,
          position: { x: atom.position.x + dx, y: atom.position.y + dy },
        };
        productAtomIds.push(atom.id);
      }
      for (const bond of built.bonds) bonds[bond.id] = bond;
    });

    // FR-15 (v0.70): отчёт — текстовая карточка-журнал под строкой продуктов.
    const noteText = formatReactionNote(result.report);
    const noteLineCount = noteText.split('\n').length;
    const noteBottom =
      Math.max(...rects.map((p) => p.y), area.origin.y) + SUBSTANCE_PLACEMENT_HEIGHT / 2;
    const note: TextNote = {
      id: newId(),
      text: noteText,
      x: area.origin.x,
      y: noteBottom,
      width: 340,
      height: Math.max(100, 44 + 15 * noteLineCount),
    };
    notes = [...notes, note];

    if (zoneId) {
      // v0.23: призраки запуска заменяют прежние призраки этой зоны.
      ghosts = { ...ghosts, [zoneId]: { atoms: ghostAtoms, bonds: ghostBonds, productAtomIds } };
      // v0.23: зона подрастает под продукты (включая вышедшие за текущие границы).
      // v0.70: и под заметку-отчёт — она часть результата зоны.
      zones = zones.map((z) => {
        if (z.id !== zoneId) return z;
        const grown = growZoneToFit(z, { ...state, atoms, bonds, zones, ghosts });
        let right = grown.x + grown.width;
        let bottom = grown.y + grown.height;
        for (const id of productAtomIds) {
          const p = atoms[id].position;
          right = Math.max(right, p.x + 40);
          bottom = Math.max(bottom, p.y + 40);
        }
        right = Math.max(right, note.x + note.width);
        bottom = Math.max(bottom, note.y + note.height + 8);
        return { ...grown, width: right - grown.x, height: bottom - grown.y };
      });
    }
  }

  return { patch: { atoms, bonds, zones, ghosts, notes, reactionOutcome: result }, result };
}

/** FR-13 (v0.23): возврат возможен, пока продукты запуска целы. */
export function canRevertZoneState(state: LabState, zoneId: string): boolean {
  const ghost = state.ghosts[zoneId];
  if (!ghost) return false;
  return ghost.productAtomIds.every((id) => id in state.atoms);
}

export interface DecomposableGroup {
  molecules: MoleculeView[];
  need: number;
  batches: number;
  reaction: Reaction;
}

/** Группы продуктов в области результата, раскладываемые по FR-39. */
export function decomposableResultGroups(state: LabState, zone: ReactionZone): DecomposableGroup[] {
  const resultIds = new Set(moleculeIdsInRect(state, zoneResultRect(zone)));
  const views = deriveMolecules(state).filter((m) => resultIds.has(m.id) && m.substance);
  const bySubstance = new Map<string, MoleculeView[]>();
  for (const view of views) {
    const substanceId = view.substance!.id;
    bySubstance.set(substanceId, [...(bySubstance.get(substanceId) ?? []), view]);
  }
  const groups: DecomposableGroup[] = [];
  for (const [substanceId, molecules] of bySubstance) {
    const reaction = findProductionReaction(substanceId);
    if (!reaction) continue;
    const need = reaction.products[substanceId];
    const batches = Math.floor(molecules.length / need);
    if (batches > 0) groups.push({ molecules, need, batches, reaction });
  }
  return groups;
}

/**
 * FR-13 (v0.23): откат запуска — продукты убираются,
 * призраки реагентов возвращаются активными молекулами.
 */
export function revertReactionPatch(state: LabState, zoneId: string): Patch | null {
  if (!canRevertZoneState(state, zoneId)) return null;
  const ghost = state.ghosts[zoneId];

  const productAtomIds = new Set(ghost.productAtomIds);
  const components = connectedComponents(state.atoms, state.bonds).filter((c) =>
    c.atomIds.some((id) => productAtomIds.has(id)),
  );
  const atoms = { ...state.atoms };
  const bonds = { ...state.bonds };
  for (const component of components) {
    for (const atomId of component.atomIds) delete atoms[atomId];
    for (const bondId of component.bondIds) delete bonds[bondId];
  }
  Object.assign(atoms, ghost.atoms);
  Object.assign(bonds, ghost.bonds);

  const ghosts = { ...state.ghosts };
  delete ghosts[zoneId];
  return { atoms, bonds, ghosts };
}

/**
 * FR-13 (v0.24): универсальный возврат — откат призраков запуска,
 * иначе разложение продуктов области результата в область входа (FR-39,
 * пакетами коэффициентного количества; остаток остаётся).
 */
export function revertZonePatch(state: LabState, zoneId: string): Patch | null {
  const revert = revertReactionPatch(state, zoneId);
  if (revert) return revert;
  const zone = state.zones.find((z) => z.id === zoneId);
  if (!zone) return null;
  const groups = decomposableResultGroups(state, zone);
  if (groups.length === 0) return null;

  const atoms = { ...state.atoms };
  const bonds = { ...state.bonds };
  const reactantSpawns: string[] = [];
  for (const group of groups) {
    const consumeIds = new Set(
      group.molecules.slice(0, group.batches * group.need).map((m) => m.id),
    );
    const components = connectedComponents(atoms, bonds).filter((c) => consumeIds.has(c.id));
    for (const component of components) {
      for (const atomId of component.atomIds) delete atoms[atomId];
      for (const bondId of component.bondIds) delete bonds[bondId];
    }
    for (let batch = 0; batch < group.batches; batch++) {
      for (const [substanceId, coeff] of Object.entries(group.reaction.reactants)) {
        for (let i = 0; i < coeff; i++) reactantSpawns.push(substanceId);
      }
    }
  }

  // Реагенты размещаются в области входа зоны.
  // FR-48 (v0.87): по bbox, без наложений на стоящие в области объекты;
  // собственный rect зоны исключается — реагенты размещаются ВНУТРИ неё.
  const input = zoneInputRect(zone);
  const inputRect = { x: input.x, y: input.y, width: input.width, height: input.height };
  const containsInput = (rect: Rect): boolean =>
    rect.x <= inputRect.x &&
    rect.y <= inputRect.y &&
    rect.x + rect.width >= inputRect.x + inputRect.width &&
    rect.y + rect.height >= inputRect.y + inputRect.height;
  const occupied = occupiedRects({ ...state, atoms, bonds }).filter(
    (rect) => rectsOverlap(rect, inputRect) && !containsInput(rect),
  );
  const rects = placeRects(
    reactantSpawns.map(() => ({
      width: SUBSTANCE_PLACEMENT_WIDTH / 2,
      height: SUBSTANCE_PLACEMENT_HEIGHT / 2,
    })),
    occupied,
    Math.max(80, input.width - 40),
    { x: input.x + 20, y: input.y + 20 },
  );
  const reactantAtomIds: string[] = [];
  reactantSpawns.forEach((substanceId, i) => {
    const anchor = {
      x: rects[i].x + SUBSTANCE_PLACEMENT_WIDTH / 4,
      y: rects[i].y + SUBSTANCE_PLACEMENT_HEIGHT / 4,
    };
    const built = buildMoleculeFromSubstance(substanceId, anchor, newId);
    // Центроид молекулы — точно в якорь раскладки: строитель раскладывает
    // дерево со смещением, а принадлежность области определяется по центроиду.
    const cx = built.atoms.reduce((s, a) => s + a.position.x, 0) / built.atoms.length;
    const cy = built.atoms.reduce((s, a) => s + a.position.y, 0) / built.atoms.length;
    const dx = anchor.x - cx;
    const dy = anchor.y - cy;
    for (const atom of built.atoms) {
      atoms[atom.id] = {
        ...atom,
        position: { x: atom.position.x + dx, y: atom.position.y + dy },
      };
      reactantAtomIds.push(atom.id);
    }
    for (const bond of built.bonds) bonds[bond.id] = bond;
  });

  // Зона подрастает под реагенты (включая вышедшие за текущие границы).
  const zones = state.zones.map((z) => {
    if (z.id !== zoneId) return z;
    const grown = growZoneToFit(z, { ...state, atoms, bonds });
    let right = grown.x + grown.width;
    let bottom = grown.y + grown.height;
    for (const id of reactantAtomIds) {
      const p = atoms[id].position;
      right = Math.max(right, p.x + 40);
      bottom = Math.max(bottom, p.y + 40);
    }
    return { ...grown, width: right - grown.x, height: bottom - grown.y };
  });
  return { atoms, bonds, zones, lastRejection: null };
}

/**
 * FR-39: «Разложить на реагенты» — обращение библиотечной реакции,
 * в которой вещество — продукт. Раскладывается коэффициентное количество
 * молекул; реагенты появляются рядком на месте разложенных.
 */
export function decomposeMoleculePatch(
  state: LabState,
  moleculeId: string,
): { result: DecomposeResult; patch?: Patch } {
  const views = deriveMolecules(state);
  const view = views.find((m) => m.id === moleculeId);
  const substance = view?.substance;
  if (!substance) return { result: { ok: false, reason: 'no-reaction' } };

  const reaction = findProductionReaction(substance.id);
  if (!reaction) return { result: { ok: false, reason: 'no-reaction' } };

  const need = reaction.products[substance.id];
  const available = views.filter((m) => m.substance?.id === substance.id);
  if (available.length < need) {
    return { result: { ok: false, reason: 'not-enough', need, have: available.length } };
  }

  // Целевая молекула — первая среди разлагаемых.
  const consumed = [view, ...available.filter((m) => m.id !== moleculeId)].slice(0, need);
  const consumedIds = new Set(consumed.map((m) => m.id));
  const components = connectedComponents(state.atoms, state.bonds).filter((c) =>
    consumedIds.has(c.id),
  );
  const anchor = (() => {
    const points = components.flatMap((c) => c.atomIds.map((id) => state.atoms[id].position));
    return {
      x: points.reduce((s, p) => s + p.x, 0) / points.length,
      y: points.reduce((s, p) => s + p.y, 0) / points.length,
    };
  })();

  const atoms = { ...state.atoms };
  const bonds = { ...state.bonds };
  for (const component of components) {
    for (const atomId of component.atomIds) delete atoms[atomId];
    for (const bondId of component.bondIds) delete bonds[bondId];
  }

  const reactantIds = Object.entries(reaction.reactants).flatMap(([id, coeff]) =>
    Array.from({ length: coeff }, () => id),
  );
  // FR-48 (v0.87): реагенты — по bbox вокруг якоря, без наложений.
  const occupied = occupiedRects({ ...state, atoms, bonds });
  const rects = placeRects(
    reactantIds.map(() => ({
      width: SUBSTANCE_PLACEMENT_WIDTH,
      height: SUBSTANCE_PLACEMENT_HEIGHT,
    })),
    occupied,
    480,
    {
      x: anchor.x - 100,
      y: anchor.y,
    },
  );
  reactantIds.forEach((substanceId, i) => {
    const built = buildMoleculeFromSubstance(
      substanceId,
      {
        x: rects[i].x + SUBSTANCE_PLACEMENT_WIDTH / 2,
        y: rects[i].y + SUBSTANCE_PLACEMENT_HEIGHT / 2,
      },
      newId,
    );
    for (const atom of built.atoms) atoms[atom.id] = atom;
    for (const bond of built.bonds) bonds[bond.id] = bond;
  });

  return {
    result: { ok: true, reactionId: reaction.id },
    patch: { atoms, bonds, lastRejection: null },
  };
}
