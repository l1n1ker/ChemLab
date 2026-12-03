// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

/**
 * FR-36: движок заданий — критерии приёмки предиката «рассчитай» (v0.34),
 * лицензионный контракт дескриптора (v0.32).
 */

import { describe, expect, it } from 'vitest';
import { LabStore } from './labStore';
import { matchesCalculate, MissionEngine, type MissionPack } from './missions';
import waterPackJson from '../../content/missions/water.json';

const waterPack = waterPackJson as MissionPack;

function packWithTwoTasks(): MissionPack {
  return {
    ...waterPack,
    tasks: [waterPack.tasks[0], { ...waterPack.tasks[0], id: 'second' }],
  };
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
  it('задача не выполнена до пересчёта конвертера', () => {
    const engine = new MissionEngine(new LabStore());
    engine.startPack(waterPack);
    expect(engine.getSnapshot().done).toHaveLength(0);
    expect(engine.getSnapshot().finished).toBe(false);
  });

  it('Given вода и масса 36 г, When пересчёт в конвертере, Then задача засчитана (2 моль)', () => {
    const store = new LabStore();
    const engine = new MissionEngine(store);
    engine.startPack(waterPack);

    reportWaterMass(store, 36);

    expect(engine.getSnapshot().done).toEqual(['water-moles-36g']);
    expect(engine.getSnapshot().finished).toBe(true);
  });

  it('When введена другая масса (18 г → 1 моль), Then задача не засчитана', () => {
    const store = new LabStore();
    const engine = new MissionEngine(store);
    engine.startPack(waterPack);

    reportWaterMass(store, 18);

    expect(engine.getSnapshot().done).toHaveLength(0);
  });

  it('When пересчитано другое вещество, Then задача не засчитана', () => {
    const store = new LabStore();
    const engine = new MissionEngine(store);
    engine.startPack(waterPack);

    store.reportCalculation({
      substanceId: 'co2',
      editedField: 'mass',
      values: { mass: 36, moles: 36 / 44.01, molecules: 0, volume: 0 },
    });

    expect(engine.getSnapshot().done).toHaveLength(0);
  });

  it('When ученик вводит ответ в поле «моль» напрямую, Then не засчитано (нужен ввод данного)', () => {
    const store = new LabStore();
    const engine = new MissionEngine(store);
    engine.startPack(waterPack);

    store.reportCalculation({
      substanceId: 'h2o',
      editedField: 'moles',
      values: { mass: 36, moles: 2, molecules: 0, volume: 0 },
    });

    expect(engine.getSnapshot().done).toHaveLength(0);
  });

  it('допуски: 35,7 г воды — в пределах inputTolerance, результат 1,98 моль — в пределах resultTolerance', () => {
    const store = new LabStore();
    const engine = new MissionEngine(store);
    engine.startPack(waterPack);

    reportWaterMass(store, 35.7);

    expect(engine.getSnapshot().done).toEqual(['water-moles-36g']);
  });

  it('после выполнения первой задачи движок переходит к следующей, подсказки сбрасываются', () => {
    const store = new LabStore();
    const engine = new MissionEngine(store);
    engine.startPack(packWithTwoTasks());
    engine.useHint();

    reportWaterMass(store, 36);

    const state = engine.getSnapshot();
    expect(state.done).toEqual(['water-moles-36g']);
    expect(state.finished).toBe(false);
    expect(state.taskIndex).toBe(1);
    expect(state.hintsShown).toBe(0);
    expect(engine.currentTask()?.id).toBe('second');
  });
});

describe('FR-36: подсказки и управление пакетом', () => {
  it('подсказки открываются по одной и не выходят за пределы списка', () => {
    const engine = new MissionEngine(new LabStore());
    engine.startPack(waterPack);

    engine.useHint();
    engine.useHint();
    engine.useHint();
    engine.useHint();

    expect(engine.getSnapshot().hintsShown).toBe(3);
  });

  it('stop() отписывается от событий: дальнейшие пересчёты не засчитываются', () => {
    const store = new LabStore();
    const engine = new MissionEngine(store);
    engine.startPack(waterPack);
    engine.stop();

    reportWaterMass(store, 36);

    expect(engine.getSnapshot().pack).toBeNull();
    expect(engine.getSnapshot().done).toHaveLength(0);
  });
});

describe('FR-36 (v0.32): лицензионный контракт контента', () => {
  it('заимствованная задача несёт source, license CC BY 4.0 и атрибуцию с пометкой перевода', () => {
    for (const task of waterPack.tasks) {
      expect(task.license).toBe('CC BY 4.0');
      expect(task.source?.name).toContain('OpenStax');
      expect(task.source?.url).toMatch(/^https:\/\/openstax\.org\//);
      expect(task.attribution).toContain('Адаптированный перевод');
    }
  });

  it('цель-предикат задачи про воду соответствует спеке пакета (36 г → 2 моль)', () => {
    const target = waterPack.tasks[0].target;
    expect(target.substanceId).toBe('h2o');
    expect(target.inputField).toBe('mass');
    expect(target.inputValue).toBe(36);
    expect(target.resultField).toBe('moles');
    expect(target.resultValue).toBe(2);
    // Молярная масса воды в каталоге даёт ровно 2 моль для 36 г — предикат самосогласован.
    expect(matchesCalculate(target, {
      type: 'calculation',
      substanceId: 'h2o',
      editedField: 'mass',
      values: { mass: 36, moles: 36 / 18.015, molecules: 0, volume: 0 },
    })).toBe(true);
  });
});
