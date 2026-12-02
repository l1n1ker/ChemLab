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

describe('FR-35: текстовые карточки — команды и файл рабочего пространства', () => {
  it('создание, редактирование текста, перенос, размер, удаление', () => {
    const lab = new LabStore();
    const id = lab.addNote({ x: 100, y: 120 });
    lab.updateNoteText(id, 'Получите воду');
    lab.moveNoteBy(id, { x: 40, y: -20 });
    lab.resizeNote(id, 300, 140);

    const note = lab.getSnapshot().notes[0];
    expect(note.text).toBe('Получите воду');
    expect(note.x).toBe(140);
    expect(note.y).toBe(100);
    expect(note.width).toBe(300);
    expect(note.height).toBe(140);

    // Минимальный размер.
    lab.resizeNote(id, 10, 10);
    expect(lab.getSnapshot().notes[0].width).toBe(120);
    expect(lab.getSnapshot().notes[0].height).toBe(60);

    lab.removeNote(id);
    expect(lab.getSnapshot().notes).toHaveLength(0);
  });

  it('карточки сериализуются в файл и восстанавливаются при загрузке', () => {
    const lab = new LabStore();
    const id = lab.addNote({ x: 80, y: 90 });
    lab.updateNoteText(id, 'Условие задачи');

    const target = new LabStore();
    expect(target.importState(lab.exportState())).toBe(true);
    const notes = target.getSnapshot().notes;
    expect(notes).toHaveLength(1);
    expect(notes[0].text).toBe('Условие задачи');
    expect(notes[0].x).toBe(80);
    expect(notes[0].y).toBe(90);
  });
});
