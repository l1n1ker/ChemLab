// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest';
import { deriveMolecules, LabStore, zoneInputRect } from './labStore';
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
    // Производные данные не сериализуются; призраков без запуска реакции нет (v0.93).
    expect('ghosts' in (JSON.parse(json) as Record<string, unknown>)).toBe(false);
  });

  it('призраки зоны сериализуются и восстанавливаются: возврат работает после загрузки (v0.93)', () => {
    const lab = labWithContent();
    const zoneId = lab.getSnapshot().zones[0].id;
    // Вода уже собрана на столе; добавляем реагенты во вход зоны и запускаем.
    const zone = lab.getSnapshot().zones[0];
    const h1 = lab.addAtom('H', { x: zone.x + 60, y: zone.y + 80 });
    const h2 = lab.addAtom('H', { x: zone.x + 100, y: zone.y + 80 });
    lab.createBond(h1, h2, 1);
    const h3 = lab.addAtom('H', { x: zone.x + 140, y: zone.y + 80 });
    const h4 = lab.addAtom('H', { x: zone.x + 180, y: zone.y + 80 });
    lab.createBond(h3, h4, 1);
    const o1 = lab.addAtom('O', { x: zone.x + 220, y: zone.y + 80 });
    const o2 = lab.addAtom('O', { x: zone.x + 260, y: zone.y + 80 });
    lab.createBond(o1, o2, 1);
    lab.createBond(o1, o2, 1);
    const input = zoneInputRect(zone);
    const ids = deriveMolecules(lab.getSnapshot())
      .filter((m) => m.substance?.id === 'h2' || m.substance?.id === 'o2')
      .map((m) => m.id);
    const result = lab.runReaction(
      ids,
      { origin: { x: input.x + 20, y: input.y + 20 }, width: 200 },
      zoneId,
    );
    expect(result.ok).toBe(true);
    expect(Object.keys(lab.getSnapshot().ghosts[zoneId].atoms)).toHaveLength(6);

    const json = lab.exportState();
    const raw = JSON.parse(json) as Record<string, unknown>;
    expect(raw.ghosts).toBeDefined();

    const target = new LabStore();
    expect(target.importState(json)).toBe(true);
    // Возврат из файла: продукты убираются, реагенты возвращаются активными.
    expect(target.revertZone(zoneId)).toBe(true);
    expect(target.getSnapshot().ghosts[zoneId]).toBeUndefined();
    const molecules = deriveMolecules(target.getSnapshot());
    expect(molecules.filter((m) => m.substance?.id === 'h2')).toHaveLength(2);
    expect(molecules.filter((m) => m.substance?.id === 'o2')).toHaveLength(1);
  });

  it('круговой цикл: экспорт → импорт → повторный экспорт идентичен (v0.80)', () => {
    const lab = labWithContent();
    lab.addNote({ x: 300, y: 300 });
    const first = lab.exportState({ theme: 'dark' });

    const target = new LabStore();
    expect(target.importState(first)).toBe(true);
    expect(target.exportState({ theme: 'dark' })).toBe(first);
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

describe('FR-23 (v0.80): строгая валидация файла — отказ с причиной, стол не меняется', () => {
  function validFile(): Record<string, unknown> {
    const lab = new LabStore();
    const o = lab.addAtom('O', { x: 100, y: 100 });
    const h = lab.addAtom('H', { x: 160, y: 100 });
    lab.createBond(o, h, 1);
    lab.addZone();
    return JSON.parse(lab.exportState()) as Record<string, unknown>;
  }

  function parseMutated(mutate: (file: Record<string, unknown>) => void) {
    const file = validFile();
    mutate(file as Record<string, unknown>);
    return parseWorkspace(JSON.stringify(file));
  }

  it('атом с неизвестным элементом — отказ с указанием элемента', () => {
    const result = parseMutated((file) => {
      const atoms = (file as unknown as { atoms: Record<string, { element: string }> }).atoms;
      atoms[Object.keys(atoms)[0]].element = 'Xx';
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('atom');
      expect(result.error.detail).toContain('Xx');
    }
  });

  it('id атома не совпадает с ключом записи — отказ', () => {
    const result = parseMutated((file) => {
      const atoms = (file as unknown as { atoms: Record<string, { id: string }> }).atoms;
      const key = Object.keys(atoms)[0];
      atoms[key].id = 'other-id';
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('atom');
  });

  it('координаты атома не числа — отказ', () => {
    const result = parseMutated((file) => {
      const atoms = (file as unknown as { atoms: Record<string, { position: unknown }> }).atoms;
      atoms[Object.keys(atoms)[0]].position = { x: '100', y: null };
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('atom');
  });

  it('заряд атома не целый — отказ', () => {
    const result = parseMutated((file) => {
      const atoms = (file as unknown as { atoms: Record<string, { charge?: number }> }).atoms;
      atoms[Object.keys(atoms)[0]].charge = 1.5;
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('atom');
  });

  it('связь ссылается на несуществующий атом — отказ с указанием связи', () => {
    const result = parseMutated((file) => {
      const bonds = (file as unknown as { bonds: Record<string, { atomIds: string[] }> }).bonds;
      bonds[Object.keys(bonds)[0]].atomIds[1] = 'no-such-atom';
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('bond');
      expect(result.error.detail).toContain('несуществующий атом');
    }
  });

  it('кратность связи вне 1|2|3 — отказ', () => {
    const result = parseMutated((file) => {
      const bonds = (file as unknown as { bonds: Record<string, { order: number }> }).bonds;
      bonds[Object.keys(bonds)[0]].order = 5;
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('bond');
  });

  it('неизвестный тип связи — отказ', () => {
    const result = parseMutated((file) => {
      const bonds = (file as unknown as { bonds: Record<string, { kind: string }> }).bonds;
      bonds[Object.keys(bonds)[0]].kind = 'magic';
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('bond');
  });

  it('зона с неположительной шириной — отказ', () => {
    const result = parseMutated((file) => {
      (file as unknown as { zones: { width: number }[] }).zones[0].width = -10;
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('zone');
  });

  it('дубликат id зоны — отказ', () => {
    const result = parseMutated((file) => {
      const zones = (file as unknown as { zones: { id: string }[] }).zones;
      zones.push({ ...zones[0] });
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('zone');
  });

  it('карточка без текста-строки — отказ', () => {
    const result = parseMutated((file) => {
      (file as unknown as { notes: unknown[] }).notes = [
        { id: 'n1', text: 42, x: 0, y: 0, width: 100, height: 60 },
      ];
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('note');
  });

  it('зона сборки с отрицательным счётчиком — отказ', () => {
    const result = parseMutated((file) => {
      (file as unknown as { builders: unknown[] }).builders = [
        { id: 'b1', x: 0, y: 0, width: 320, height: 200, protons: -1, neutrons: 0, electrons: 0 },
      ];
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('builder');
  });

  it('настройки с неизвестной темой — отказ', () => {
    const result = parseMutated((file) => {
      (file as unknown as { settings: unknown }).settings = { theme: 'blue' };
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('settings');
  });

  it('дескриптор задания без обязательного поля — отказ', () => {
    const result = parseMutated((file) => {
      (file as unknown as { mission: unknown }).mission = {
        id: 'm1',
        topic: 'тема',
        prompt: 'текст',
      };
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('mission');
  });

  it('валидный файл с заданием и зоной сборки проходит целиком', () => {
    const lab = new LabStore();
    const builderId = lab.addBuilder();
    lab.builderAdd(builderId, 'protons', 8);
    const file = JSON.parse(lab.exportState()) as Record<string, unknown>;
    file.mission = { id: 'm1', topic: 'Вода', prompt: 'Соберите', license: 'CC BY 4.0' };
    const result = parseWorkspace(JSON.stringify(file));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.file.builders).toHaveLength(1);
      expect(result.file.mission?.id).toBe('m1');
    }
  });

  it('importState при битом файле не меняет состояние и возвращает false', () => {
    const lab = new LabStore();
    lab.addAtom('O', { x: 10, y: 10 });
    const before = lab.getSnapshot();
    const broken = JSON.stringify({
      format: 'chemlab-workspace',
      version: 1,
      atoms: { a1: { id: 'a1', element: 'Xx', position: { x: 0, y: 0 } } },
      bonds: {},
      zones: [],
    });
    expect(lab.importState(broken)).toBe(false);
    expect(lab.getSnapshot()).toEqual(before);
  });
});
