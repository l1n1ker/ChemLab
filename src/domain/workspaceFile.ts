// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import type { BuilderState } from './atomBuilder';
import { ELEMENTS } from './data/elements';
import { LAB_EVENT_ACTORS, LAB_EVENT_KINDS, type LabEvent } from './events';
import type { GhostRecord, LabState, ReactionZone } from './labStore';
import type { TaskDescriptor } from './missions';
import type { AtomInstance, Bond } from './types';

/**
 * FR-23: файл рабочего пространства — единый артефакт обмена (JSON,
 * версионируемая схема). Сериализует атомы/связи, зоны-явления с названиями
 * и геометрией, текстовые карточки (FR-35) и настройки (раскладка FR-30,
 * тема FR-38). Молекулы не хранятся — выводятся из атомов и связей;
 * призраки реагентов не сериализуются (после загрузки возврат запуска
 * недоступен).
 * FR-36 (v0.35): опциональное поле `mission` — дескриптор задания;
 * файл задания из content/missions/ — это готовое рабочее пространство.
 * v0.80: строгая валидация всего файла до изменения состояния; при любой
 * ошибке — отказ с причиной, стол не меняется (P1: не чиним молча).
 * v0.93: опциональное поле `ghosts` — призраки израсходованных реагентов
 * по зонам (FR-13): результат реакции честно открывается из файла,
 * «Вернуть реагенты» работает после загрузки.
 */

/** Текстовая карточка на столе (FR-35, [M3]) — схема зарезервирована в v1. */
export interface TextNote {
  id: string;
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  /**
   * FR-35 (v0.55): иллюстрация карточки — относительный путь статического
   * ресурса репозитория (public/); заполняет только контент заданий (FR-36),
   * пользовательской опции вставки нет (TBD).
   */
  image?: string;
}

/** Настройки, переносимые файлом (FR-30, FR-38). */
export interface WorkspaceSettings {
  layout?: string;
  theme?: 'light' | 'dark' | 'system';
}

export interface WorkspaceFile {
  format: 'chemlab-workspace';
  version: 1;
  atoms: Record<string, AtomInstance>;
  bonds: Record<string, Bond>;
  zones: ReactionZone[];
  notes: TextNote[];
  settings: WorkspaceSettings;
  /** FR-44 (v0.61): зоны сборки атома из частиц. */
  builders?: BuilderState[];
  /** FR-36 (v0.35): встроенный дескриптор задания (в файлах из content/missions/). */
  mission?: TaskDescriptor;
  /** FR-49 (v0.88): журнал событий ленты; опциональный — файлы без него валидны. */
  events?: LabEvent[];
  /**
   * FR-13 (v0.93): призраки израсходованных реагентов по зонам;
   * опциональные — файлы без них валидны (возврат запуска тогда недоступен).
   */
  ghosts?: Record<string, GhostRecord>;
}

export const WORKSPACE_FORMAT = 'chemlab-workspace';
export const WORKSPACE_VERSION = 1;

/** Сериализация состояния стола в файл (производные данные не пишутся). */
export function serializeWorkspace(
  state: Pick<LabState, 'atoms' | 'bonds' | 'zones' | 'notes' | 'builders' | 'events' | 'ghosts'>,
  settings: WorkspaceSettings = {},
): WorkspaceFile {
  return {
    format: WORKSPACE_FORMAT,
    version: WORKSPACE_VERSION,
    atoms: state.atoms,
    bonds: state.bonds,
    zones: state.zones,
    notes: state.notes,
    builders: state.builders,
    settings,
    // FR-49 (v0.88): пустой журнал не пишется — поле опциональное.
    ...(state.events.length > 0 ? { events: state.events } : {}),
    // FR-13 (v0.93): призраки пишутся, когда есть запущенные зоны.
    ...(Object.keys(state.ghosts).length > 0 ? { ghosts: state.ghosts } : {}),
  };
}

/**
 * v0.80: структурированная причина отказа разбора файла.
 * Перевод в текст — в i18n (src/i18n/fileErrorMessage.ts), по образцу
 * rejectionMessage: домен отдаёт код и деталь, UI переводит.
 */
export interface WorkspaceParseError {
  code:
    | 'malformed'
    | 'atom'
    | 'bond'
    | 'zone'
    | 'note'
    | 'builder'
    | 'settings'
    | 'mission'
    | 'event'
    | 'ghost';
  /** Какой объект и что не так — данные (id, символ, поле), не готовый текст. */
  detail?: string;
}

export type ParseWorkspaceResult =
  | { ok: true; file: WorkspaceFile }
  | { ok: false; error: WorkspaceParseError };

function fail(code: WorkspaceParseError['code'], detail?: string): ParseWorkspaceResult {
  return { ok: false, error: detail === undefined ? { code } : { code, detail } };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isNonNegativeInt(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 0;
}

function isId(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

function parseAtoms(raw: unknown): Record<string, AtomInstance> | WorkspaceParseError {
  if (!isRecord(raw)) return { code: 'atom', detail: 'atoms: ожидается объект' };
  const atoms: Record<string, AtomInstance> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (!isRecord(value)) return { code: 'atom', detail: `атом «${key}»: не объект` };
    if (value.id !== key)
      return { code: 'atom', detail: `атом «${key}»: id не совпадает с ключом записи` };
    if (typeof value.element !== 'string' || !(value.element in ELEMENTS)) {
      return {
        code: 'atom',
        detail: `атом «${key}»: неизвестный элемент «${String(value.element)}»`,
      };
    }
    if (
      !isRecord(value.position) ||
      !isFiniteNumber(value.position.x) ||
      !isFiniteNumber(value.position.y)
    ) {
      return { code: 'atom', detail: `атом «${key}»: некорректные координаты` };
    }
    if (value.charge !== undefined && !Number.isInteger(value.charge)) {
      return { code: 'atom', detail: `атом «${key}»: заряд не целый` };
    }
    atoms[key] = {
      id: key,
      element: value.element,
      position: { x: value.position.x, y: value.position.y },
      ...(value.charge !== undefined ? { charge: value.charge as number } : {}),
    };
  }
  return atoms;
}

function parseBonds(
  raw: unknown,
  atoms: Record<string, AtomInstance>,
): Record<string, Bond> | WorkspaceParseError {
  if (!isRecord(raw)) return { code: 'bond', detail: 'bonds: ожидается объект' };
  const bonds: Record<string, Bond> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (!isRecord(value)) return { code: 'bond', detail: `связь «${key}»: не объект` };
    if (value.id !== key)
      return { code: 'bond', detail: `связь «${key}»: id не совпадает с ключом записи` };
    const atomIds = value.atomIds;
    if (!Array.isArray(atomIds) || atomIds.length !== 2 || !isId(atomIds[0]) || !isId(atomIds[1])) {
      return { code: 'bond', detail: `связь «${key}»: atomIds — не пара идентификаторов` };
    }
    if (atomIds[0] === atomIds[1])
      return { code: 'bond', detail: `связь «${key}»: атом связан сам с собой` };
    if (!atoms[atomIds[0]] || !atoms[atomIds[1]]) {
      return { code: 'bond', detail: `связь «${key}»: ссылается на несуществующий атом` };
    }
    if (value.order !== 1 && value.order !== 2 && value.order !== 3) {
      return { code: 'bond', detail: `связь «${key}»: кратность не 1|2|3` };
    }
    if (value.kind !== 'covalent' && value.kind !== 'ionic') {
      return { code: 'bond', detail: `связь «${key}»: неизвестный тип «${String(value.kind)}»` };
    }
    bonds[key] = {
      id: key,
      atomIds: [atomIds[0], atomIds[1]],
      order: value.order,
      kind: value.kind,
    };
  }
  return bonds;
}

interface GeometryFields {
  x: number;
  y: number;
  width: number;
  height: number;
}

function isGeometry(
  value: Record<string, unknown>,
): value is Record<string, unknown> & GeometryFields {
  return (
    isFiniteNumber(value.x) &&
    isFiniteNumber(value.y) &&
    isFiniteNumber(value.width) &&
    isFiniteNumber(value.height) &&
    value.width > 0 &&
    value.height > 0
  );
}

function parseZones(raw: unknown): ReactionZone[] | WorkspaceParseError {
  if (!Array.isArray(raw)) return { code: 'zone', detail: 'zones: ожидается массив' };
  const zones: ReactionZone[] = [];
  const seen = new Set<string>();
  for (const value of raw) {
    if (!isRecord(value) || !isId(value.id)) return { code: 'zone', detail: 'зона: нет id' };
    if (seen.has(value.id)) return { code: 'zone', detail: `зона «${value.id}»: дубликат id` };
    if (typeof value.title !== 'string')
      return { code: 'zone', detail: `зона «${value.id}»: название не строка` };
    if (!isGeometry(value))
      return { code: 'zone', detail: `зона «${value.id}»: некорректная геометрия` };
    seen.add(value.id);
    zones.push({
      id: value.id,
      title: value.title,
      x: value.x,
      y: value.y,
      width: value.width,
      height: value.height,
    });
  }
  return zones;
}

function parseNotes(raw: unknown): TextNote[] | WorkspaceParseError {
  if (raw === undefined) return [];
  if (!Array.isArray(raw)) return { code: 'note', detail: 'notes: ожидается массив' };
  const notes: TextNote[] = [];
  const seen = new Set<string>();
  for (const value of raw) {
    if (!isRecord(value) || !isId(value.id)) return { code: 'note', detail: 'карточка: нет id' };
    if (seen.has(value.id)) return { code: 'note', detail: `карточка «${value.id}»: дубликат id` };
    if (typeof value.text !== 'string')
      return { code: 'note', detail: `карточка «${value.id}»: текст не строка` };
    if (!isGeometry(value))
      return { code: 'note', detail: `карточка «${value.id}»: некорректная геометрия` };
    if (value.image !== undefined && typeof value.image !== 'string') {
      return { code: 'note', detail: `карточка «${value.id}»: image не строка` };
    }
    seen.add(value.id);
    notes.push({
      id: value.id,
      text: value.text,
      x: value.x,
      y: value.y,
      width: value.width,
      height: value.height,
      ...(value.image !== undefined ? { image: value.image as string } : {}),
    });
  }
  return notes;
}

function parseBuilders(raw: unknown): BuilderState[] | WorkspaceParseError {
  if (raw === undefined) return [];
  if (!Array.isArray(raw)) return { code: 'builder', detail: 'builders: ожидается массив' };
  const builders: BuilderState[] = [];
  const seen = new Set<string>();
  for (const value of raw) {
    if (!isRecord(value) || !isId(value.id))
      return { code: 'builder', detail: 'зона сборки: нет id' };
    if (seen.has(value.id))
      return { code: 'builder', detail: `зона сборки «${value.id}»: дубликат id` };
    if (!isGeometry(value))
      return { code: 'builder', detail: `зона сборки «${value.id}»: некорректная геометрия` };
    if (
      !isNonNegativeInt(value.protons) ||
      !isNonNegativeInt(value.neutrons) ||
      !isNonNegativeInt(value.electrons)
    ) {
      return {
        code: 'builder',
        detail: `зона сборки «${value.id}»: счётчики p/n/e не целые неотрицательные`,
      };
    }
    seen.add(value.id);
    builders.push({
      id: value.id,
      x: value.x,
      y: value.y,
      width: value.width,
      height: value.height,
      protons: value.protons,
      neutrons: value.neutrons,
      electrons: value.electrons,
    });
  }
  return builders;
}

function parseSettings(raw: unknown): WorkspaceSettings | WorkspaceParseError {
  if (raw === undefined) return {};
  if (!isRecord(raw)) return { code: 'settings' };
  if (
    raw.theme !== undefined &&
    raw.theme !== 'light' &&
    raw.theme !== 'dark' &&
    raw.theme !== 'system'
  ) {
    return { code: 'settings' };
  }
  // FR-30 (v0.46): раскладка в файле игнорируется при загрузке, но сохраняется как строка.
  return {
    ...(typeof raw.layout === 'string' ? { layout: raw.layout } : {}),
    ...(raw.theme !== undefined ? { theme: raw.theme } : {}),
  };
}

/** FR-49 (v0.88): строгая валидация журнала событий — enum-поля по спискам (v0.80). */
function parseEvents(raw: unknown): LabEvent[] | WorkspaceParseError {
  if (raw === undefined) return [];
  if (!Array.isArray(raw)) return { code: 'event', detail: 'events: ожидается массив' };
  const events: LabEvent[] = [];
  const seen = new Set<string>();
  for (const value of raw) {
    if (!isRecord(value) || !isId(value.id)) return { code: 'event', detail: 'событие: нет id' };
    if (seen.has(value.id)) return { code: 'event', detail: `событие «${value.id}»: дубликат id` };
    if (!isNonNegativeInt(value.seq))
      return { code: 'event', detail: `событие «${value.id}»: seq не целый неотрицательный` };
    if (!LAB_EVENT_KINDS.includes(value.kind as LabEvent['kind']))
      return { code: 'event', detail: `событие «${value.id}»: неизвестный kind` };
    if (!LAB_EVENT_ACTORS.includes(value.actor as LabEvent['actor']))
      return { code: 'event', detail: `событие «${value.id}»: неизвестный actor` };
    const listOfIds = (list: unknown): list is string[] =>
      Array.isArray(list) && list.every((item) => typeof item === 'string');
    if (!listOfIds(value.inputs) || !listOfIds(value.outputs))
      return { code: 'event', detail: `событие «${value.id}»: inputs/outputs не массивы строк` };
    if (!Array.isArray(value.chips))
      return { code: 'event', detail: `событие «${value.id}»: chips не массив` };
    const chips: LabEvent['chips'] = [];
    for (const chip of value.chips) {
      if (
        !isRecord(chip) ||
        !isId(chip.id) ||
        typeof chip.label !== 'string' ||
        (chip.kind !== 'atom' && chip.kind !== 'molecule') ||
        (chip.gone !== undefined && chip.gone !== true) ||
        (chip.atomIds !== undefined &&
          (!Array.isArray(chip.atomIds) ||
            !chip.atomIds.every((id: unknown) => typeof id === 'string')))
      ) {
        return { code: 'event', detail: `событие «${value.id}»: некорректный чип` };
      }
      chips.push({
        id: chip.id,
        label: chip.label,
        kind: chip.kind,
        ...(chip.gone === true ? { gone: true } : {}),
        ...(chip.atomIds !== undefined ? { atomIds: chip.atomIds as string[] } : {}),
      });
    }
    if (value.reactionId !== undefined && typeof value.reactionId !== 'string')
      return { code: 'event', detail: `событие «${value.id}»: reactionId не строка` };
    if (value.zoneId !== undefined && typeof value.zoneId !== 'string')
      return { code: 'event', detail: `событие «${value.id}»: zoneId не строка` };
    seen.add(value.id);
    events.push({
      id: value.id,
      seq: value.seq,
      kind: value.kind as LabEvent['kind'],
      actor: value.actor as LabEvent['actor'],
      inputs: value.inputs,
      outputs: value.outputs,
      chips,
      ...(value.reactionId !== undefined ? { reactionId: value.reactionId as string } : {}),
      ...(value.zoneId !== undefined ? { zoneId: value.zoneId as string } : {}),
    });
  }
  return events;
}

/**
 * FR-13 (v0.93): строгая валидация призраков (v0.80): ключ — id существующей
 * зоны; атомы/связи — по общей схеме (связи ссылаются на атомы призрака);
 * productAtomIds — на атомы стола.
 */
function parseGhosts(
  raw: unknown,
  zones: ReactionZone[],
  atoms: Record<string, AtomInstance>,
): Record<string, GhostRecord> | WorkspaceParseError {
  if (raw === undefined) return {};
  if (!isRecord(raw)) return { code: 'ghost', detail: 'ghosts: ожидается объект' };
  const ghosts: Record<string, GhostRecord> = {};
  for (const [zoneId, value] of Object.entries(raw)) {
    if (!zones.some((z) => z.id === zoneId))
      return { code: 'ghost', detail: `призрак зоны «${zoneId}»: зона не найдена` };
    if (!isRecord(value)) return { code: 'ghost', detail: `призрак зоны «${zoneId}»: не объект` };
    const ghostAtoms = parseAtoms(value.atoms);
    if (isError(ghostAtoms)) return { code: 'ghost', detail: ghostAtoms.detail };
    const ghostBonds = parseBonds(value.bonds, ghostAtoms);
    if (isError(ghostBonds)) return { code: 'ghost', detail: ghostBonds.detail };
    const productAtomIds = value.productAtomIds;
    if (
      !Array.isArray(productAtomIds) ||
      productAtomIds.length === 0 ||
      !productAtomIds.every((id) => typeof id === 'string' && id in atoms)
    ) {
      return {
        code: 'ghost',
        detail: `призрак зоны «${zoneId}»: productAtomIds не ссылаются на атомы стола`,
      };
    }
    ghosts[zoneId] = { atoms: ghostAtoms, bonds: ghostBonds, productAtomIds };
  }
  return ghosts;
}

function parseMission(raw: unknown): TaskDescriptor | undefined | WorkspaceParseError {
  if (raw === undefined) return undefined;
  if (!isRecord(raw)) return { code: 'mission', detail: 'mission: ожидается объект' };
  for (const field of ['id', 'topic', 'prompt', 'license'] as const) {
    if (typeof raw[field] !== 'string')
      return { code: 'mission', detail: `mission: поле «${field}» не строка` };
  }
  if (
    raw.translated !== undefined &&
    raw.translated !== true &&
    raw.translated !== false &&
    raw.translated !== 'machine'
  ) {
    return { code: 'mission', detail: 'mission: translated не boolean|«machine»' };
  }
  if (raw.attribution !== undefined && typeof raw.attribution !== 'string') {
    return { code: 'mission', detail: 'mission: attribution не строка' };
  }
  if (raw.source !== undefined && !isRecord(raw.source)) {
    return { code: 'mission', detail: 'mission: source не объект' };
  }
  return raw as unknown as TaskDescriptor;
}

function isError<T>(value: T | WorkspaceParseError): value is WorkspaceParseError {
  return isRecord(value) && typeof (value as { code?: unknown }).code === 'string';
}

/**
 * Разбор и строгая валидация файла рабочего пространства (v0.80, P1):
 * проверяются все сущности и перекрёстные ссылки (связи → атомы), символы
 * элементов — по справочнику, id объекта совпадает с ключом записи,
 * дубликаты id отклоняются. При любой ошибке — отказ с причиной.
 */
export function parseWorkspace(json: string): ParseWorkspaceResult {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return fail('malformed');
  }
  if (!isRecord(raw)) return fail('malformed');
  if (raw.format !== WORKSPACE_FORMAT) return fail('malformed');
  if (raw.version !== WORKSPACE_VERSION) return fail('malformed');

  const atoms = parseAtoms(raw.atoms);
  if (isError(atoms)) return { ok: false, error: atoms };
  const bonds = parseBonds(raw.bonds, atoms);
  if (isError(bonds)) return { ok: false, error: bonds };
  const zones = parseZones(raw.zones);
  if (isError(zones)) return { ok: false, error: zones };
  const notes = parseNotes(raw.notes);
  if (isError(notes)) return { ok: false, error: notes };
  const builders = parseBuilders(raw.builders);
  if (isError(builders)) return { ok: false, error: builders };
  const settings = parseSettings(raw.settings);
  if (isError(settings)) return { ok: false, error: settings };
  const mission = parseMission(raw.mission);
  if (isError(mission)) return { ok: false, error: mission };
  const events = parseEvents(raw.events);
  if (isError(events)) return { ok: false, error: events };
  const ghosts = parseGhosts(raw.ghosts, zones, atoms);
  if (isError(ghosts)) return { ok: false, error: ghosts };

  return {
    ok: true,
    file: {
      format: WORKSPACE_FORMAT,
      version: WORKSPACE_VERSION,
      atoms,
      bonds,
      zones,
      notes,
      builders,
      settings,
      ...(mission !== undefined ? { mission } : {}),
      ...(events.length > 0 ? { events } : {}),
      ...(Object.keys(ghosts).length > 0 ? { ghosts } : {}),
    },
  };
}
