// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import type { BuilderState } from './atomBuilder';
import { ELEMENTS } from './data/elements';
import type { LabState, ReactionZone } from './labStore';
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
}

export const WORKSPACE_FORMAT = 'chemlab-workspace';
export const WORKSPACE_VERSION = 1;

/** Сериализация состояния стола в файл (без призраков и производных данных). */
export function serializeWorkspace(
  state: Pick<LabState, 'atoms' | 'bonds' | 'zones' | 'notes' | 'builders'>,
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
  };
}

/**
 * v0.80: структурированная причина отказа разбора файла.
 * Перевод в текст — в i18n (src/i18n/fileErrorMessage.ts), по образцу
 * rejectionMessage: домен отдаёт код и деталь, UI переводит.
 */
export interface WorkspaceParseError {
  code: 'malformed' | 'atom' | 'bond' | 'zone' | 'note' | 'builder' | 'settings' | 'mission';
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
    },
  };
}
