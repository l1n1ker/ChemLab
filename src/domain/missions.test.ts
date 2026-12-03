// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

/**
 * FR-36: движок заданий — критерии приёмки предиката «рассчитай»,
 * лицензионный контракт дескриптора (v0.32), задание = файл рабочего
 * пространства с дескриптором `mission` (v0.35).
 */

import { describe, expect, it } from 'vitest';
import { LabStore } from './labStore';
import {
  matchesCalculate,
  MissionEngine,
  type MissionTree,
  type TaskDescriptor,
} from './missions';
import { parseWorkspace } from './workspaceFile';
import indexJson from '../../content/missions/index.json';
import waterTaskRaw from '../../content/missions/water/01-moles-36g.json?raw';

const tree = indexJson as MissionTree;

function waterTask(): TaskDescriptor {
  const parsed = parseWorkspace(waterTaskRaw);
  if (!parsed.ok || !parsed.file.mission) throw new Error('Файл задания не разобран');
  return parsed.file.mission;
}

/** Эмуляция пересчёта конвертера: масса m г воды. */
function reportWaterMass(store: LabStore, grams: number): void {
  store.reportCalculation({
    substanceId: 'h2o',
    editedField: 'mass',
    values: {
      mass: grams,
      moles: grams / 18.015,
      molecules: (grams / 18.015) * 6.022e23,
      volume: (grams / 18.015) * 22.4,
    },
  });
}

describe('FR-36: предикат «рассчитай»', () => {
  it('задание не выполнено до пересчёта конвертера', () => {
    const engine = new MissionEngine(new LabStore());
    engine.startTask(waterTask());
    expect(engine.getSnapshot().done).toBe(false);
  });

  it('Given вода и масса 36 г, When пересчёт в конвертере, Then задание засчитано (2 моль)', () => {
    const store = new LabStore();
    const engine = new MissionEngine(store);
    engine.startTask(waterTask());

    reportWaterMass(store, 36);

    expect(engine.getSnapshot().done).toBe(true);
    expect(engine.getSnapshot().completedIds).toEqual(['water-moles-36g']);
  });

  it('When введена другая масса (18 г → 1 моль), Then задание не засчитано', () => {
    const store = new LabStore();
    const engine = new MissionEngine(store);
    engine.startTask(waterTask());

    reportWaterMass(store, 18);

    expect(engine.getSnapshot().done).toBe(false);
  });

  it('When пересчитано другое вещество, Then задание не засчитано', () => {
    const store = new LabStore();
    const engine = new MissionEngine(store);
    engine.startTask(waterTask());

    store.reportCalculation({
      substanceId: 'co2',
      editedField: 'mass',
      values: { mass: 36, moles: 36 / 44.01, molecules: 0, volume: 0 },
    });

    expect(engine.getSnapshot().done).toBe(false);
  });

  it('When ученик вводит ответ в поле «моль» напрямую, Then не засчитано (нужен ввод данного)', () => {
    const store = new LabStore();
    const engine = new MissionEngine(store);
    engine.startTask(waterTask());

    store.reportCalculation({
      substanceId: 'h2o',
      editedField: 'moles',
      values: { mass: 36, moles: 2, molecules: 0, volume: 0 },
    });

    expect(engine.getSnapshot().done).toBe(false);
  });

  it('допуски: 35,7 г воды — в пределах inputTolerance, результат 1,98 моль — в пределах resultTolerance', () => {
    const store = new LabStore();
    const engine = new MissionEngine(store);
    engine.startTask(waterTask());

    reportWaterMass(store, 35.7);

    expect(engine.getSnapshot().done).toBe(true);
  });
});

describe('FR-36: управление заданием и отметка в карточке (v0.36)', () => {
  it('при выполнении отметка дописывается в карточку условия (noteId) и попадает в файл', () => {
    const store = new LabStore();
    store.importState(waterTaskRaw);
    const engine = new MissionEngine(store);
    engine.startTask(waterTask());

    reportWaterMass(store, 36);

    const note = store.getSnapshot().notes.find((n) => n.id === 'task-note');
    expect(note?.text).toContain('✅ Верно! Задание выполнено.');
    // Отметка сериализуется вместе со столом.
    expect(store.exportState()).toContain('Верно! Задание выполнено.');
  });

  it('stop() отписывается от событий; выполненные за сессию сохраняются', () => {
    const store = new LabStore();
    const engine = new MissionEngine(store);
    engine.startTask(waterTask());
    reportWaterMass(store, 36);
    engine.stop();

    reportWaterMass(store, 36);

    expect(engine.getSnapshot().task).toBeNull();
    expect(engine.getSnapshot().completedIds).toEqual(['water-moles-36g']);
  });
});

describe('FR-36 (v0.35): задание = файл рабочего пространства', () => {
  it('индекс дерева ссылается на существующую тему и файл задания', () => {
    expect(tree.topics.length).toBeGreaterThan(0);
    const task = tree.topics[0].tasks[0];
    expect(task.id).toBe('water-moles-36g');
    expect(task.file).toBe('water/01-moles-36g.json');
  });

  it('файл задания — валидное рабочее пространство с водой, карточкой условия и дескриптором mission', () => {
    const parsed = parseWorkspace(waterTaskRaw);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    // На столе — молекула воды (3 атома, 2 связи).
    expect(Object.keys(parsed.file.atoms)).toHaveLength(3);
    expect(Object.keys(parsed.file.bonds)).toHaveLength(2);
    expect(parsed.file.mission?.id).toBe('water-moles-36g');
    // v0.36: условие — предзаполненная карточка на столе, дескриптор ссылается на неё.
    const note = parsed.file.notes.find((n) => n.id === parsed.file.mission?.noteId);
    expect(note?.text).toContain('ЗАДАНИЕ');
    expect(note?.text).toContain('OpenStax');
  });

  it('заимствованная задача несёт source, license CC BY 4.0 и атрибуцию с пометкой перевода (v0.32)', () => {
    const task = waterTask();
    expect(task.license).toBe('CC BY 4.0');
    expect(task.source?.name).toContain('OpenStax');
    expect(task.source?.url).toMatch(/^https:\/\/openstax\.org\//);
    expect(task.attribution).toContain('Адаптированный перевод');
  });

  it('цель-предикат задачи про воду самосогласован (36 г → 2 моль)', () => {
    const target = waterTask().target;
    expect(target.substanceId).toBe('h2o');
    expect(target.inputField).toBe('mass');
    expect(target.inputValue).toBe(36);
    expect(target.resultField).toBe('moles');
    expect(target.resultValue).toBe(2);
    expect(
      matchesCalculate(target, {
        type: 'calculation',
        substanceId: 'h2o',
        editedField: 'mass',
        values: { mass: 36, moles: 36 / 18.015, molecules: 0, volume: 0 },
      }),
    ).toBe(true);
  });
});
