// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import type { BuilderState, ParticleKind } from './atomBuilder';
import { buildMoleculeFromSubstance } from './builder';
import { countElements, hillFormula, massFractions, molarMass } from './chemistry';
import {
  atomDiff,
  chipsForAtoms,
  type LabEvent,
  type LabEventActor,
  type LabEventKind,
} from './events';
import { newId } from './ids';
import {
  buildAtomPatch,
  builderAddPatch,
  builderSetPatch,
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
  canRevertZoneState,
  decomposableResultGroups,
  decomposeMoleculePatch,
  revertReactionPatch,
  revertZonePatch,
  runReactionPatch,
} from './lab/reactions';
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
import type { RunResult } from './reactionEngine';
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
  /** FR-49 (v0.88): журнал событий стола (контракт — SPEC.md, раздел 6.4). */
  events: LabEvent[];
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
export function growZoneToFit(
  zone: ReactionZone,
  state: LabState,
  components = connectedComponents(state.atoms, state.bonds),
): ReactionZone {
  const padding = 40;
  let right = zone.x + zone.width;
  let bottom = zone.y + zone.height;
  let changed = false;
  // NFR-2 (v0.95): компоненты передаются извне — на кадре драга они считаются
  // один раз, а не на каждую зону.
  for (const component of components) {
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
    events: [],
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

  /**
   * FR-49 (v0.88): добавление события в журнал. Чипы входов вычисляются из
   * состояния ДО действия (удалённые объекты остаются читаемыми), выходов —
   * из состояния ПОСЛЕ. Событие — часть следующего состояния (иммутабельно).
   */
  private logEvent(
    pre: LabState,
    post: LabState,
    meta: {
      kind: LabEventKind;
      actor: LabEventActor;
      inputs?: string[];
      outputs?: string[];
      goneInputs?: boolean;
      reactionId?: string;
      zoneId?: string;
    },
  ): LabEvent[] {
    // FR-46: входы/выходы ссылаются на атомы — порядок должен быть стабильным
    // для нормализации файла примера; сортируем по позиции в записи atoms
    // (порядок создания), а не по лексикографическому UUID компоненты.
    const atomOrder = new Map(Object.keys(pre.atoms).map((id, i) => [id, i] as [string, number]));
    const byOrder = (a: string, b: string) =>
      (atomOrder.get(a) ?? Number.MAX_SAFE_INTEGER) - (atomOrder.get(b) ?? Number.MAX_SAFE_INTEGER);
    const inputs = [...(meta.inputs ?? [])].sort(byOrder);
    const outputs = [...(meta.outputs ?? [])].sort(byOrder);
    const event: LabEvent = {
      id: newId(),
      seq: (post.events.at(-1)?.seq ?? 0) + 1,
      kind: meta.kind,
      actor: meta.actor,
      inputs,
      outputs,
      chips: [...chipsForAtoms(pre, inputs, meta.goneInputs), ...chipsForAtoms(post, outputs)],
      ...(meta.reactionId !== undefined ? { reactionId: meta.reactionId } : {}),
      ...(meta.zoneId !== undefined ? { zoneId: meta.zoneId } : {}),
    };
    return [...post.events, event];
  }

  /** FR-47 (v0.85): отмена последнего деструктивного действия (глубина 1).
   * FR-49: журнал не откатывается — undo добавляет компенсирующее событие,
   * лента остаётся честной историей процесса. */
  undo(): void {
    if (!this.undoSnapshot) return;
    const snapshot = this.undoSnapshot;
    this.undoSnapshot = null;
    const events = this.logEvent(this.state, this.state, { kind: 'undo', actor: 'user' });
    this.setState({ ...snapshot, events, undoDepth: 0 });
  }

  /** FR-1: атом из магазина на стол; магазин неисчерпаем. */
  addAtom(element: string, position: Vec2): string {
    const atom: AtomInstance = { id: newId(), element, position };
    const pre = this.state;
    let next: LabState = {
      ...pre,
      atoms: { ...pre.atoms, [atom.id]: atom },
      lastRejection: null,
    };
    next = {
      ...next,
      events: this.logEvent(pre, next, { kind: 'spawn', actor: 'tray', outputs: [atom.id] }),
    };
    this.setState(next);
    return atom.id;
  }

  /** FR-2: готовое вещество из магазина на стол как целая молекула. */
  addSubstance(substanceId: string, position: Vec2): void {
    const { atoms, bonds } = buildMoleculeFromSubstance(substanceId, position, newId);
    const pre = this.state;
    const atomsRecord = { ...pre.atoms };
    for (const atom of atoms) atomsRecord[atom.id] = atom;
    const bondsRecord = { ...pre.bonds };
    for (const bond of bonds) bondsRecord[bond.id] = bond;
    let next: LabState = { ...pre, atoms: atomsRecord, bonds: bondsRecord, lastRejection: null };
    next = {
      ...next,
      events: this.logEvent(pre, next, {
        kind: 'spawn',
        actor: 'tray',
        outputs: atoms.map((a) => a.id),
      }),
    };
    this.setState(next);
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

  /** FR-44 (v0.98): ввод счётчика от руки — устанавливает точное значение. */
  builderSet(builderId: string, kind: ParticleKind, value: number): void {
    this.setState({ ...this.state, ...builderSetPatch(this.state, builderId, kind, value) });
  }

  /** FR-44: «Собрать» — атом с зарядом появляется рядом с зоной. */
  buildAtom(builderId: string): string | null {
    const result = buildAtomPatch(this.state, builderId);
    if (!result) return null;
    const pre = this.state;
    let next: LabState = { ...pre, ...result.patch };
    next = {
      ...next,
      events: this.logEvent(pre, next, {
        kind: 'assemble',
        actor: 'builder',
        outputs: [result.atomId],
      }),
    };
    this.setState(next);
    return result.atomId;
  }

  /** FR-44: «Разобрать» — атом внутри зоны сборки возвращается частицами. */
  dismantleAtom(atomId: string, builderId: string): boolean {
    const patch = dismantleAtomPatch(this.state, atomId, builderId);
    if (!patch) return false;
    const pre = this.state;
    let next: LabState = { ...pre, ...patch };
    next = {
      ...next,
      events: this.logEvent(pre, next, {
        kind: 'dismantle',
        actor: 'builder',
        inputs: [atomId],
        goneInputs: true,
      }),
    };
    this.setState(next);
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
    // NFR-2 (v0.95): компоненты считаются один раз на кадр — и для поиска
    // молекулы, и для авторастягивания всех зон.
    const components = connectedComponents(this.state.atoms, this.state.bonds);
    const component = components.find((c) => c.atomIds.includes(atomId));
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
    const moved = { ...this.state, atoms };
    const zones = this.state.zones.map((z) => growZoneToFit(z, moved, components));
    this.setState({ ...moved, zones });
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
    const pre = this.state;
    let next: LabState = { ...pre, bonds, lastRejection: null };
    // FR-49: выход события связи — собранная молекула (узел графа веществ),
    // рёбра — от атомов/фрагментов-входов к молекуле.
    const molecule = connectedComponents(next.atoms, next.bonds).find(
      (c) => c.atomIds.includes(aId) || c.atomIds.includes(bId),
    );
    next = {
      ...next,
      events: this.logEvent(pre, next, {
        kind: 'bond',
        actor: 'user',
        inputs: [aId, bId],
        outputs: molecule?.atomIds ?? [aId, bId],
      }),
    };
    this.setState(next);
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
    const { patch, result } = runReactionPatch(this.state, moleculeIds, area, zoneId);
    const pre = this.state;
    let next: LabState = { ...pre, ...patch };
    if (result.ok) {
      // FR-49: персистентная запись запуска — входы (призраки) потухшие, выходы — продукты.
      const { added } = atomDiff(pre, next);
      next = {
        ...next,
        events: this.logEvent(pre, next, {
          kind: 'reaction',
          actor: 'reaction',
          inputs: moleculeIds.flatMap((moleculeId) => {
            const component = connectedComponents(pre.atoms, pre.bonds).find(
              (c) => c.id === moleculeId,
            );
            return component?.atomIds ?? [];
          }),
          outputs: added,
          goneInputs: true,
          reactionId: result.report.reaction.id,
          ...(zoneId !== undefined ? { zoneId } : {}),
        }),
      };
    }
    this.setState(next);
    return result;
  }

  /** FR-13 (v0.23): возврат возможен, пока продукты запуска целы. */
  canRevertZone(zoneId: string): boolean {
    return canRevertZoneState(this.state, zoneId);
  }

  /**
   * FR-13 (v0.24): возврат зоны в реагенты доступен, если есть откат
   * призраков или раскладываемые продукты в области результата.
   */
  canRevertZoneAction(zoneId: string): boolean {
    if (this.canRevertZone(zoneId)) return true;
    const zone = this.state.zones.find((z) => z.id === zoneId);
    if (!zone) return false;
    return decomposableResultGroups(this.state, zone).length > 0;
  }

  /**
   * FR-13 (v0.24): универсальный возврат — откат призраков запуска,
   * иначе разложение продуктов области результата в область входа (FR-39,
   * пакетами коэффициентного количества; остаток остаётся).
   */
  revertZone(zoneId: string): boolean {
    const patch = revertZonePatch(this.state, zoneId);
    if (!patch) return false;
    const pre = this.state;
    let next: LabState = { ...pre, ...patch };
    const { added, removed } = atomDiff(pre, next);
    next = {
      ...next,
      events: this.logEvent(pre, next, {
        kind: 'revert',
        actor: 'user',
        inputs: removed,
        outputs: added,
        goneInputs: true,
        zoneId,
      }),
    };
    this.setState(next);
    return true;
  }

  /**
   * FR-13 (v0.23): откат запуска — продукты убираются,
   * призраки реагентов возвращаются активными молекулами.
   */
  revertReaction(zoneId: string): boolean {
    const patch = revertReactionPatch(this.state, zoneId);
    if (!patch) return false;
    const pre = this.state;
    let next: LabState = { ...pre, ...patch };
    const { added, removed } = atomDiff(pre, next);
    next = {
      ...next,
      events: this.logEvent(pre, next, {
        kind: 'revert',
        actor: 'user',
        inputs: removed,
        outputs: added,
        goneInputs: true,
        zoneId,
      }),
    };
    this.setState(next);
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
      // FR-13 (v0.93): призраки зон восстанавливаются — «Вернуть реагенты»
      // работает после загрузки файла.
      ghosts: parsed.file.ghosts ?? {},
      notes: parsed.file.notes,
      builders: parsed.file.builders ?? [],
      // FR-49: лента восстанавливается из файла (v0.88, поле опциональное).
      events: parsed.file.events ?? [],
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
    // Атомы стола (без призраков) — для fallback-события import.
    const tableAtomIds = [...atomIdMap.values()];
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
    const zoneIdMap = new Map<string, string>();
    const zones = [
      ...this.state.zones,
      ...file.zones.map((zone) => {
        const id = newId();
        zoneIdMap.set(zone.id, id);
        return { ...zone, id, x: zone.x + offset.x, y: zone.y + offset.y };
      }),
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
    // FR-13 (v0.93): призраки файла переносятся на стол — атомы призраков
    // перемапливаются вместе с атомами стола (events-чипы ссылаются на них).
    const ghosts = { ...this.state.ghosts };
    for (const [oldZoneId, ghost] of Object.entries(file.ghosts ?? {})) {
      const ghostAtoms: Record<string, AtomInstance> = {};
      for (const [oldId, atom] of Object.entries(ghost.atoms)) {
        const id = newId();
        atomIdMap.set(oldId, id);
        ghostAtoms[id] = {
          ...atom,
          id,
          position: { x: atom.position.x + offset.x, y: atom.position.y + offset.y },
        };
      }
      const ghostBonds: Record<string, Bond> = {};
      for (const bond of Object.values(ghost.bonds)) {
        const id = newId();
        ghostBonds[id] = {
          ...bond,
          id,
          atomIds: [
            atomIdMap.get(bond.atomIds[0]) ?? bond.atomIds[0],
            atomIdMap.get(bond.atomIds[1]) ?? bond.atomIds[1],
          ],
        };
      }
      ghosts[zoneIdMap.get(oldZoneId) ?? oldZoneId] = {
        atoms: ghostAtoms,
        bonds: ghostBonds,
        productAtomIds: ghost.productAtomIds.map((id) => atomIdMap.get(id) ?? id),
      };
    }
    const pre = this.state;
    let next: LabState = { ...pre, atoms, bonds, zones, notes, builders, ghosts };
    // FR-49 (v0.91): файл с историей (пример/задание) переносит события на стол —
    // лента показывает честный лог сборки, а не одно синтетическое «import».
    // Id атомов/зон перемапливаются, seq продолжается от текущего журнала.
    const fileEvents = file.events ?? [];
    if (fileEvents.length > 0) {
      const mapAtomIds = (ids: string[]): string[] => ids.map((id) => atomIdMap.get(id) ?? id);
      const lastSeq = next.events.at(-1)?.seq ?? 0;
      const merged = fileEvents.map((event, i) => ({
        ...event,
        id: newId(),
        seq: lastSeq + 1 + i,
        inputs: mapAtomIds(event.inputs),
        outputs: mapAtomIds(event.outputs),
        chips: event.chips.map((chip) => ({
          ...chip,
          id: atomIdMap.get(chip.id) ?? chip.id,
          ...(chip.atomIds !== undefined ? { atomIds: mapAtomIds(chip.atomIds) } : {}),
        })),
        ...(event.zoneId !== undefined
          ? { zoneId: zoneIdMap.get(event.zoneId) ?? event.zoneId }
          : {}),
      }));
      next = { ...next, events: [...next.events, ...merged] };
    } else {
      next = {
        ...next,
        events: this.logEvent(pre, next, {
          kind: 'import',
          actor: 'file',
          outputs: tableAtomIds,
        }),
      };
    }
    this.setState(next);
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
    const pre = this.state;
    let next: LabState = { ...pre, atoms, bonds, lastRejection: null };
    next = {
      ...next,
      events: this.logEvent(pre, next, {
        kind: 'remove',
        actor: 'user',
        inputs: [atomId],
        goneInputs: true,
      }),
    };
    this.setStateDestructive(next);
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
    const pre = this.state;
    let next: LabState = { ...pre, atoms, bonds, lastRejection: null };
    next = {
      ...next,
      events: this.logEvent(pre, next, {
        kind: 'remove',
        actor: 'user',
        inputs: component.atomIds,
        goneInputs: true,
      }),
    };
    this.setStateDestructive(next);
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
    const pre = this.state;
    let next: LabState = { ...pre, atoms, bonds, lastRejection: null };
    next = {
      ...next,
      events: this.logEvent(pre, next, {
        kind: 'copy',
        actor: 'clone',
        inputs: component.atomIds,
        outputs: [...idMap.values()],
      }),
    };
    this.setState(next);
  }

  /** FR-7: разрыв связи; молекула распадается на независимые части. */
  breakBond(bondId: string): void {
    const bond = this.state.bonds[bondId];
    if (!bond) return;
    const bonds = { ...this.state.bonds };
    delete bonds[bondId];
    const pre = this.state;
    let next: LabState = { ...pre, bonds, lastRejection: null };
    // FR-49: вход — молекула до разрыва (потухшая), выходы — фрагменты после.
    const moleculeAtoms = connectedComponents(pre.atoms, pre.bonds)
      .filter((c) => c.atomIds.includes(bond.atomIds[0]) || c.atomIds.includes(bond.atomIds[1]))
      .flatMap((c) => c.atomIds);
    const fragments = connectedComponents(next.atoms, next.bonds)
      .filter((c) => c.atomIds.includes(bond.atomIds[0]) || c.atomIds.includes(bond.atomIds[1]))
      .flatMap((c) => c.atomIds);
    next = {
      ...next,
      events: this.logEvent(pre, next, {
        kind: 'unbond',
        actor: 'user',
        inputs: moleculeAtoms,
        outputs: fragments,
        goneInputs: true,
      }),
    };
    this.setStateDestructive(next);
  }

  /** FR-34 (приём FR-27): разобрать молекулу на атомы — удалить все её связи. */
  dismantleMolecule(moleculeId: string): void {
    const component = connectedComponents(this.state.atoms, this.state.bonds).find(
      (c) => c.id === moleculeId,
    );
    if (!component) return;
    const bonds = { ...this.state.bonds };
    for (const id of component.bondIds) delete bonds[id];
    const pre = this.state;
    let next: LabState = { ...pre, bonds, lastRejection: null };
    // FR-49: разбор молекулы — узел молекулы гаснет, выходы — свободные атомы.
    next = {
      ...next,
      events: this.logEvent(pre, next, {
        kind: 'dismantle',
        actor: 'user',
        inputs: component.atomIds,
        outputs: component.atomIds,
        goneInputs: true,
      }),
    };
    this.setState(next);
  }

  /**
   * FR-39: «Разложить на реагенты» — обращение библиотечной реакции,
   * в которой вещество — продукт. Раскладывается коэффициентное количество
   * молекул; реагенты появляются рядком на месте разложенных.
   */
  decomposeMolecule(moleculeId: string): DecomposeResult {
    const { result, patch } = decomposeMoleculePatch(this.state, moleculeId);
    if (patch) {
      const pre = this.state;
      let next: LabState = { ...pre, ...patch };
      const { added, removed } = atomDiff(pre, next);
      next = {
        ...next,
        events: this.logEvent(pre, next, {
          kind: 'decompose',
          actor: 'decompose',
          inputs: removed,
          outputs: added,
          goneInputs: true,
          ...(result.ok ? { reactionId: result.reactionId } : {}),
        }),
      };
      this.setState(next);
    }
    return result;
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

/**
 * NFR-2 (v0.95): мемоизированный deriveMolecules. Тяжёлая часть вывода —
 * connectedComponents и каталожное сопоставление (findCatalogMatch) —
 * зависит только от структуры (элементы + связи), а не от координат.
 * Перетаскивание меняет лишь позиции атомов: рендер идёт на каждом
 * pointermove, и без кэша изоморфизм гонялся по всему каталогу на каждом
 * кадре (тормоза драга при летающем нативном скролле). Одноэлементный кэш
 * по структурной сигнатуре покрывает оба места вызова (App, WorkspaceCanvas).
 */
let moleculesCache: { signature: string; result: MoleculeView[] } | null = null;

function structuralSignature(state: LabState): string {
  const atomPart = Object.values(state.atoms)
    .map((a) => `${a.id}:${a.element}:${a.charge ?? 0}`)
    .join('|');
  const bondPart = Object.values(state.bonds)
    .map((b) => `${b.id}:${b.atomIds[0]}-${b.atomIds[1]}:${b.order}${b.kind}`)
    .join('|');
  return `${atomPart}#${bondPart}`;
}

export function deriveMoleculesMemo(state: LabState): MoleculeView[] {
  const signature = structuralSignature(state);
  if (moleculesCache?.signature === signature) return moleculesCache.result;
  const result = deriveMolecules(state);
  moleculesCache = { signature, result };
  return result;
}
