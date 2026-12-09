// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest';
import { deriveMolecules, LabStore } from './labStore';

describe('FR-47 (v0.85): отмена последнего деструктивного действия', () => {
  it('удаление молекулы → undo: молекула восстановлена на прежнем месте со всеми связями', () => {
    const lab = new LabStore();
    const o = lab.addAtom('O', { x: 100, y: 100 });
    const h1 = lab.addAtom('H', { x: 40, y: 100 });
    const h2 = lab.addAtom('H', { x: 160, y: 100 });
    lab.createBond(o, h1, 1);
    lab.createBond(o, h2, 1);
    const moleculeId = deriveMolecules(lab.getSnapshot())[0].id;
    expect(lab.getSnapshot().undoDepth).toBe(0);

    lab.removeMolecule(moleculeId);
    expect(Object.keys(lab.getSnapshot().atoms)).toHaveLength(0);
    expect(lab.getSnapshot().undoDepth).toBe(1);

    lab.undo();
    const state = lab.getSnapshot();
    expect(state.undoDepth).toBe(0);
    expect(Object.keys(state.atoms)).toHaveLength(3);
    expect(Object.keys(state.bonds)).toHaveLength(2);
    expect(state.atoms[o].position).toEqual({ x: 100, y: 100 });
    expect(deriveMolecules(state)[0].formula).toBe('H2O');
  });

  it('удаление связи и атома отменяются; undo без истории — no-op', () => {
    const lab = new LabStore();
    const o = lab.addAtom('O', { x: 100, y: 100 });
    const h = lab.addAtom('H', { x: 40, y: 100 });
    lab.createBond(o, h, 1);
    const bondId = Object.keys(lab.getSnapshot().bonds)[0];

    lab.breakBond(bondId);
    expect(Object.keys(lab.getSnapshot().bonds)).toHaveLength(0);
    lab.undo();
    expect(Object.keys(lab.getSnapshot().bonds)).toHaveLength(1);

    // Повторная отмена без нового деструктивного действия — no-op.
    lab.undo();
    expect(Object.keys(lab.getSnapshot().bonds)).toHaveLength(1);

    lab.removeAtom(h);
    lab.undo();
    expect(lab.getSnapshot().atoms[h].element).toBe('H');
  });

  it('удаление зоны реакции → undo: зона восстановлена, содержимое возвращается внутрь', () => {
    const lab = new LabStore();
    const zoneId = lab.addZone({ x: 40, y: 380 });
    const o = lab.addAtom('O', { x: 100, y: 450 });
    void o;

    lab.removeZone(zoneId);
    expect(lab.getSnapshot().zones).toHaveLength(0);
    // FR-13: содержимое при удалении зоны остаётся на столе.
    expect(Object.keys(lab.getSnapshot().atoms)).toHaveLength(1);

    lab.undo();
    const state = lab.getSnapshot();
    expect(state.zones).toHaveLength(1);
    expect(state.zones[0].id).toBe(zoneId);
    expect(Object.keys(state.atoms)).toHaveLength(1);
  });

  it('глубина 1: отменяется только последнее деструктивное действие', () => {
    const lab = new LabStore();
    const noteId = lab.addNote({ x: 10, y: 10 });
    const builderId = lab.addBuilder();

    lab.removeNote(noteId);
    lab.removeBuilder(builderId);

    lab.undo();
    // Восстановлена только зона сборки (последнее действие), заметка — нет.
    expect(lab.getSnapshot().builders).toHaveLength(1);
    expect(lab.getSnapshot().notes).toHaveLength(0);
  });

  it('загрузка файла сбрасывает историю отмены', () => {
    const lab = new LabStore();
    const h = lab.addAtom('H', { x: 10, y: 10 });
    lab.removeAtom(h);
    expect(lab.getSnapshot().undoDepth).toBe(1);

    const lab2 = new LabStore();
    lab2.importState(lab.exportState());
    expect(lab2.getSnapshot().undoDepth).toBe(0);
    lab2.undo();
    expect(Object.keys(lab2.getSnapshot().atoms)).toHaveLength(0);
  });

  it('глубокий снапшот (review #2): undo восстанавливает вложенные структуры независимыми объектами', () => {
    const lab = new LabStore();
    const zoneId = lab.addZone({ x: 40, y: 380 });
    const noteId = lab.addNote({ x: 20, y: 20 });
    lab.updateNoteText(noteId, 'исходный текст');

    lab.removeNote(noteId);
    lab.undo();
    const restored = lab.getSnapshot().notes[0];

    // Вложенное содержимое на месте…
    expect(restored.text).toBe('исходный текст');
    // …и это независимая копия: поздняя мутация снапшота не протекла бы в состояние.
    lab.updateNoteText(noteId, 'изменено после undo');
    expect(lab.getSnapshot().notes[0].text).toBe('изменено после undo');

    // Вторая деструктивная операция перезаписывает снапшот глубокой копией:
    // отмена удаления зоны восстанавливает именно состояние на момент удаления.
    lab.removeZone(zoneId);
    lab.undo();
    expect(lab.getSnapshot().zones).toHaveLength(1);
    expect(lab.getSnapshot().notes[0].text).toBe('изменено после undo');
  });
});
