// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest';
import {
  deriveMolecules,
  LabStore,
  moleculeIdsInRect,
  zoneInputRect,
  zoneResultRect,
} from './labStore';

describe('FR-13 (v0.22): зоны-явления', () => {
  it('по умолчанию зон нет; addZone создаёт зону с геометрией по умолчанию', () => {
    const lab = new LabStore();
    expect(lab.getSnapshot().zones).toHaveLength(0);
    const id = lab.addZone();
    const zones = lab.getSnapshot().zones;
    expect(zones).toHaveLength(1);
    expect(zones[0].id).toBe(id);
    expect(zones[0].title).toBe('');
    expect(zones[0].width).toBe(480);
    expect(zones[0].height).toBe(260);
  });

  it('removeZone удаляет зону; молекулы остаются на столе', () => {
    const lab = new LabStore();
    const zoneId = lab.addZone();
    lab.addSubstance('h2o', { x: 60, y: 450 });
    lab.removeZone(zoneId);
    expect(lab.getSnapshot().zones).toHaveLength(0);
    expect(Object.keys(lab.getSnapshot().atoms)).toHaveLength(3);
  });

  it('renameZone сохраняет пользовательское название', () => {
    const lab = new LabStore();
    const zoneId = lab.addZone();
    lab.renameZone(zoneId, 'Получение воды горением');
    expect(lab.getSnapshot().zones[0].title).toBe('Получение воды горением');
  });

  it('zoneInputRect/zoneResultRect: вход слева, результат справа под заголовком', () => {
    const rect = { x: 40, y: 380, width: 480, height: 260 };
    expect(zoneInputRect(rect)).toEqual({ x: 40, y: 412, width: 240, height: 228 });
    expect(zoneResultRect(rect)).toEqual({ x: 280, y: 412, width: 240, height: 228 });
  });

  it('moveZoneBy переносит зону вместе со всем содержимым', () => {
    const lab = new LabStore();
    const zoneId = lab.addZone(); // (40, 380, 480, 260)
    lab.addSubstance('h2o', { x: 100, y: 450 }); // центроид внутри зоны
    lab.addSubstance('o2', { x: 700, y: 100 }); // снаружи

    const before = Object.values(lab.getSnapshot().atoms).map((a) => ({ ...a.position }));
    lab.moveZoneBy(zoneId, { x: 50, y: 30 });

    const zone = lab.getSnapshot().zones[0];
    expect(zone.x).toBe(90);
    expect(zone.y).toBe(410);

    const after = Object.values(lab.getSnapshot().atoms).map((a) => a.position);
    // Первые три атома (вода) сдвинулись на дельту, атомы O₂ — нет.
    for (let i = 0; i < 3; i++) {
      expect(after[i]).toEqual({ x: before[i].x + 50, y: before[i].y + 30 });
    }
    for (let i = 3; i < after.length; i++) {
      expect(after[i]).toEqual(before[i]);
    }
  });

  it('молекулы внутри зоны свободны: двигаются, связи рвутся (v0.16 сохраняется)', () => {
    const lab = new LabStore();
    lab.addZone();
    lab.addSubstance('h2o', { x: 100, y: 450 });

    const anyAtom = Object.keys(lab.getSnapshot().atoms)[0];
    const beforePos = lab.getSnapshot().atoms[anyAtom].position;
    lab.moveMoleculeOf(anyAtom, { x: 500, y: -400 });
    expect(lab.getSnapshot().atoms[anyAtom].position).toEqual({
      x: beforePos.x + 500,
      y: beforePos.y - 400,
    });

    const bondId = Object.keys(lab.getSnapshot().bonds)[0];
    lab.breakBond(bondId);
    expect(Object.keys(lab.getSnapshot().bonds)).toHaveLength(1);
  });

  it('resizeZone с минимальным размером 320×200', () => {
    const lab = new LabStore();
    const zoneId = lab.addZone();
    lab.resizeZone(zoneId, 100, 50);
    expect(lab.getSnapshot().zones[0].width).toBe(320);
    expect(lab.getSnapshot().zones[0].height).toBe(200);
    lab.resizeZone(zoneId, 600, 400);
    expect(lab.getSnapshot().zones[0].width).toBe(600);
    expect(lab.getSnapshot().zones[0].height).toBe(400);
  });

  it('принадлежность области — по центроиду: moleculeIdsInRect', () => {
    const lab = new LabStore();
    lab.addSubstance('h2o', { x: 100, y: 450 }); // внутри (40,380,480,260) и входа
    lab.addSubstance('o2', { x: 700, y: 100 });
    const input = zoneInputRect({ x: 40, y: 380, width: 480, height: 260 });
    expect(moleculeIdsInRect(lab.getSnapshot(), input)).toHaveLength(1);
    const result = zoneResultRect({ x: 40, y: 380, width: 480, height: 260 });
    expect(moleculeIdsInRect(lab.getSnapshot(), result)).toHaveLength(0);
  });
});

describe('FR-13/FR-17 (v0.23): призраки реагентов и возврат', () => {
  function labWithRun(): { lab: LabStore; zoneId: string } {
    const lab = new LabStore();
    const zoneId = lab.addZone();
    lab.addSubstance('h2', { x: 60, y: 470 });
    lab.addSubstance('h2', { x: 140, y: 470 });
    lab.addSubstance('o2', { x: 220, y: 470 });
    const molecules = deriveMolecules(lab.getSnapshot());
    lab.runReaction(
      molecules.map((m) => m.id),
      { origin: { x: 300, y: 450 }, width: 160 },
      zoneId,
    );
    return { lab, zoneId };
  }

  it('израсходованные реагенты — призраки зоны; продукты — активные молекулы', () => {
    const { lab, zoneId } = labWithRun();
    const state = lab.getSnapshot();
    expect(Object.keys(state.atoms)).toHaveLength(6); // 2 H₂O
    const ghost = state.ghosts[zoneId];
    expect(Object.keys(ghost.atoms)).toHaveLength(6); // 2 H₂ + O₂
    expect(ghost.productAtomIds).toHaveLength(6);
    expect(lab.canRevertZone(zoneId)).toBe(true);
  });

  it('возврат: продукты убираются, призраки возвращаются активными', () => {
    const { lab, zoneId } = labWithRun();
    expect(lab.revertReaction(zoneId)).toBe(true);

    const state = lab.getSnapshot();
    expect(state.ghosts[zoneId]).toBeUndefined();
    expect(Object.keys(state.atoms)).toHaveLength(6);
    const substances = deriveMolecules(state)
      .map((m) => m.substance?.id)
      .sort();
    expect(substances).toEqual(['h2', 'h2', 'o2']);
  });

  it('продукты разложены/изменены — возврат недоступен', () => {
    const { lab, zoneId } = labWithRun();
    // Разлагаем обе продуктные воды (FR-39): атомы продуктов исчезают.
    const product = deriveMolecules(lab.getSnapshot())[0];
    expect(lab.decomposeMolecule(product.id).ok).toBe(true);
    expect(lab.canRevertZone(zoneId)).toBe(false);
    expect(lab.revertReaction(zoneId)).toBe(false);
  });

  it('повторный запуск в той же зоне заменяет призраков', () => {
    const { lab, zoneId } = labWithRun();
    lab.revertReaction(zoneId);
    const molecules = deriveMolecules(lab.getSnapshot());
    lab.runReaction(
      molecules.map((m) => m.id),
      { origin: { x: 300, y: 450 }, width: 160 },
      zoneId,
    );
    expect(Object.keys(lab.getSnapshot().ghosts[zoneId].atoms)).toHaveLength(6);
  });

  it('удаление зоны возвращает её призраков активными', () => {
    const { lab, zoneId } = labWithRun();
    lab.removeZone(zoneId);
    const state = lab.getSnapshot();
    expect(state.ghosts[zoneId]).toBeUndefined();
    // 6 атомов продуктов + 6 атомов бывших призраков.
    expect(Object.keys(state.atoms)).toHaveLength(12);
  });

  it('перенос зоны сдвигает и призраков реагентов (FR-13, v0.22)', () => {
    const { lab, zoneId } = labWithRun();
    const before = Object.values(lab.getSnapshot().ghosts[zoneId].atoms).map((a) => ({
      ...a.position,
    }));
    lab.moveZoneBy(zoneId, { x: 40, y: 25 });
    const after = Object.values(lab.getSnapshot().ghosts[zoneId].atoms).map((a) => a.position);
    expect(after).toHaveLength(before.length);
    for (let i = 0; i < after.length; i++) {
      expect(after[i]).toEqual({ x: before[i].x + 40, y: before[i].y + 25 });
    }
    // Возврат после переноса восстанавливает реагенты на новом месте зоны.
    expect(lab.revertReaction(zoneId)).toBe(true);
    expect(Object.keys(lab.getSnapshot().atoms)).toHaveLength(6);
  });
});

describe('FR-39: разложить на реагенты (обратная библиотечная реакция)', () => {
  it('2 H₂O → 2 H₂ + O₂ (коэффициентное количество)', () => {
    const lab = new LabStore();
    lab.addSubstance('h2o', { x: 100, y: 100 });
    lab.addSubstance('h2o', { x: 300, y: 100 });
    const water = deriveMolecules(lab.getSnapshot())[0];

    const result = lab.decomposeMolecule(water.id);
    expect(result.ok).toBe(true);

    const molecules = deriveMolecules(lab.getSnapshot());
    const substances = molecules.map((m) => m.substance?.id).sort();
    expect(substances).toEqual(['h2', 'h2', 'o2']);
  });

  it('1 H₂O → отказ «не хватает»: нужно 2, есть 1; стол не изменился', () => {
    const lab = new LabStore();
    lab.addSubstance('h2o', { x: 100, y: 100 });
    const water = deriveMolecules(lab.getSnapshot())[0];

    const result = lab.decomposeMolecule(water.id);
    expect(result).toEqual({ ok: false, reason: 'not-enough', need: 2, have: 1 });
    expect(Object.keys(lab.getSnapshot().atoms)).toHaveLength(3);
  });

  it('вещество без библиотечного пути получения → no-reaction', () => {
    const lab = new LabStore();
    lab.addSubstance('ch4', { x: 100, y: 100 }); // метан в библиотеке — только реагент
    const methane = deriveMolecules(lab.getSnapshot())[0];
    expect(lab.decomposeMolecule(methane.id)).toEqual({ ok: false, reason: 'no-reaction' });
  });
});

describe('FR-13 (v0.23): копия зоны и авторастягивание', () => {
  it('cloneZone копирует зону со смещением и дублирует содержимое', () => {
    const lab = new LabStore();
    const zoneId = lab.addZone();
    lab.renameZone(zoneId, 'Горение водорода');
    lab.addSubstance('h2o', { x: 100, y: 450 });

    const cloneId = lab.cloneZone(zoneId);
    const zones = lab.getSnapshot().zones;
    expect(zones).toHaveLength(2);
    const clone = zones.find((z) => z.id === cloneId)!;
    expect(clone.title).toBe('Горение водорода');
    expect(clone.x).toBe(zones[0].x + 40);
    expect(clone.y).toBe(zones[0].y + 40);
    // Молекула продублирована.
    expect(Object.keys(lab.getSnapshot().atoms)).toHaveLength(6);
  });

  it('зона растёт, чтобы вместить продукты после запуска', () => {
    const lab = new LabStore();
    const zoneId = lab.addZone();
    lab.resizeZone(zoneId, 320, 200);
    lab.addSubstance('h2', { x: 60, y: 450 });
    lab.addSubstance('h2', { x: 140, y: 450 });
    lab.addSubstance('o2', { x: 220, y: 450 });

    const molecules = deriveMolecules(lab.getSnapshot());
    lab.runReaction(
      molecules.map((m) => m.id),
      { origin: { x: 240, y: 420 }, width: 120 },
      zoneId,
    );

    const zone = lab.getSnapshot().zones[0];
    const xs = Object.values(lab.getSnapshot().atoms).map((a) => a.position.x);
    const ys = Object.values(lab.getSnapshot().atoms).map((a) => a.position.y);
    expect(zone.x + zone.width).toBeGreaterThanOrEqual(Math.max(...xs) + 40);
    expect(zone.y + zone.height).toBeGreaterThanOrEqual(Math.max(...ys) + 40);
  });
});

describe('FR-13 (v0.24): универсальный возврат зоны — призраки или разложение продуктов', () => {
  it('2 H₂O в области результата: ↩ раскладывает их в реагенты области входа', () => {
    const lab = new LabStore();
    const zoneId = lab.addZone();
    lab.addSubstance('h2o', { x: 320, y: 450 });
    lab.addSubstance('h2o', { x: 420, y: 450 });

    expect(lab.canRevertZoneAction(zoneId)).toBe(true);
    expect(lab.revertZone(zoneId)).toBe(true);

    const state = lab.getSnapshot();
    const substances = deriveMolecules(state)
      .map((m) => m.substance?.id)
      .sort();
    expect(substances).toEqual(['h2', 'h2', 'o2']);
    // Реагенты размещены в области входа зоны.
    const zoneRect = state.zones.find((z) => z.id === zoneId)!;
    expect(moleculeIdsInRect(state, zoneInputRect(zoneRect))).toHaveLength(3);
    expect(lab.canRevertZoneAction(zoneId)).toBe(false);
  });

  it('3 H₂O: раскладывается пакет коэффициентного количества, остаток остаётся', () => {
    const lab = new LabStore();
    const zoneId = lab.addZone();
    lab.addSubstance('h2o', { x: 300, y: 450 });
    lab.addSubstance('h2o', { x: 380, y: 450 });
    lab.addSubstance('h2o', { x: 460, y: 450 });

    expect(lab.revertZone(zoneId)).toBe(true);
    const substances = deriveMolecules(lab.getSnapshot())
      .map((m) => m.substance?.id)
      .sort();
    expect(substances).toEqual(['h2', 'h2', 'h2o', 'o2']);
  });

  it('CH₄ в области результата: возврат недоступен (нет библиотечного пути получения)', () => {
    const lab = new LabStore();
    const zoneId = lab.addZone();
    lab.addSubstance('ch4', { x: 320, y: 450 });

    expect(lab.canRevertZoneAction(zoneId)).toBe(false);
    expect(lab.revertZone(zoneId)).toBe(false);
  });

  it('пустая зона: возврат недоступен', () => {
    const lab = new LabStore();
    const zoneId = lab.addZone();
    expect(lab.canRevertZoneAction(zoneId)).toBe(false);
    expect(lab.revertZone(zoneId)).toBe(false);
  });

  it('приоритет призраков: после запуска ↩ делает откат, а не разложение продуктов', () => {
    const lab = new LabStore();
    const zoneId = lab.addZone();
    lab.addSubstance('h2', { x: 60, y: 470 });
    lab.addSubstance('h2', { x: 140, y: 470 });
    lab.addSubstance('o2', { x: 220, y: 470 });
    const molecules = deriveMolecules(lab.getSnapshot());
    lab.runReaction(
      molecules.map((m) => m.id),
      { origin: { x: 300, y: 450 }, width: 160 },
      zoneId,
    );

    expect(lab.canRevertZoneAction(zoneId)).toBe(true);
    expect(lab.revertZone(zoneId)).toBe(true);

    const state = lab.getSnapshot();
    expect(state.ghosts[zoneId]).toBeUndefined();
    const substances = deriveMolecules(state)
      .map((m) => m.substance?.id)
      .sort();
    expect(substances).toEqual(['h2', 'h2', 'o2']);
  });
});
