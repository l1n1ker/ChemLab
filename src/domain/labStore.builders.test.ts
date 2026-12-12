// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest';
import { LabStore } from './labStore';

describe('FR-44 (v0.61): зона сборки атома', () => {
  it('«Собрать»: 8p + 8n + 10e → атом O с зарядом −2 на столе', () => {
    const lab = new LabStore();
    const builderId = lab.addBuilder();
    lab.builderAdd(builderId, 'protons', 8);
    lab.builderAdd(builderId, 'neutrons', 8);
    lab.builderAdd(builderId, 'electrons', 10);

    const atomId = lab.buildAtom(builderId);
    expect(atomId).not.toBeNull();
    const atom = lab.getSnapshot().atoms[atomId!];
    expect(atom.element).toBe('O');
    expect(atom.charge).toBe(-2);
  });

  it('счётчики частиц не уходят в минус; без протонов сборка невозможна', () => {
    const lab = new LabStore();
    const builderId = lab.addBuilder();
    lab.builderAdd(builderId, 'electrons', 3);
    lab.builderAdd(builderId, 'electrons', -5);
    expect(lab.getSnapshot().builders[0].electrons).toBe(0);
    expect(lab.buildAtom(builderId)).toBeNull();
  });

  it('ввод от руки (v0.98): builderSet устанавливает значение, минус и дробь нормализуются', () => {
    const lab = new LabStore();
    const builderId = lab.addBuilder();
    lab.builderSet(builderId, 'protons', 26);
    lab.builderSet(builderId, 'neutrons', 30);
    lab.builderSet(builderId, 'electrons', 26);
    expect(lab.buildAtom(builderId)).not.toBeNull();
    expect(lab.getSnapshot().atoms[Object.keys(lab.getSnapshot().atoms)[0]].element).toBe('Fe');
    lab.builderSet(builderId, 'protons', -3);
    expect(lab.getSnapshot().builders[0].protons).toBe(0);
    lab.builderSet(builderId, 'electrons', 5.9);
    expect(lab.getSnapshot().builders[0].electrons).toBe(5);
  });

  it('«Разобрать»: атом внутри зоны возвращается частицами (по основному изотопу)', () => {
    const lab = new LabStore();
    const builderId = lab.addBuilder(); // (40, 380, 340, 280)
    const atomId = lab.addAtom('O', { x: 100, y: 450 }); // внутри зоны
    lab.createBond(atomId, lab.addAtom('H', { x: 160, y: 450 }), 1, 'covalent');

    expect(lab.dismantleAtom(atomId, builderId)).toBe(true);
    const builder = lab.getSnapshot().builders[0];
    expect(builder.protons).toBe(8);
    expect(builder.neutrons).toBe(8);
    expect(builder.electrons).toBe(8);
    expect(lab.getSnapshot().atoms[atomId]).toBeUndefined();
    expect(Object.keys(lab.getSnapshot().bonds)).toHaveLength(0);
  });

  it('v0.83 (issue #1): разбор в непустой зоне заменяет содержимое, а не складывает', () => {
    const lab = new LabStore();
    const builderId = lab.addBuilder();
    lab.builderAdd(builderId, 'protons', 6);
    lab.builderAdd(builderId, 'neutrons', 6);
    lab.builderAdd(builderId, 'electrons', 6);
    const atomId = lab.addAtom('O', { x: 100, y: 450 });

    expect(lab.dismantleAtom(atomId, builderId)).toBe(true);
    const builder = lab.getSnapshot().builders[0];
    // Замена, а не 6+8=14: «третьего атома» не возникает.
    expect(builder.protons).toBe(8);
    expect(builder.neutrons).toBe(8);
    expect(builder.electrons).toBe(8);
  });

  it('атом вне зоны разобрать нельзя', () => {
    const lab = new LabStore();
    const builderId = lab.addBuilder();
    const atomId = lab.addAtom('O', { x: 900, y: 900 });
    expect(lab.dismantleAtom(atomId, builderId)).toBe(false);
  });

  it('файл рабочего пространства: заряд и зоны сборки сохраняются (FR-23)', () => {
    const lab = new LabStore();
    const builderId = lab.addBuilder();
    lab.builderAdd(builderId, 'protons', 8);
    lab.builderAdd(builderId, 'neutrons', 8);
    lab.builderAdd(builderId, 'electrons', 10);
    lab.buildAtom(builderId);

    const json = lab.exportState();
    const lab2 = new LabStore();
    expect(lab2.importState(json)).toBe(true);
    const state = lab2.getSnapshot();
    expect(state.builders).toHaveLength(1);
    expect(state.builders[0].protons).toBe(8);
    const atom = Object.values(state.atoms)[0];
    expect(atom.element).toBe('O');
    expect(atom.charge).toBe(-2);
  });
});
