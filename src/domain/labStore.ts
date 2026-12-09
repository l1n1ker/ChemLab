// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import type { BuilderState, ParticleKind } from './atomBuilder';
import { buildMoleculeFromSubstance } from './builder';
import { countElements, hillFormula, massFractions, molarMass } from './chemistry';
import type { Reaction } from './data/reactions';
import { newId } from './ids';
import {
  buildAtomPatch,
  builderAddPatch,
  createBuilder,
  dismantleAtomPatch,
  moveBuilderPatch,
  removeBuilderPatch,
} from './lab/builders';
import {
  createNote,
  moveNotePatch,
  removeNotePatch,
  resizeNotePatch,
  updateNoteTextPatch,
} from './lab/notes';
import {
  createZone,
  moveZonePatch,
  removeZonePatch,
  renameZonePatch,
  resizeZonePatch,
} from './lab/zones';
import { findCatalogMatch } from './matching';
import { connectedComponents } from './moleculeGraph';
import { oxidationStatesByElement } from './oxidation';
import { placeCart } from './placement';
import {
  findProductionReaction,
  formatReactionNote,
  planRun,
  type RunResult,
} from './reactionEngine';
import type { AtomInstance, Bond, BondKind, BondOrder, MoleculeView, Vec2 } from './types';
import { type BondRejection, checkBond, checkBondUpdate } from './validation';
import {
  parseWorkspace,
  serializeWorkspace,
  type TextNote,
  type WorkspaceFile,
  type WorkspaceSettings,
} from './workspaceFile';

/** Результат обратного разложения (FR-39). */
export type DecomposeResult =
  | { ok: true; reactionId: string }
  | { ok: false; reason: 'no-reaction' | 'not-enough'; need?: number; have?: number };

/**
 * LabStore — единственная точка входа UI в Domain Core (SPEC.md, раздел 9):
 * UI отправляет команды и подписывается на состояние; химия не покидает домен.
 */

export interface LabState {
  atoms: Record<string, AtomInstance>;
  bonds: Record<string, Bond>;
  /** Id выбранной молекулы (стабильный id компоненты). */
  selectedMoleculeId: string | null;
  /** Последний отказ валидации для показа в UI (FR-5). */
  lastRejection: BondRejection | null;
  /** Исход последнего запуска реакции (FR-13…16). */
  reactionOutcome: RunResult | null;
  /** Зоны-явления (FR-13, v0.22): по умолчанию на столе зон нет. */
  zones: ReactionZone[];
  /** Призраки израсходованных реагентов по зонам (FR-13, v0.23). */
  ghosts: Record<string, GhostRecord>;
  /** Текстовые карточки на столе (FR-35, [M3]). */
  notes: TextNote[];
  /** Зоны сборки атома из частиц (FR-44, v0.61). */
  builders: BuilderState[];
  /** FR-47 (v0.85): 1, если доступна отмена последнего деструктивного действия. */
  undoDepth: number;
}

export type CommandResult = { ok: true } | { ok: false; rejection: BondRejection };

/** Прямоугольник на столе (зона реакции или её часть). */
export interface ReactionZoneRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Зона-явление (FR-13, v0.22): карточка с названием, входом и результатом. */
export interface ReactionZone extends ReactionZoneRect {
  id: string;
  /** Пользовательское название; пустая строка — показывается дефолт. */
  title: string;
}

/** Призраки израсходованных реагентов запуска (FR-13, v0.23). */
export interface GhostRecord {
  atoms: Record<string, AtomInstance>;
  bonds: Record<string, Bond>;
  /** Атомы продуктов этого запуска — возврат возможен, пока они целы. */
  productAtomIds: string[];
}

export const ZONE_DEFAULT_WIDTH = 480;
export const ZONE_DEFAULT_HEIGHT = 260;
export const ZONE_MIN_WIDTH = 320;
export const ZONE_MIN_HEIGHT = 200;

/** Высота заголовка зоны; под ним — области входа (слева) и результата (справа). */
export const ZONE_HEADER_HEIGHT = 32;

/** Область входа зоны (левая половина под заголовком). */
export function zoneInputRect(zone: ReactionZoneRect): ReactionZoneRect {
  return {
    x: zone.x,
    y: zone.y + ZONE_HEADER_HEIGHT,
    width: zone.width / 2,
    height: zone.height - ZONE_HEADER_HEIGHT,
  };
}

/** Область результата зоны (правая половина под заголовком). */
export function zoneResultRect(zone: ReactionZoneRect): ReactionZoneRect {
  return {
    x: zone.x + zone.width / 2,
    y: zone.y + ZONE_HEADER_HEIGHT,
    width: zone.width / 2,
    height: zone.height - ZONE_HEADER_HEIGHT,
  };
}

function centroidInRect(points: Vec2[], rect: ReactionZoneRect): boolean {
  const cx = points.reduce((s, p) => s + p.x, 0) / points.length;
  const cy = points.reduce((s, p) => s + p.y, 0) / points.length;
  return cx >= rect.x && cx <= rect.x + rect.width && cy >= rect.y && cy <= rect.y + rect.height;
}

/** Id молекул (компонент), чей центроид внутри прямоугольника. */
export function moleculeIdsInRect(state: LabState, rect: ReactionZoneRect): string[] {
  return connectedComponents(state.atoms, state.bonds)
    .filter((c) =>
      centroidInRect(
        c.atomIds.map((id) => state.atoms[id].position),
        rect,
      ),
    )
    .map((c) => c.id);
}

/** FR-13 (v0.23): зона растёт вниз/вправо, чтобы вместить содержимое (сама не уменьшается). */
export function growZoneToFit(zone: ReactionZone, state: LabState): ReactionZone {
  const padding = 40;
  let right = zone.x + zone.width;
  let bottom = zone.y + zone.height;
  let changed = false;
  for (const component of connectedComponents(state.atoms, state.bonds)) {
    const points = component.atomIds.map((id) => state.atoms[id].position);
    if (!centroidInRect(points, zone)) continue;
    for (const p of points) {
      if (p.x + padding > right) {
        right = p.x + padding;
        changed = true;
      }
      if (p.y + padding > bottom) {
        bottom = p.y + padding;
        changed = true;
      }
    }
  }
  return changed ? { ...zone, width: right - zone.x, height: bottom - zone.y } : zone;
}

type Listener = () => void;

export class LabStore {
  private state: LabState = {
    atoms: {},
    bonds: {},
    selectedMoleculeId: null,
    lastRejection: null,
    reactionOutcome: null,
    zones: [],
    ghosts: {},
    notes: [],
    builders: [],
    undoDepth: 0,
  };
  private listeners = new Set<Listener>();

  /**
   * FR-47 (v0.85): снапшот состояния перед последним деструктивным действием
   * (глубина 1). Не сериализуется: serializeWorkspace берёт поля по списку.
   */
  private undoSnapshot: LabState | null = null;

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = (): LabState => this.state;

  private setState(next: LabState): void {
    this.state = next;
    for (const listener of this.listeners) listener();
  }

  /** Деструктивное действие (FR-47): перед мутацией сохраняем снапшот. */
  private setStateDestructive(next: LabState): void {
    // Глубокая копия (review #2): состояние обновляется иммутабельно, но копия
    // страхует от будущих мутаций по месту — undo не может вернуть «протухшее»
    // вложенное состояние. Глубина 1, объём состояния мал — копия дешёвая.
    this.undoSnapshot = structuredClone(this.state);
    this.setState({ ...next, undoDepth: 1 });
  }

  /** FR-47 (v0.85): отмена последнего деструктивного действия (глубина 1). */
  undo(): void {
    if (!this.undoSnapshot) return;
    const snapshot = this.undoSnapshot;
    this.undoSnapshot = null;
    this.setState({ ...snapshot, undoDepth: 0 });
  }

  /** FR-1: атом из магазина на стол; магазин неисчерпаем. */
  addAtom(element: string, position: Vec2): string {
    const atom: AtomInstance = { id: newId(), element, position };
    this.setState({
      ...this.state,
      atoms: { ...this.state.atoms, [atom.id]: atom },
      lastRejection: null,
    });
    return atom.id;
  }

  /** FR-2: готовое вещество из магазина на стол как целая молекула. */
  addSubstance(substanceId: string, position: Vec2): void {
    const { atoms, bonds } = buildMoleculeFromSubstance(substanceId, position, newId);
    const atomsRecord = { ...this.state.atoms };
    for (const atom of atoms) atomsRecord[atom.id] = atom;
    const bondsRecord = { ...this.state.bonds };
    for (const bond of bonds) bondsRecord[bond.id] = bond;
    this.setState({ ...this.state, atoms: atomsRecord, bonds: bondsRecord, lastRejection: null });
  }

  /** FR-13 (v0.22): добавить зону-явление; новые зоны каскадом вниз. */
  addZone(origin: Vec2 = { x: 40, y: 380 }): string {
    const zone = createZone(this.state.zones, origin);
    this.setState({ ...this.state, zones: [...this.state.zones, zone] });
    return zone.id;
  }

  /** FR-44 (v0.61): добавить зону сборки атома. */
  addBuilder(origin: Vec2 = { x: 40, y: 380 }): string {
    const builder = createBuilder(this.state.builders, origin);
    this.setState({ ...this.state, builders: [...this.state.builders, builder] });
    return builder.id;
  }

  /** FR-44: удалить зону сборки (частицы пропадают вместе с ней). */
  removeBuilder(builderId: string): void {
    this.setStateDestructive({ ...this.state, ...removeBuilderPatch(this.state, builderId) });
  }

  /** FR-44: перенос зоны сборки за заголовок. */
  moveBuilderBy(builderId: string, delta: Vec2): void {
    this.setState({ ...this.state, ...moveBuilderPatch(this.state, builderId, delta) });
  }

  /** FR-44: изменить счётчик частиц (клик +/- в зоне или вынос из «Реактивов»). */
  builderAdd(builderId: string, kind: ParticleKind, delta: number): void {
    this.setState({ ...this.state, ...builderAddPatch(this.state, builderId, kind, delta) });
  }

  /** FR-44: «Собрать» — атом с зарядом появляется рядом с зоной. */
  buildAtom(builderId: string): string | null {
    const result = buildAtomPatch(this.state, builderId);
    if (!result) return null;
    this.setState({ ...this.state, ...result.patch });
    return result.atomId;
  }

  /** FR-44: «Разобрать» — атом внутри зоны сборки возвращается частицами. */
  dismantleAtom(atomId: string, builderId: string): boolean {
    const patch = dismantleAtomPatch(this.state, atomId, builderId);
    if (!patch) return false;
    this.setState({ ...this.state, ...patch });
    return true;
  }

  /** FR-13 (v0.22): удалить зону; содержимое остаётся, призраки возвращаются активными (v0.23). */
  removeZone(zoneId: string): void {
    this.setStateDestructive({ ...this.state, ...removeZonePatch(this.state, zoneId) });
  }

  /** FR-13 (v0.22): пользовательское название зоны. */
  renameZone(zoneId: string, title: string): void {
    this.setState({ ...this.state, ...renameZonePatch(this.state, zoneId, title) });
  }

  /** FR-13 (v0.22): перемещение зоны вместе со всем содержимым. */
  moveZoneBy(zoneId: string, delta: Vec2): void {
    const patch = moveZonePatch(this.state, zoneId, delta);
    if (patch) this.setState({ ...this.state, ...patch });
  }

  /** FR-13 (v0.22): изменение размера зоны. */
  resizeZone(zoneId: string, width: number, height: number): void {
    this.setState({ ...this.state, ...resizeZonePatch(this.state, zoneId, width, height) });
  }

  /** Перемещение атома вместе со всей его молекулой (связная группа — единый объект, 4.2). */
  moveMoleculeOf(atomId: string, delta: Vec2): void {
    const component = connectedComponents(this.state.atoms, this.state.bonds).find((c) =>
      c.atomIds.includes(atomId),
    );
    if (!component) return;
    const atoms = { ...this.state.atoms };
    for (const id of component.atomIds) {
      const atom = atoms[id];
      atoms[id] = {
        ...atom,
        position: { x: atom.position.x + delta.x, y: atom.position.y + delta.y },
      };
    }
    // FR-13 (v0.23): зоны подрастают под сдвинутое содержимое.
    const zones = this.state.zones.map((z) => growZoneToFit(z, { ...this.state, atoms }));
    this.setState({ ...this.state, atoms, zones });
  }

  /**
   * FR-4/FR-5: создание связи с выбором кратности или типа «ионная» (DR-4);
   * при нарушении валентности — отказ с типизированной причиной.
   * DR-3: повторная ковалентная связь той же пары повышает кратность существующей.
   */
  createBond(
    aId: string,
    bId: string,
    order: BondOrder,
    kind: BondKind = 'covalent',
  ): CommandResult {
    const check = checkBond(this.state.atoms, this.state.bonds, aId, bId, order, kind);
    if (!check.ok) {
      this.setState({ ...this.state, lastRejection: check.rejection });
      return { ok: false, rejection: check.rejection };
    }

    let bonds: Record<string, Bond>;
    if (check.existingBond) {
      const existing = check.existingBond;
      bonds = {
        ...this.state.bonds,
        [existing.id]: { ...existing, order: (existing.order + order) as BondOrder },
      };
    } else {
      const bond: Bond = { id: newId(), atomIds: [aId, bId], order, kind };
      bonds = { ...this.state.bonds, [bond.id]: bond };
    }
    this.setState({ ...this.state, bonds, lastRejection: null });
    return { ok: true };
  }

  /** FR-7 (v0.11): смена кратности/типа существующей связи из контекстного меню. */
  changeBond(bondId: string, order: BondOrder, kind: BondKind): CommandResult {
    const check = checkBondUpdate(this.state.atoms, this.state.bonds, bondId, order, kind);
    if (!check.ok) {
      this.setState({ ...this.state, lastRejection: check.rejection });
      return { ok: false, rejection: check.rejection };
    }
    const bond = this.state.bonds[bondId];
    const updated: Bond = { ...bond, order: kind === 'ionic' ? 1 : order, kind };
    this.setState({
      ...this.state,
      bonds: { ...this.state.bonds, [bondId]: updated },
      lastRejection: null,
    });
    return { ok: true };
  }

  /**
   * FR-13…17: запуск реакции. Продукты размещаются как реальные молекулы
   * рядком в области результата зоны, избыток остаётся. Исход — state.reactionOutcome
   * (только ошибки показываются уведомлением, FR-16). v0.70: успешный запуск
   * дополнительно оформляется текстовой карточкой-отчётом (FR-15) под продуктами.
   * v0.23: израсходованные реагенты не удаляются, а становятся призраками зоны
   * (видно, что ушло в реакцию); возврат — revertReaction. Зона подрастает под продукты.
   */
  runReaction(
    moleculeIds: string[],
    area: { origin: Vec2; width: number },
    zoneId?: string,
  ): RunResult {
    const molecules = deriveMolecules(this.state).filter((m) => moleculeIds.includes(m.id));
    const result = planRun(
      molecules.map((m) => ({ id: m.id, substanceId: m.substance?.id ?? null })),
    );

    let { atoms, bonds, zones, notes } = this.state;
    let ghosts = this.state.ghosts;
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
      const occupied = Object.values(atoms).map((a) => a.position);
      const positions = placeCart(
        result.productSubstanceIds.map(() => ({ width: 200 })),
        occupied,
        area.width,
        area.origin,
      );
      const productAtomIds: string[] = [];
      result.productSubstanceIds.forEach((substanceId, i) => {
        const built = buildMoleculeFromSubstance(substanceId, positions[i], newId);
        for (const atom of built.atoms) {
          atoms[atom.id] = atom;
          productAtomIds.push(atom.id);
        }
        for (const bond of built.bonds) bonds[bond.id] = bond;
      });

      // FR-15 (v0.70): отчёт — текстовая карточка-журнал под строкой продуктов.
      const noteText = formatReactionNote(result.report);
      const noteLineCount = noteText.split('\n').length;
      const noteBottom = Math.max(...positions.map((p) => p.y), area.origin.y) + 140;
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
          const grown = growZoneToFit(z, { ...this.state, atoms, bonds, zones, ghosts });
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

    this.setState({ ...this.state, atoms, bonds, zones, ghosts, notes, reactionOutcome: result });
    return result;
  }

  /** FR-13 (v0.23): возврат возможен, пока продукты запуска целы. */
  canRevertZone(zoneId: string): boolean {
    const ghost = this.state.ghosts[zoneId];
    if (!ghost) return false;
    return ghost.productAtomIds.every((id) => id in this.state.atoms);
  }

  /**
   * FR-13 (v0.24): возврат зоны в реагенты доступен, если есть откат
   * призраков или раскладываемые продукты в области результата.
   */
  canRevertZoneAction(zoneId: string): boolean {
    if (this.canRevertZone(zoneId)) return true;
    const zone = this.state.zones.find((z) => z.id === zoneId);
    if (!zone) return false;
    return this.decomposableResultGroups(zone).length > 0;
  }

  /**
   * FR-13 (v0.24): универсальный возврат — откат призраков запуска,
   * иначе разложение продуктов области результата в область входа (FR-39,
   * пакетами коэффициентного количества; остаток остаётся).
   */
  revertZone(zoneId: string): boolean {
    if (this.canRevertZone(zoneId)) return this.revertReaction(zoneId);
    const zone = this.state.zones.find((z) => z.id === zoneId);
    if (!zone) return false;
    const groups = this.decomposableResultGroups(zone);
    if (groups.length === 0) return false;

    const atoms = { ...this.state.atoms };
    const bonds = { ...this.state.bonds };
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
    const input = zoneInputRect(zone);
    const occupied = Object.values(atoms).map((a) => a.position);
    const positions = placeCart(
      reactantSpawns.map(() => ({ width: 120 })),
      occupied,
      Math.max(80, input.width - 40),
      { x: input.x + 20, y: input.y + 20 },
    );
    const reactantAtomIds: string[] = [];
    reactantSpawns.forEach((substanceId, i) => {
      const built = buildMoleculeFromSubstance(substanceId, positions[i], newId);
      // Центроид молекулы — точно в якорь раскладки: строитель раскладывает
      // дерево со смещением, а принадлежность области определяется по центроиду.
      const cx = built.atoms.reduce((s, a) => s + a.position.x, 0) / built.atoms.length;
      const cy = built.atoms.reduce((s, a) => s + a.position.y, 0) / built.atoms.length;
      const dx = positions[i].x - cx;
      const dy = positions[i].y - cy;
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
    const zones = this.state.zones.map((z) => {
      if (z.id !== zoneId) return z;
      const grown = growZoneToFit(z, { ...this.state, atoms, bonds });
      let right = grown.x + grown.width;
      let bottom = grown.y + grown.height;
      for (const id of reactantAtomIds) {
        const p = atoms[id].position;
        right = Math.max(right, p.x + 40);
        bottom = Math.max(bottom, p.y + 40);
      }
      return { ...grown, width: right - grown.x, height: bottom - grown.y };
    });
    this.setState({ ...this.state, atoms, bonds, zones, lastRejection: null });
    return true;
  }

  /** Группы продуктов в области результата, раскладываемые по FR-39. */
  private decomposableResultGroups(
    zone: ReactionZone,
  ): { molecules: MoleculeView[]; need: number; batches: number; reaction: Reaction }[] {
    const resultIds = new Set(moleculeIdsInRect(this.state, zoneResultRect(zone)));
    const views = deriveMolecules(this.state).filter((m) => resultIds.has(m.id) && m.substance);
    const bySubstance = new Map<string, MoleculeView[]>();
    for (const view of views) {
      const substanceId = view.substance!.id;
      bySubstance.set(substanceId, [...(bySubstance.get(substanceId) ?? []), view]);
    }
    const groups: {
      molecules: MoleculeView[];
      need: number;
      batches: number;
      reaction: Reaction;
    }[] = [];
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
  revertReaction(zoneId: string): boolean {
    if (!this.canRevertZone(zoneId)) return false;
    const ghost = this.state.ghosts[zoneId];

    const productAtomIds = new Set(ghost.productAtomIds);
    const components = connectedComponents(this.state.atoms, this.state.bonds).filter((c) =>
      c.atomIds.some((id) => productAtomIds.has(id)),
    );
    const atoms = { ...this.state.atoms };
    const bonds = { ...this.state.bonds };
    for (const component of components) {
      for (const atomId of component.atomIds) delete atoms[atomId];
      for (const bondId of component.bondIds) delete bonds[bondId];
    }
    Object.assign(atoms, ghost.atoms);
    Object.assign(bonds, ghost.bonds);

    const ghosts = { ...this.state.ghosts };
    delete ghosts[zoneId];
    this.setState({ ...this.state, atoms, bonds, ghosts });
    return true;
  }

  /**
   * FR-23: экспорт стола в файл рабочего пространства (JSON).
   * Призраки и производные данные не сериализуются.
   */
  exportState(settings: WorkspaceSettings = {}): string {
    return JSON.stringify(serializeWorkspace(this.state, settings));
  }

  /**
   * FR-23: загрузка файла рабочего пространства; стол заменяется содержимым
   * файла. При невалидном файле состояние не меняется, возвращается false.
   */
  importState(json: string): boolean {
    const parsed = parseWorkspace(json);
    if (!parsed.ok) return false;
    // Загрузка файла заменяет стол — история отмены сбрасывается (FR-47).
    this.undoSnapshot = null;
    this.setState({
      atoms: parsed.file.atoms,
      bonds: parsed.file.bonds,
      zones: parsed.file.zones,
      ghosts: {},
      notes: parsed.file.notes,
      builders: parsed.file.builders ?? [],
      selectedMoleculeId: null,
      lastRejection: null,
      reactionOutcome: null,
      undoDepth: 0,
    });
    return true;
  }

  /**
   * FR-36 (v0.53): задание добавляется к столу, а не заменяет его —
   * несколько заданий могут сосуществовать в одной рабочей области.
   * ID всех объектов перемапливаются (повторный старт одного задания
   * не конфликтует с предыдущим); содержимое сдвигается на offset —
   * App передаёт смещение в текущую видимую область.
   */
  mergeWorkspace(file: WorkspaceFile, offset: Vec2): void {
    const atomIdMap = new Map<string, string>();
    const atoms = { ...this.state.atoms };
    for (const [oldId, atom] of Object.entries(file.atoms)) {
      const id = newId();
      atomIdMap.set(oldId, id);
      atoms[id] = {
        ...atom,
        id,
        position: { x: atom.position.x + offset.x, y: atom.position.y + offset.y },
      };
    }
    const bonds = { ...this.state.bonds };
    for (const bond of Object.values(file.bonds)) {
      const id = newId();
      bonds[id] = {
        ...bond,
        id,
        atomIds: [
          atomIdMap.get(bond.atomIds[0]) ?? bond.atomIds[0],
          atomIdMap.get(bond.atomIds[1]) ?? bond.atomIds[1],
        ],
      };
    }
    const zones = [
      ...this.state.zones,
      ...file.zones.map((zone) => ({
        ...zone,
        id: newId(),
        x: zone.x + offset.x,
        y: zone.y + offset.y,
      })),
    ];
    const notes = [
      ...this.state.notes,
      ...file.notes.map((note) => ({
        ...note,
        id: newId(),
        x: note.x + offset.x,
        y: note.y + offset.y,
      })),
    ];
    const builders = [
      ...this.state.builders,
      ...(file.builders ?? []).map((builder) => ({
        ...builder,
        id: newId(),
        x: builder.x + offset.x,
        y: builder.y + offset.y,
      })),
    ];
    this.setState({ ...this.state, atoms, bonds, zones, notes, builders });
  }

  clearReactionOutcome(): void {
    if (this.state.reactionOutcome === null) return;
    this.setState({ ...this.state, reactionOutcome: null });
  }

  /**
   * FR-1 (v0.27): удаление атома вместе с его связями —
   * молекула распадается/сокращается, свойства пересчитываются.
   */
  removeAtom(atomId: string): void {
    if (!this.state.atoms[atomId]) return;
    const atoms = { ...this.state.atoms };
    const bonds = { ...this.state.bonds };
    delete atoms[atomId];
    for (const [bondId, bond] of Object.entries(bonds)) {
      if (bond.atomIds.includes(atomId)) delete bonds[bondId];
    }
    this.setStateDestructive({ ...this.state, atoms, bonds, lastRejection: null });
  }

  /** FR-34 (v0.27): удаление молекулы со стола целиком. */
  removeMolecule(moleculeId: string): void {
    const component = connectedComponents(this.state.atoms, this.state.bonds).find(
      (c) => c.id === moleculeId,
    );
    if (!component) return;
    const atoms = { ...this.state.atoms };
    const bonds = { ...this.state.bonds };
    for (const atomId of component.atomIds) delete atoms[atomId];
    for (const bondId of component.bondIds) delete bonds[bondId];
    this.setStateDestructive({ ...this.state, atoms, bonds, lastRejection: null });
  }

  /** FR-34 (v0.12): копия молекулы на столе — структурный дубликат со сдвигом. */
  cloneMolecule(moleculeId: string, offset: Vec2 = { x: 70, y: 50 }): void {
    const component = connectedComponents(this.state.atoms, this.state.bonds).find(
      (c) => c.id === moleculeId,
    );
    if (!component) return;

    const idMap = new Map<string, string>();
    const atoms = { ...this.state.atoms };
    for (const atomId of component.atomIds) {
      const source = this.state.atoms[atomId];
      const id = newId();
      idMap.set(atomId, id);
      atoms[id] = {
        id,
        element: source.element,
        position: { x: source.position.x + offset.x, y: source.position.y + offset.y },
      };
    }
    const bonds = { ...this.state.bonds };
    for (const bondId of component.bondIds) {
      const source = this.state.bonds[bondId];
      const id = newId();
      bonds[id] = {
        id,
        atomIds: [idMap.get(source.atomIds[0])!, idMap.get(source.atomIds[1])!],
        order: source.order,
        kind: source.kind,
      };
    }
    this.setState({ ...this.state, atoms, bonds, lastRejection: null });
  }

  /** FR-7: разрыв связи; молекула распадается на независимые части. */
  breakBond(bondId: string): void {
    if (!this.state.bonds[bondId]) return;
    const bonds = { ...this.state.bonds };
    delete bonds[bondId];
    this.setStateDestructive({ ...this.state, bonds, lastRejection: null });
  }

  /** FR-34 (приём FR-27): разобрать молекулу на атомы — удалить все её связи. */
  dismantleMolecule(moleculeId: string): void {
    const component = connectedComponents(this.state.atoms, this.state.bonds).find(
      (c) => c.id === moleculeId,
    );
    if (!component) return;
    const bonds = { ...this.state.bonds };
    for (const id of component.bondIds) delete bonds[id];
    this.setState({ ...this.state, bonds, lastRejection: null });
  }

  /**
   * FR-39: «Разложить на реагенты» — обращение библиотечной реакции,
   * в которой вещество — продукт. Раскладывается коэффициентное количество
   * молекул; реагенты появляются рядком на месте разложенных.
   */
  decomposeMolecule(moleculeId: string): DecomposeResult {
    const views = deriveMolecules(this.state);
    const view = views.find((m) => m.id === moleculeId);
    const substance = view?.substance;
    if (!substance) return { ok: false, reason: 'no-reaction' };

    const reaction = findProductionReaction(substance.id);
    if (!reaction) return { ok: false, reason: 'no-reaction' };

    const need = reaction.products[substance.id];
    const available = views.filter((m) => m.substance?.id === substance.id);
    if (available.length < need) {
      return { ok: false, reason: 'not-enough', need, have: available.length };
    }

    // Целевая молекула — первая среди разлагаемых.
    const consumed = [view, ...available.filter((m) => m.id !== moleculeId)].slice(0, need);
    const consumedIds = new Set(consumed.map((m) => m.id));
    const components = connectedComponents(this.state.atoms, this.state.bonds).filter((c) =>
      consumedIds.has(c.id),
    );
    const anchor = (() => {
      const points = components.flatMap((c) =>
        c.atomIds.map((id) => this.state.atoms[id].position),
      );
      return {
        x: points.reduce((s, p) => s + p.x, 0) / points.length,
        y: points.reduce((s, p) => s + p.y, 0) / points.length,
      };
    })();

    const atoms = { ...this.state.atoms };
    const bonds = { ...this.state.bonds };
    for (const component of components) {
      for (const atomId of component.atomIds) delete atoms[atomId];
      for (const bondId of component.bondIds) delete bonds[bondId];
    }

    const reactantIds = Object.entries(reaction.reactants).flatMap(([id, coeff]) =>
      Array.from({ length: coeff }, () => id),
    );
    const occupied = Object.values(atoms).map((a) => a.position);
    const positions = placeCart(
      reactantIds.map(() => ({ width: 200 })),
      occupied,
      480,
      { x: anchor.x - 100, y: anchor.y },
    );
    reactantIds.forEach((substanceId, i) => {
      const built = buildMoleculeFromSubstance(substanceId, positions[i], newId);
      for (const atom of built.atoms) atoms[atom.id] = atom;
      for (const bond of built.bonds) bonds[bond.id] = bond;
    });

    this.setState({ ...this.state, atoms, bonds, lastRejection: null });
    return { ok: true, reactionId: reaction.id };
  }

  /** FR-13 (v0.23): копия зоны целиком — с названием и дубликатами содержимого. */
  cloneZone(zoneId: string): string | null {
    const zone = this.state.zones.find((z) => z.id === zoneId);
    if (!zone) return null;
    const offset = { x: 40, y: 40 };
    const clone: ReactionZone = {
      ...zone,
      id: newId(),
      x: zone.x + offset.x,
      y: zone.y + offset.y,
    };
    this.setState({ ...this.state, zones: [...this.state.zones, clone] });
    const inside = moleculeIdsInRect(this.state, zone);
    for (const moleculeId of inside) {
      this.cloneMolecule(moleculeId, offset);
    }
    return clone.id;
  }

  /** FR-35: текстовая карточка — не химический объект, только текст и геометрия. */
  addNote(position: Vec2 = { x: 60, y: 60 }): string {
    const note = createNote(position);
    this.setState({ ...this.state, notes: [...this.state.notes, note] });
    return note.id;
  }

  /** FR-35: редактирование текста карточки. */
  updateNoteText(noteId: string, text: string): void {
    this.setState({ ...this.state, ...updateNoteTextPatch(this.state, noteId, text) });
  }

  /** FR-35: перенос карточки. */
  moveNoteBy(noteId: string, delta: Vec2): void {
    this.setState({ ...this.state, ...moveNotePatch(this.state, noteId, delta) });
  }

  /** FR-35: размер карточки (минимум 120×60). */
  resizeNote(noteId: string, width: number, height: number): void {
    this.setState({ ...this.state, ...resizeNotePatch(this.state, noteId, width, height) });
  }

  /** FR-35: удаление карточки. */
  removeNote(noteId: string): void {
    this.setStateDestructive({ ...this.state, ...removeNotePatch(this.state, noteId) });
  }

  /** Выбор молекулы по любому её атому; null — снять выбор. */
  selectMoleculeOf(atomId: string | null): void {
    if (atomId === null) {
      this.setState({ ...this.state, selectedMoleculeId: null });
      return;
    }
    const component = connectedComponents(this.state.atoms, this.state.bonds).find((c) =>
      c.atomIds.includes(atomId),
    );
    this.setState({
      ...this.state,
      selectedMoleculeId: component?.id ?? null,
    });
  }

  clearRejection(): void {
    if (this.state.lastRejection === null) return;
    this.setState({ ...this.state, lastRejection: null });
  }
}

/** Производные молекулы с вычисленными свойствами (SPEC.md 6.1, 6.2). */
export function deriveMolecules(state: LabState): MoleculeView[] {
  return connectedComponents(state.atoms, state.bonds).map((component) => {
    const atoms = component.atomIds.map((id) => state.atoms[id]);
    const bonds = component.bondIds.map((id) => state.bonds[id]);
    const counts = countElements(atoms.map((a) => a.element));
    const match = findCatalogMatch(atoms, bonds);
    return {
      id: component.id,
      atomIds: component.atomIds,
      bondIds: component.bondIds,
      formula: match ? match.substance.displayFormula : hillFormula(counts),
      molarMass: molarMass(counts),
      fractions: massFractions(counts),
      substance: match?.substance ?? null,
      isHypothetical: match === null,
      isHillFormula: match === null,
      oxidationStates: oxidationStatesByElement(atoms, bonds),
    };
  });
}
