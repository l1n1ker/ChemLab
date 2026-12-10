// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest';
import { deriveMolecules, LabStore, zoneInputRect } from './labStore';
import { aliveCount, deriveProcessGraph, nodeGone } from './processGraph';

/**
 * FR-49 (v0.92): граф сборки веществ из журнала — узлы-молекулы с формулами,
 * рёбра превращений («O из частиц → O₂», «2 H₂ из Реактивов → H₂O»),
 * дедупликация одинаковых сущностей в один узел с поэкземплярным погашением.
 */

describe('deriveProcessGraph (FR-49): узлы и рёбра сборки веществ', () => {
  it('атомы из Реактивов + связь → узел молекулы с рёбрами от атомов; H слиты в один узел ×2', () => {
    const store = new LabStore();
    const oId = store.addAtom('O', { x: 100, y: 100 });
    store.addAtom('H', { x: 180, y: 100 });
    store.addAtom('H', { x: 260, y: 100 });
    const [h1, h2] = Object.keys(store.getSnapshot().atoms).slice(-2);
    store.createBond(oId, h1, 1);
    store.createBond(oId, h2, 1);

    const graph = deriveProcessGraph(store.getSnapshot().events);
    const water = graph.nodes.find((n) => n.label === 'H2O' && n.kind === 'molecule');
    expect(water).toBeDefined();
    // Дедупликация (v0.92): два атома H из Реактивов — один узел с двумя группами.
    const atoms = graph.nodes.filter((n) => n.kind === 'atom');
    expect(atoms).toHaveLength(2);
    const hydrogens = atoms.find((n) => n.label === 'H');
    expect(hydrogens!.groups).toHaveLength(2);
    expect(aliveCount(hydrogens!)).toBe(2);
    // Рёбра: первая связь захватывает O в промежуточную молекулу OH,
    // вторая — OH и оставшийся H превращаются в H2O.
    const oh = graph.nodes.find((n) => n.label === 'HO');
    expect(oh).toBeDefined();
    expect(graph.edges.some((e) => e.from === oh!.key && e.to === water!.key)).toBe(true);
    expect(graph.edges.some((e) => e.from === hydrogens!.key && e.to === water!.key)).toBe(true);
    expect(
      graph.edges.some(
        (e) => e.from === atoms.find((n) => n.label === 'O')!.key && e.to === oh!.key,
      ),
    ).toBe(true);
    expect(nodeGone(water!)).toBe(false);
    // Раскладка слоями: молекула глубже своих атомов-источников.
    expect(water!.layer).toBeGreaterThan(hydrogens!.layer);
  });

  it('собранный атом → копия → O₂ → реакция в воду: ветка с рёбрами и погашением', () => {
    const store = new LabStore();
    const builderId = store.addBuilder({ x: 0, y: 0 });
    store.builderAdd(builderId, 'protons', 8);
    store.builderAdd(builderId, 'neutrons', 8);
    store.builderAdd(builderId, 'electrons', 8);
    const oId = store.buildAtom(builderId)!;
    store.cloneMolecule(oId);
    const copyId = Object.keys(store.getSnapshot().atoms).at(-1)!;
    store.createBond(oId, copyId, 1);
    store.createBond(oId, copyId, 1);
    // 2 H₂ из Реактивов.
    store.addSubstance('h2', { x: 300, y: 100 });
    store.addSubstance('h2', { x: 420, y: 100 });
    const zoneId = store.addZone({ x: 0, y: 0 });
    const zone = store.getSnapshot().zones[0];
    const reactantIds = deriveMolecules(store.getSnapshot())
      .filter((m) => m.substance?.id === 'h2' || m.substance?.id === 'o2')
      .map((m) => m.id);
    const result = store.runReaction(
      reactantIds,
      {
        origin: { x: zoneInputRect(zone).x + 20, y: zoneInputRect(zone).y + 20 },
        width: 200,
      },
      zoneId,
    );
    expect(result.ok).toBe(true);

    const graph = deriveProcessGraph(store.getSnapshot().events);
    // Собранный атом и его копия слиты в один узел O (две группы).
    const oxygen = graph.nodes.find((n) => n.kind === 'atom' && n.label === 'O');
    expect(oxygen!.groups).toHaveLength(2);
    // Узел O₂: повышение кратности повторяет те же atomIds — экземпляр один.
    const o2 = graph.nodes.find((n) => n.label === 'O2');
    expect(o2!.groups).toHaveLength(1);
    // Рёбра: собранный/скопированный O → O₂ (self-петли отсутствуют).
    expect(graph.edges.some((e) => e.from === oxygen!.key && e.to === o2!.key)).toBe(true);
    // Две H₂ из Реактивов — один узел ×2; после реакции обе израсходованы.
    const h2 = graph.nodes.find((n) => n.label === 'H2');
    expect(h2!.groups).toHaveLength(2);
    expect(nodeGone(h2!)).toBe(true);
    expect(nodeGone(o2!)).toBe(true);
    // Продукты воды живы: один узел H2O с двумя экземплярами.
    const waters = graph.nodes.filter((n) => n.label === 'H2O');
    expect(waters).toHaveLength(1);
    expect(aliveCount(waters[0])).toBe(2);
    // Рёбра от реагентов к продуктам реакции.
    expect(graph.edges.some((e) => e.from === h2!.key && e.to === waters[0].key)).toBe(true);
    expect(graph.edges.some((e) => e.from === o2!.key && e.to === waters[0].key)).toBe(true);
  });

  it('удаление гасит узел; undo не стирает граф (честная история)', () => {
    const store = new LabStore();
    store.addSubstance('h2o', { x: 100, y: 100 });
    const moleculeId = deriveMolecules(store.getSnapshot())[0].id;
    store.removeMolecule(moleculeId);
    let graph = deriveProcessGraph(store.getSnapshot().events);
    const water = graph.nodes.find((n) => n.label === 'H2O');
    expect(nodeGone(water!)).toBe(true);
    store.undo();
    graph = deriveProcessGraph(store.getSnapshot().events);
    // События не откатились: узел и событие remove остались в истории.
    expect(graph.nodes.find((n) => n.label === 'H2O')).toBeDefined();
    expect(store.getSnapshot().events.at(-1)!.kind).toBe('undo');
  });
});
