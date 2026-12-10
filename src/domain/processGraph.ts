// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import type { LabEvent, LabEventChip, LabEventKind } from './events';

/**
 * FR-49 (v0.92): граф процесса сборки веществ — выводится из журнала событий.
 * Узлы — химические объекты (атомы и молекулы с формулами), рёбра —
 * превращения: «из частиц собран O → O₂», «2 H₂ из Реактивов → H₂O».
 * Одинаковые сущности не дублируются: три атома H из «Реактивов» — один
 * узел H с бейджем «×3», два продукта H₂O реакции — узел H₂O с «×2»;
 * экземпляры (groups) отслеживаются раздельно, погашение — поэкземплярно.
 * Раскладка — слоями слева направо: слой узла = длина длиннейшего пути
 * от корня (правило горизонта-хронологии отменено, граф читается как
 * диаграмма процесса в стиле pyvis/networkx).
 */

export interface ProcessNode {
  /** Стабильный ключ узла: «node-<порядковый номер>». */
  key: string;
  label: string;
  kind: 'atom' | 'molecule';
  /** Экземпляры слитой сущности: атомы каждой группы (дедупликация, v0.92). */
  groups: string[][];
  /** Поэкземплярное погашение: объект удалён, израсходован или разобран. */
  gone: boolean[];
  /** Подсказка этапа (kind события-источника: «из Реактивов», «копия», …). */
  hint: LabEventKind;
  /** Id реакции для подсказок «реакция …»/«разложение …». */
  reactionId?: string;
  /** Слой графа (длина длиннейшего пути от корня; корни — слой 0). */
  layer: number;
  /** Строка внутри слоя (порядок появления). */
  row: number;
  /** Индекс первого события, породившего узел (детерминированная сортировка). */
  eventIndex: number;
  /** Все атомы узла (объединение групп) — для подсветки на столе. */
  atomIds: string[];
}

export interface ProcessEdge {
  from: string;
  to: string;
}

export interface ProcessGraph {
  nodes: ProcessNode[];
  edges: ProcessEdge[];
}

/** Чипы события, относящиеся к входам/выходам (по пересечению atomIds). */
function chipsOf(chips: LabEventChip[], ids: string[]): LabEventChip[] {
  const set = new Set(ids);
  return chips.filter((chip) => (chip.atomIds ?? [chip.id]).some((id) => set.has(id)));
}

export function deriveProcessGraph(events: LabEvent[]): ProcessGraph {
  const nodes: ProcessNode[] = [];
  const byKey = new Map<string, ProcessNode>();
  // Дедупликация: одинаковая сущность (label + kind) сливается в один узел.
  const byEntity = new Map<string, ProcessNode>();
  // Последний узел, содержащий атом: переиспользование атома связывает этапы.
  const current = new Map<string, string>();
  const edgeSet = new Set<string>();
  const edges: ProcessEdge[] = [];

  events.forEach((event, eventIndex) => {
    // Ключи узлов-входов фиксируются ДО создания выходов: события вроде
    // «разбор» (inputs = outputs) не должны гасить свои же новые узлы.
    const inputKeyOf = new Map<string, string>();
    for (const atomId of event.inputs) {
      const key = current.get(atomId);
      if (key) inputKeyOf.set(atomId, key);
    }

    // Группировка выходов по чипам: чип молекулы (максимальная группа)
    // покрывает свои атомы, остальные — атомные чипы.
    const candidateChips = event.chips
      .filter((c) => !c.gone)
      .sort((a, b) => (b.atomIds?.length ?? 1) - (a.atomIds?.length ?? 1));
    const groups: { label: string; kind: 'atom' | 'molecule'; atomIds: string[] }[] = [];
    const covered = new Set<string>();
    for (const chip of candidateChips) {
      const atomIds = (chip.atomIds ?? [chip.id]).filter(
        (id) => event.outputs.includes(id) && !covered.has(id),
      );
      if (atomIds.length === 0) continue;
      for (const id of atomIds) covered.add(id);
      groups.push({
        label: chip.label,
        kind: atomIds.length > 1 || chip.kind === 'molecule' ? 'molecule' : 'atom',
        atomIds,
      });
    }

    // Узлы-выходы: слияние с существующим узлом той же сущности либо новый.
    const outputKeys: string[] = [];
    for (const group of groups) {
      const entityKey = `${group.kind}:${group.label}`;
      let node = byEntity.get(entityKey);
      if (!node) {
        node = {
          key: `node-${nodes.length + 1}`,
          label: group.label,
          kind: group.kind,
          groups: [],
          gone: [],
          hint: event.kind,
          ...(event.reactionId !== undefined ? { reactionId: event.reactionId } : {}),
          layer: 0,
          row: 0,
          eventIndex,
          atomIds: [],
        };
        nodes.push(node);
        byKey.set(node.key, node);
        byEntity.set(entityKey, node);
      }
      // Повторная связь на той же молекуле порождает те же atomIds — не считаем
      // её новым экземпляром (бейдж ×N отражает реальные объекты).
      if (
        !node.groups.some(
          (g) => g.length === group.atomIds.length && g.every((id) => group.atomIds.includes(id)),
        )
      ) {
        node.groups.push(group.atomIds);
        node.gone.push(false);
        node.atomIds.push(...group.atomIds);
      }
      outputKeys.push(node.key);
      for (const atomId of group.atomIds) current.set(atomId, node.key);
    }

    // Рёбра превращения: от узлов-источников к узлам-результатам
    // (без самопетель: копия атома сливается с узлом-источником).
    for (const from of new Set(inputKeyOf.values())) {
      for (const to of new Set(outputKeys)) {
        if (from === to) continue;
        const id = `${from}|${to}`;
        if (!edgeSet.has(id)) {
          edgeSet.add(id);
          edges.push({ from, to });
        }
      }
    }

    // Погашение экземпляров-входов: remove, reaction/decompose/revert
    // (призраки), unbond и dismantle (молекула распалась).
    const inputChips = chipsOf(event.chips, event.inputs);
    const goneIds = new Set(inputChips.filter((c) => c.gone).flatMap((c) => c.atomIds ?? [c.id]));
    for (const [atomId, key] of inputKeyOf) {
      if (goneIds.has(atomId) || event.kind === 'remove') {
        const node = byKey.get(key);
        if (!node) continue;
        const index = node.groups.findIndex((g) => g.includes(atomId));
        if (index >= 0) node.gone[index] = true;
      }
    }
  });

  // Слои графа: layer = длина длиннейшего пути от корня по рёбрам.
  // Циклы невозможны (события упорядочены по seq), самопетли отфильтрованы.
  const layers = new Map<string, number>();
  const layerOf = (key: string, seen: Set<string>): number => {
    const cached = layers.get(key);
    if (cached !== undefined) return cached;
    if (seen.has(key)) return 0;
    seen.add(key);
    let layer = 0;
    for (const edge of edges) {
      if (edge.to === key) layer = Math.max(layer, layerOf(edge.from, seen) + 1);
    }
    seen.delete(key);
    layers.set(key, layer);
    return layer;
  };
  for (const node of nodes) node.layer = layerOf(node.key, new Set());
  // Строки внутри слоя: порядок появления (eventIndex, затем порядок узла).
  const byLayer = new Map<number, ProcessNode[]>();
  for (const node of nodes) {
    const list = byLayer.get(node.layer) ?? [];
    list.push(node);
    byLayer.set(node.layer, list);
  }
  for (const list of byLayer.values()) {
    list.sort((a, b) => a.eventIndex - b.eventIndex || a.key.localeCompare(b.key));
    list.forEach((node, row) => {
      node.row = row;
    });
  }

  return { nodes, edges };
}

/** Живые экземпляры узла (для бейджа «×N»). */
export function aliveCount(node: ProcessNode): number {
  return node.gone.filter((g) => !g).length;
}

/** Узел полностью погашен (все экземпляры удалены/израсходованы). */
export function nodeGone(node: ProcessNode): boolean {
  return node.gone.length > 0 && node.gone.every(Boolean);
}
