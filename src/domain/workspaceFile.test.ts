// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest';
import { LabStore, deriveMolecules } from './labStore';
import { parseWorkspace, serializeWorkspace } from './workspaceFile';

describe('FR-23: файл рабочего пространства — сериализация и восстановление', () => {
  function labWithContent() {
    const lab = new LabStore();
    const o = lab.addAtom('O', { x: 100, y: 100 });
    const h1 = lab.addAtom('H', { x: 40, y: 100 });
    const h2 = lab.addAtom('H', { x: 160, y: 100 });
    lab.createBond(o, h1, 1);
    lab.createBond(o, h2, 1);
    const zoneId = lab.addZone();
    lab.renameZone(zoneId, 'Получение воды');
    return lab;
  }

  it('экспорт → импорт: стол восстановлен полностью — объекты, позиции, зона с названием', () => {
    const lab = labWithContent();
    const json = lab.exportState({ layout: 'iupac', theme: 'dark' });

    const target = new LabStore();
    expect(target.importState(json)).toBe(true);

    const state = target.getSnapshot();
    expect(Object.keys(state.atoms)).toHaveLength(3);
    expect(Object.keys(state.bonds)).toHaveLength(2);
    expect(state.atoms[Object.keys(state.atoms)[0]].position).toEqual({ x: 100, y: 100 });
    expect(state.zones).toHaveLength(1);
    expect(state.zones[0].title).toBe('Получение воды');
    // Молекулы выводятся заново из атомов и связей.
    const molecules = deriveMolecules(state);
    expect(molecules).toHaveLength(1);
    expect(molecules[0].substance?.id).toBe('h2o');

    const parsed = parseWorkspace(json);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.file.settings).toEqual({ layout: 'iupac', theme: 'dark' });
      expect(parsed.file.notes).toEqual([]);
    }
    // Призраки и производные данные не сериализуются.
    expect('ghosts' in (JSON.parse(json) as Record<string, unknown>)).toBe(false);
  });

  it('невалидный файл отклонён, состояние не изменено', () => {
    const lab = labWithContent();
    expect(lab.importState('{broken')).toBe(false);
    expect(lab.importState('{"format":"other"}')).toBe(false);
    expect(lab.importState('{"format":"chemlab-workspace","version":2}')).toBe(false);
    expect(Object.keys(lab.getSnapshot().atoms)).toHaveLength(3);
  });

  it('serializeWorkspace без настроек — settings пуст, notes пуст', () => {
    const lab = new LabStore();
    const file = serializeWorkspace(lab.getSnapshot());
    expect(file.format).toBe('chemlab-workspace');
    expect(file.version).toBe(1);
    expect(file.settings).toEqual({});
    expect(file.notes).toEqual([]);
  });
});
