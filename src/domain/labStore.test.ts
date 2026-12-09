// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest';
import { rejectionMessage } from '../i18n/rejectionMessage';
import { ELEMENTS } from './data/elements';
import { ELEMENT_FACTS } from './data/elementsFacts.generated';
import {
  deriveMolecules,
  LabStore,
  moleculeIdsInRect,
  zoneInputRect,
  zoneResultRect,
} from './labStore';
import { freeValence } from './validation';

describe('DR-1/FR-4: создание связей и объединение в молекулу', () => {
  it('US-1: O + 2H, связи O–H и O–H → одна молекула из трёх атомов', () => {
    const lab = new LabStore();
    const o = lab.addAtom('O', { x: 100, y: 100 });
    const h1 = lab.addAtom('H', { x: 40, y: 100 });
    const h2 = lab.addAtom('H', { x: 160, y: 100 });

    expect(lab.createBond(o, h1, 1).ok).toBe(true);
    expect(lab.createBond(o, h2, 1).ok).toBe(true);

    const molecules = deriveMolecules(lab.getSnapshot());
    expect(molecules).toHaveLength(1);
    expect(molecules[0].atomIds).toHaveLength(3);
    expect(molecules[0].formula).toBe('H2O');
    expect(molecules[0].molarMass).toBeCloseTo(18.015, 3);
    expect(molecules[0].substance?.name).toBe('Вода');
    expect(molecules[0].isHypothetical).toBe(false);
  });
});

describe('DR-1/FR-5: отказ при нарушении валентности с объяснением', () => {
  it('FR-5: у H уже есть связь, вторая отклоняется — «Водород одновалентен»', () => {
    const lab = new LabStore();
    const o = lab.addAtom('O', { x: 100, y: 100 });
    const h = lab.addAtom('H', { x: 40, y: 100 });
    const c = lab.addAtom('C', { x: 200, y: 100 });

    expect(lab.createBond(o, h, 1).ok).toBe(true);
    const result = lab.createBond(h, c, 1);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.rejection.code).toBe('monovalent');
      expect(rejectionMessage(result.rejection)).toBe('Водород одновалентен');
    }
    // Связь не создана: на столе осталось две молекулы (H–O и C).
    expect(deriveMolecules(lab.getSnapshot())).toHaveLength(2);
  });

  it('US-1 (выход M0): третий H к кислороду воды отклоняется', () => {
    const lab = new LabStore();
    const o = lab.addAtom('O', { x: 100, y: 100 });
    const h1 = lab.addAtom('H', { x: 40, y: 100 });
    const h2 = lab.addAtom('H', { x: 160, y: 100 });
    const h3 = lab.addAtom('H', { x: 100, y: 40 });
    lab.createBond(o, h1, 1);
    lab.createBond(o, h2, 1);

    const result = lab.createBond(o, h3, 1);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(rejectionMessage(result.rejection)).toBe(
        'У атома O уже заняты все валентности (2 из 2)',
      );
    }
  });

  it('DR-1: двойная связь к H невозможна', () => {
    const lab = new LabStore();
    const o = lab.addAtom('O', { x: 0, y: 0 });
    const h = lab.addAtom('H', { x: 50, y: 0 });
    const result = lab.createBond(o, h, 2);
    expect(result.ok).toBe(false);
  });

  it('нельзя соединить атом с самим собой', () => {
    const lab = new LabStore();
    const o = lab.addAtom('O', { x: 0, y: 0 });
    const result = lab.createBond(o, o, 1);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.rejection.code).toBe('same-atom');
  });
});

describe('DR-3: повторная связь повышает кратность', () => {
  it('O–O, ещё раз O–O → двойная связь (O₂)', () => {
    const lab = new LabStore();
    const o1 = lab.addAtom('O', { x: 0, y: 0 });
    const o2 = lab.addAtom('O', { x: 60, y: 0 });

    lab.createBond(o1, o2, 1);
    expect(lab.createBond(o1, o2, 1).ok).toBe(true);

    const bonds = Object.values(lab.getSnapshot().bonds);
    expect(bonds).toHaveLength(1);
    expect(bonds[0].order).toBe(2);
    expect(deriveMolecules(lab.getSnapshot())[0].substance?.id).toBe('o2');
  });

  it('кратность выше тройной отклоняется', () => {
    const lab = new LabStore();
    const c1 = lab.addAtom('C', { x: 0, y: 0 });
    const c2 = lab.addAtom('C', { x: 60, y: 0 });

    lab.createBond(c1, c2, 2);
    const result = lab.createBond(c1, c2, 2);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.rejection.code).toBe('order-overflow');
  });
});

describe('DR-5: различение «некаталожное корректное» и «некорректное»', () => {
  it('валентно-корректное некаталожное соединение создаётся и помечается гипотетическим', () => {
    const lab = new LabStore();
    const c = lab.addAtom('C', { x: 0, y: 0 });
    const h1 = lab.addAtom('H', { x: 50, y: 0 });
    const h2 = lab.addAtom('H', { x: -50, y: 0 });
    const h3 = lab.addAtom('H', { x: 0, y: 50 });
    lab.createBond(c, h1, 1);
    lab.createBond(c, h2, 1);
    lab.createBond(c, h3, 1);

    const molecules = deriveMolecules(lab.getSnapshot());
    const ch3 = molecules.find((m) => m.formula === 'CH3')!;
    expect(ch3.substance).toBeNull();
    expect(ch3.isHypothetical).toBe(true);
  });

  it('валентно-некорректная связь запрещена (пятый H к углероду)', () => {
    const lab = new LabStore();
    const c = lab.addAtom('C', { x: 0, y: 0 });
    const hs = [0, 1, 2, 3, 4].map((i) => lab.addAtom('H', { x: 50 * (i + 1), y: 0 }));
    for (let i = 0; i < 4; i++) {
      expect(lab.createBond(c, hs[i], 1).ok).toBe(true);
    }
    const result = lab.createBond(c, hs[4], 1);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.rejection.element).toBe('C');
  });
});

describe('FR-7: разрыв связи', () => {
  it('молекула распадается на две независимые части, свойства пересчитываются', () => {
    const lab = new LabStore();
    const o = lab.addAtom('O', { x: 100, y: 100 });
    const h1 = lab.addAtom('H', { x: 40, y: 100 });
    const h2 = lab.addAtom('H', { x: 160, y: 100 });
    lab.createBond(o, h1, 1);
    lab.createBond(o, h2, 1);

    const water = deriveMolecules(lab.getSnapshot());
    expect(water).toHaveLength(1);

    const bondId = water[0].bondIds[0];
    lab.breakBond(bondId);

    const parts = deriveMolecules(lab.getSnapshot());
    expect(parts).toHaveLength(2);
    const formulas = parts.map((m) => m.formula).sort();
    expect(formulas).toEqual(['H', 'HO']);
  });
});

describe('FR-1: магазин неисчерпаем', () => {
  it('атомы добавляются неограниченно', () => {
    const lab = new LabStore();
    for (let i = 0; i < 10; i++) {
      lab.addAtom('O', { x: i * 10, y: 0 });
    }
    expect(Object.keys(lab.getSnapshot().atoms)).toHaveLength(10);
  });
});

describe('Выбор молекулы', () => {
  it('выбор по любому атому выделяет всю молекулу', () => {
    const lab = new LabStore();
    const o = lab.addAtom('O', { x: 100, y: 100 });
    const h1 = lab.addAtom('H', { x: 40, y: 100 });
    const h2 = lab.addAtom('H', { x: 160, y: 100 });
    lab.createBond(o, h1, 1);
    lab.createBond(o, h2, 1);

    lab.selectMoleculeOf(h2);
    const state = lab.getSnapshot();
    const molecules = deriveMolecules(state);
    expect(state.selectedMoleculeId).toBe(molecules[0].id);
  });
});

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

describe('FR-6 (v0.26): двухрежимная запись формулы — каноническая школьная, Хилл fallback', () => {
  it('каталожное вещество — каноническая школьная запись: H₂SO₄, а не H2O4S по Хиллу', () => {
    const lab = new LabStore();
    lab.addSubstance('h2so4', { x: 100, y: 100 });
    const [molecule] = deriveMolecules(lab.getSnapshot());
    expect(molecule.formula).toBe('H2SO4');
    expect(molecule.isHillFormula).toBe(false);
  });

  it('Ca(OH)₂ — каноническая запись с выделенной функциональной группой', () => {
    const lab = new LabStore();
    lab.addSubstance('caoh2', { x: 100, y: 100 });
    const [molecule] = deriveMolecules(lab.getSnapshot());
    expect(molecule.formula).toBe('Ca(OH)2');
    expect(molecule.isHillFormula).toBe(false);
  });

  it('некаталожное соединение — формула по Хиллу с флагом пометки', () => {
    const lab = new LabStore();
    const o = lab.addAtom('O', { x: 100, y: 100 });
    const h = lab.addAtom('H', { x: 160, y: 100 });
    expect(lab.createBond(o, h, 1).ok).toBe(true);
    const [molecule] = deriveMolecules(lab.getSnapshot());
    expect(molecule.isHypothetical).toBe(true);
    expect(molecule.formula).toBe('HO');
    expect(molecule.isHillFormula).toBe(true);
  });
});

describe('FR-1/FR-34 (v0.27): удаление атомов и молекул', () => {
  it('удаление атома убирает его связи; молекула распадается на части', () => {
    const lab = new LabStore();
    const o = lab.addAtom('O', { x: 100, y: 100 });
    const h1 = lab.addAtom('H', { x: 40, y: 100 });
    const h2 = lab.addAtom('H', { x: 160, y: 100 });
    lab.createBond(o, h1, 1);
    lab.createBond(o, h2, 1);

    lab.removeAtom(o);
    const state = lab.getSnapshot();
    expect(Object.keys(state.atoms)).toHaveLength(2);
    expect(Object.keys(state.bonds)).toHaveLength(0);
    const molecules = deriveMolecules(state);
    expect(molecules).toHaveLength(2);
    expect(molecules.every((m) => m.atomIds.length === 1)).toBe(true);
  });

  it('удаление молекулы убирает компонент целиком', () => {
    const lab = new LabStore();
    lab.addSubstance('h2o', { x: 100, y: 100 });
    const [molecule] = deriveMolecules(lab.getSnapshot());

    lab.removeMolecule(molecule.id);
    const state = lab.getSnapshot();
    expect(Object.keys(state.atoms)).toHaveLength(0);
    expect(Object.keys(state.bonds)).toHaveLength(0);
  });
});

describe('v0.40: полная таблица — 118 активных (SPEC.md 7.1)', () => {
  it('справочник содержит все 118 элементов; валентности школьных — рукописные, остальных — из снапшота', () => {
    expect(Object.keys(ELEMENTS)).toHaveLength(118);
    expect(ELEMENTS.Li.valences).toEqual([1]);
    expect(ELEMENTS.Pb.valences).toEqual([2, 4]);
    expect(ELEMENTS.Mn.valences).toEqual([2, 4, 7]);
    expect(ELEMENTS.He.valences).toEqual([]);
    expect(ELEMENTS.Ne.valences).toEqual([]);
    // Электроотрицательность у благородных газов не выдумывается (P1).
    expect(ELEMENTS.He.electronegativity).toBeUndefined();
  });

  it('Zn (валентность II): две связи допустимы, третья отклонена', () => {
    const lab = new LabStore();
    const zn = lab.addAtom('Zn', { x: 100, y: 100 });
    const cl1 = lab.addAtom('Cl', { x: 40, y: 100 });
    const cl2 = lab.addAtom('Cl', { x: 160, y: 100 });
    const cl3 = lab.addAtom('Cl', { x: 100, y: 180 });
    expect(lab.createBond(zn, cl1, 1).ok).toBe(true);
    expect(lab.createBond(zn, cl2, 1).ok).toBe(true);
    expect(lab.createBond(zn, cl3, 1).ok).toBe(false);
  });

  it('Pb [2, 4]: автоматическая эскалация на старшую валентность (DR-2)', () => {
    const lab = new LabStore();
    const pb = lab.addAtom('Pb', { x: 100, y: 100 });
    const hs = [0, 1, 2, 3].map((i) => lab.addAtom('H', { x: 100 + i * 60, y: 200 }));
    for (const h of hs) {
      expect(lab.createBond(pb, h, 1).ok).toBe(true);
    }
    const h5 = lab.addAtom('H', { x: 100, y: 300 });
    expect(lab.createBond(pb, h5, 1).ok).toBe(false);
  });

  it('He: связь отклоняется — «благородный газ не образует соединений» (FR-5)', () => {
    const lab = new LabStore();
    const he = lab.addAtom('He', { x: 100, y: 100 });
    const h = lab.addAtom('H', { x: 160, y: 100 });
    const result = lab.createBond(he, h, 1);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.rejection.code).toBe('inert-gas');
      expect(rejectionMessage(result.rejection)).toContain('благородный газ');
    }
    expect(freeValence(lab.getSnapshot().atoms[he], lab.getSnapshot().bonds)).toBe(0);
  });
});

describe('v0.29: каталог под элементы расширения и TR-7', () => {
  it('ZnO, ZnCl₂, PbO, AgCl и простые Zn/Pb распознаются по структуре (DR-6)', () => {
    const lab = new LabStore();
    for (const id of ['zno', 'zncl2', 'pbo', 'agcl', 'zn', 'pb']) {
      lab.addSubstance(id, { x: 100, y: 100 });
    }
    const recognized = deriveMolecules(lab.getSnapshot())
      .map((m) => m.substance?.id)
      .sort();
    expect(recognized).toEqual(['agcl', 'pb', 'pbo', 'zn', 'zncl2', 'zno']);
  });

  it('Zn + Cl2 → ZnCl2 запускается из библиотеки (v0.29)', () => {
    const lab = new LabStore();
    lab.addSubstance('zn', { x: 100, y: 100 });
    lab.addSubstance('cl2', { x: 300, y: 100 });
    const molecules = deriveMolecules(lab.getSnapshot());
    const outcome = lab.runReaction(
      molecules.map((m) => m.id),
      { origin: { x: 500, y: 100 }, width: 200 },
    );
    expect(outcome.ok).toBe(true);
    const substances = deriveMolecules(lab.getSnapshot()).map((m) => m.substance?.id);
    expect(substances).toEqual(['zncl2']);
  });

  it('H₂O₂ — FR-39 честно недоступен (без пути получения; v0.69: AgCl убран из примера — теперь получается осаждением)', () => {
    const lab = new LabStore();
    lab.addSubstance('h2o2', { x: 100, y: 100 });
    const [molecule] = deriveMolecules(lab.getSnapshot());
    expect(lab.decomposeMolecule(molecule.id)).toEqual({ ok: false, reason: 'no-reaction' });
  });
});

describe('TR-7: факты элементов из снапшота (генератор tools/buildElements.mjs)', () => {
  it('118 элементов; ЭО Полинга — где справочно определена', () => {
    expect(Object.keys(ELEMENT_FACTS)).toHaveLength(118);
    expect(ELEMENT_FACTS.Zn.electronegativity).toBeCloseTo(1.65);
    expect(ELEMENT_FACTS.He.electronegativity).toBeUndefined();
    expect(ELEMENT_FACTS.O.atomicMass).toBeCloseTo(15.999, 3);
  });

  it('справочник собран из фактов и overlay: массы не изменились', () => {
    expect(ELEMENTS.H.atomicMass).toBeCloseTo(1.008, 3);
    expect(ELEMENTS.O.atomicMass).toBeCloseTo(15.999, 3);
    expect(ELEMENTS.He.atomicMass).toBeCloseTo(4.003, 3);
    expect(ELEMENTS.Pb.electronegativity).toBeCloseTo(2.33);
  });
});

describe('newId fallback: хостинг по LAN (http://<IP> — незащищённый контекст)', () => {
  it('стол работает без crypto.randomUUID: addAtom/addSubstance создают объекты', () => {
    const original = crypto.randomUUID;
    // Эмуляция незащищённого контекста: randomUUID отсутствует.
    Object.defineProperty(crypto, 'randomUUID', { value: undefined, configurable: true });
    try {
      const lab = new LabStore();
      const a = lab.addAtom('O', { x: 0, y: 0 });
      const b = lab.addAtom('H', { x: 10, y: 10 });
      expect(a).not.toBe(b);
      expect(a).toMatch(/^[0-9a-f-]{36}$/);
      expect(Object.keys(lab.getSnapshot().atoms)).toHaveLength(2);
      lab.addSubstance('h2o', { x: 100, y: 100 });
      expect(Object.keys(lab.getSnapshot().atoms)).toHaveLength(5);
    } finally {
      Object.defineProperty(crypto, 'randomUUID', { value: original, configurable: true });
    }
  });
});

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
});
