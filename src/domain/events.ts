// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { deriveMolecules, type LabState } from './labStore';

/**
 * FR-49 (v0.88): журнал событий стола — порождение, превращение и удаление
 * объектов (контракт — SPEC.md, раздел 6.4). Перемещения, переименования,
 * размеры и настройки не пишутся (шум). Порядковый номер seq — «время»
 * процесса; inputs/outputs — рёбра графа переиспользования.
 */

export type LabEventActor =
  | 'tray'
  | 'clone'
  | 'builder'
  | 'reaction'
  | 'decompose'
  | 'user'
  | 'file';

export type LabEventKind =
  | 'spawn'
  | 'bond'
  | 'unbond'
  | 'copy'
  | 'assemble'
  | 'dismantle'
  | 'reaction'
  | 'decompose'
  | 'revert'
  | 'remove'
  | 'import'
  | 'undo';

export interface LabEventChip {
  /** Id атома-выхода или входа; молекулярный чип группирует атомы компоненты. */
  id: string;
  label: string;
  kind: 'atom' | 'molecule';
  /** Объект удалён или призрак — потухший контур в ленте. */
  gone?: boolean;
  /**
   * Атомы группы (для молекулярного чипа — вся молекула, для атома — один).
   * Из них строится граф переиспользования (processGraph, FR-49): рёбра
   * идут от узлов-источников к узлам-результатам через общие атомы.
   */
  atomIds?: string[];
}

export interface LabEvent {
  id: string;
  seq: number;
  kind: LabEventKind;
  actor: LabEventActor;
  inputs: string[];
  outputs: string[];
  chips: LabEventChip[];
  reactionId?: string;
  zoneId?: string;
}

export const LAB_EVENT_KINDS: LabEventKind[] = [
  'spawn',
  'bond',
  'unbond',
  'copy',
  'assemble',
  'dismantle',
  'reaction',
  'decompose',
  'revert',
  'remove',
  'import',
  'undo',
];

export const LAB_EVENT_ACTORS: LabEventActor[] = [
  'tray',
  'clone',
  'builder',
  'reaction',
  'decompose',
  'user',
  'file',
];

/**
 * Чипы отображения для набора id атомов: соседние атомы одной компоненты
 * группируются в чип молекулы с формулой, одиночные — в чип атома с символом.
 * Вычисляются из переданного состояния (для входов — состояние ДО действия,
 * для выходов — ПОСЛЕ), поэтому удалённые объекты читаемо подписаны (P1).
 */
export function chipsForAtoms(
  state: Pick<LabState, 'atoms' | 'bonds'>,
  atomIds: string[],
  gone?: boolean,
): LabEventChip[] {
  const ids = atomIds.filter((id) => id in state.atoms);
  if (ids.length === 0) return [];
  const molecules = deriveMolecules(state as LabState);
  // Чип молекулы привязывается к атому с наименьшей позицией в записи atoms
  // (порядок создания — детерминированный): atomIds в компоненте отсортированы
  // лексикографически по UUID, и порядок меняется от запуска к запуску —
  // файл примера (FR-46) нормализуется по id и требует стабильных ссылок.
  const byAtom = new Map<string, (typeof molecules)[number]>();
  for (const molecule of molecules) {
    for (const id of molecule.atomIds) byAtom.set(id, molecule);
  }
  const chips: LabEventChip[] = [];
  const seen = new Set<string>();
  // Позиция атома в записи atoms (порядок создания — детерминированный);
  // чип молекулы привязывается к атому с наименьшей позицией: порядок
  // atomIds в компоненте (сортировка UUID) меняется от запуска к запуску.
  const atomOrder = new Map(Object.keys(state.atoms).map((id, i) => [id, i] as [string, number]));
  for (const id of ids) {
    if (seen.has(id)) continue;
    const molecule = byAtom.get(id);
    if (!molecule) continue;
    const memberIds = molecule.atomIds
      .filter((memberId) => ids.includes(memberId))
      .sort((a, b) => (atomOrder.get(a) ?? 0) - (atomOrder.get(b) ?? 0));
    for (const memberId of memberIds) seen.add(memberId);
    const chipId = memberIds[0];
    if (memberIds.length > 1 || molecule.bondIds.length > 0) {
      chips.push({
        id: chipId,
        label: molecule.formula,
        kind: 'molecule',
        atomIds: memberIds,
        ...(gone ? { gone: true } : {}),
      });
    } else {
      chips.push({
        id: chipId,
        label: state.atoms[chipId].element,
        kind: 'atom',
        atomIds: memberIds,
        ...(gone ? { gone: true } : {}),
      });
    }
  }
  return chips;
}

/** Разница атомов двух состояний: добавленные и удалённые id. */
export function atomDiff(
  before: Pick<LabState, 'atoms'>,
  after: Pick<LabState, 'atoms'>,
): { added: string[]; removed: string[] } {
  const added = Object.keys(after.atoms).filter((id) => !(id in before.atoms));
  const removed = Object.keys(before.atoms).filter((id) => !(id in after.atoms));
  return { added, removed };
}

/**
 * Отметка «зона запускалась» (FR-49): счётчик запусков зоны — производная
 * от журнала, не отдельное состояние (P4).
 */
export function zoneRunCounts(events: LabEvent[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const event of events) {
    if (event.kind === 'reaction' && event.zoneId) {
      counts[event.zoneId] = (counts[event.zoneId] ?? 0) + 1;
    }
  }
  return counts;
}
