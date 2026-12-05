// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import type { AtomInstance, Bond } from './types';
import type { BuilderState } from './atomBuilder';
import type { LabState, ReactionZone } from './labStore';
import type { TaskDescriptor } from './missions';

/**
 * FR-23: файл рабочего пространства — единый артефакт обмена (JSON,
 * версионируемая схема). Сериализует атомы/связи, зоны-явления с названиями
 * и геометрией, текстовые карточки (FR-35) и настройки (раскладка FR-30,
 * тема FR-38). Молекулы не хранятся — выводятся из атомов и связей;
 * призраки реагентов не сериализуются (после загрузки возврат запуска
 * недоступен).
 * FR-36 (v0.35): опциональное поле `mission` — дескриптор задания;
 * файл задания из content/missions/ — это готовое рабочее пространство.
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

export type ParseWorkspaceResult =
  | { ok: true; file: WorkspaceFile }
  | { ok: false };

/** Разбор и минимальная валидация файла рабочего пространства (P1: не угадываем). */
export function parseWorkspace(json: string): ParseWorkspaceResult {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return { ok: false };
  }
  if (typeof raw !== 'object' || raw === null) return { ok: false };
  const file = raw as Partial<WorkspaceFile>;
  if (file.format !== WORKSPACE_FORMAT) return { ok: false };
  if (file.version !== WORKSPACE_VERSION) return { ok: false };
  if (!file.atoms || typeof file.atoms !== 'object') return { ok: false };
  if (!file.bonds || typeof file.bonds !== 'object') return { ok: false };
  if (!Array.isArray(file.zones)) return { ok: false };
  return {
    ok: true,
    file: {
      format: WORKSPACE_FORMAT,
      version: WORKSPACE_VERSION,
      atoms: file.atoms,
      bonds: file.bonds,
      zones: file.zones,
      notes: Array.isArray(file.notes) ? file.notes : [],
      builders: Array.isArray(file.builders) ? file.builders : [],
      settings: file.settings ?? {},
      ...(typeof file.mission === 'object' && file.mission !== null
        ? { mission: file.mission }
        : {}),
    },
  };
}
