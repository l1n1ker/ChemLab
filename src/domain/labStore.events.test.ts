// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest';
import { chipsForAtoms, zoneRunCounts } from './events';
import { deriveMolecules, LabStore, zoneInputRect } from './labStore';
import { parseWorkspace, serializeWorkspace } from './workspaceFile';

/**
 * FR-49 (v0.88): журнал событий ленты — порождение/превращение/удаление,
 * персистентность в файле, компенсирующее событие undo (FR-47).
 */

/** Сценарий: 2 H₂ + O₂ → запуск «Синтез воды» → удаление одной молекулы. */
function scenario() {
  const store = new LabStore();
  store.addSubstance('h2', { x: 100, y: 100 });
  store.addSubstance('h2', { x: 220, y: 100 });
  store.addSubstance('o2', { x: 340, y: 100 });
  const zoneId = store.addZone({ x: 40, y: 60 });
  const state = store.getSnapshot();
  const zone = state.zones[0];
  const molecules = deriveMolecules(state);
  const result = store.runReaction(
    molecules.map((m) => m.id),
    { origin: { x: zoneInputRect(zone).x + 20, y: zoneInputRect(zone).y + 20 }, width: 200 },
    zoneId,
  );
  return { store, zoneId, result };
}

describe('FR-49: журнал событий — этапы и чипы', () => {
  it('Given вода из «Реактивов», запуск и удаление, Then этапы с чипами и потухшим контуром', () => {
    const { store, result } = scenario();
    expect(result.ok).toBe(true);
    const events = store.getSnapshot().events;
    // 3 спауна с подноса, реакция, …
    expect(events.map((e) => e.kind).slice(0, 4)).toEqual(['spawn', 'spawn', 'spawn', 'reaction']);
    const reaction = events[3];
    expect(reaction.reactionId).toBe('h2-o2');
    expect(reaction.actor).toBe('reaction');
    // Входы — израсходованные реагенты: чипы потухшие (призраки).
    const gone = reaction.chips.filter((c) => c.gone);
    expect(gone.length).toBeGreaterThan(0);
    // Выходы — молекулы воды с формулой.
    const products = reaction.chips.filter((c) => !c.gone);
    expect(products.length).toBeGreaterThan(0);
    expect(products[0].kind).toBe('molecule');
    expect(products[0].label).toContain('H');

    // Удаление молекулы — событие remove с потухшим чипом воды.
    const state = store.getSnapshot();
    const molecules = deriveMolecules(state);
    store.removeMolecule(molecules[0].id);
    const last = store.getSnapshot().events.at(-1)!;
    expect(last.kind).toBe('remove');
    expect(last.chips.every((c) => c.gone)).toBe(true);
    expect(last.chips[0].label).toContain('H');
    // seq монотонен — «время» процесса.
    const seqs = store.getSnapshot().events.map((e) => e.seq);
    expect([...seqs].sort((a, b) => a - b)).toEqual(seqs);
  });

  it('FR-47: undo не стирает историю, а добавляет компенсирующее событие', () => {
    const { store } = scenario();
    const before = store.getSnapshot().events.length;
    const molecules = deriveMolecules(store.getSnapshot());
    store.removeMolecule(molecules[0].id);
    const withRemove = store.getSnapshot().events.length;
    store.undo();
    const events = store.getSnapshot().events;
    // Событие удаления сохранилось, добавлено «undo».
    expect(events.length).toBe(withRemove + 1);
    expect(events.length).toBe(before + 2);
    expect(events.at(-1)!.kind).toBe('undo');
    expect(events.at(-2)!.kind).toBe('remove');
  });

  it('перемещения и переименования не пишутся в журнал (шум)', () => {
    const { store, zoneId } = scenario();
    const before = store.getSnapshot().events.length;
    const atomId = Object.keys(store.getSnapshot().atoms)[0];
    store.moveMoleculeOf(atomId, { x: 50, y: 50 });
    store.renameZone(zoneId, 'Новое название');
    expect(store.getSnapshot().events.length).toBe(before);
  });

  it('отметка «зона запускалась» — производная от журнала (P4)', () => {
    const { store, zoneId } = scenario();
    const counts = zoneRunCounts(store.getSnapshot().events);
    expect(counts[zoneId]).toBe(1);
    // Зона без запусков — без отметки.
    const empty = new LabStore();
    const otherZone = empty.addZone({ x: 0, y: 0 });
    expect(zoneRunCounts(empty.getSnapshot().events)[otherZone]).toBeUndefined();
  });
});

describe('FR-49 + FR-23 (v0.88): журнал сериализуется и восстанавливается', () => {
  it('Given стол сохранён и загружен, Then лента восстановлена, отметки запусков на месте', () => {
    const { store, zoneId } = scenario();
    const json = JSON.stringify(serializeWorkspace(store.getSnapshot(), {}));
    const parsed = parseWorkspace(json);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.file.events?.length).toBe(store.getSnapshot().events.length);

    const restored = new LabStore();
    expect(restored.importState(json)).toBe(true);
    const events = restored.getSnapshot().events;
    expect(events.map((e) => e.kind)).toEqual(store.getSnapshot().events.map((e) => e.kind));
    expect(zoneRunCounts(events)[zoneId]).toBe(1);
  });

  it('файл без поля events остаётся валидным (обратная совместимость)', () => {
    const store = new LabStore();
    store.addAtom('O', { x: 100, y: 100 });
    const file = JSON.parse(JSON.stringify(serializeWorkspace(store.getSnapshot(), {}))) as Record<
      string,
      unknown
    >;
    delete file.events;
    const parsed = parseWorkspace(JSON.stringify(file));
    expect(parsed.ok).toBe(true);
  });

  it('некорректное событие — отказ с причиной (v0.80), стол не меняется', () => {
    const store = new LabStore();
    const json = JSON.stringify(serializeWorkspace(store.getSnapshot(), {}));
    const file = JSON.parse(json) as Record<string, unknown>;
    file.events = [
      {
        id: 'e1',
        seq: 1,
        kind: 'explode',
        actor: 'user',
        inputs: [],
        outputs: [],
        chips: [],
      },
    ];
    const parsed = parseWorkspace(JSON.stringify(file));
    expect(parsed.ok).toBe(false);
    if (parsed.ok) return;
    expect(parsed.error.code).toBe('event');
    const before = store.getSnapshot();
    expect(store.importState(JSON.stringify(file))).toBe(false);
    expect(store.getSnapshot()).toBe(before);
  });

  it('чипы читаемы и для удалённых объектов (P1): метка из состояния ДО', () => {
    const store = new LabStore();
    store.addSubstance('h2o', { x: 100, y: 100 });
    const state = store.getSnapshot();
    const atomIds = Object.keys(state.atoms);
    const chips = chipsForAtoms(state, atomIds, true);
    expect(chips).toHaveLength(1);
    expect(chips[0].kind).toBe('molecule');
    expect(chips[0].label).toBe('H2O');
    expect(chips[0].gone).toBe(true);
  });
});
