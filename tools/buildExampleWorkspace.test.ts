// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { zoneRunCounts } from '../src/domain/events';
import {
  deriveMolecules,
  type LabState,
  LabStore,
  type MoleculeView,
  moleculeIdsInRect,
  type ReactionZone,
  type Vec2,
  zoneInputRect,
  zoneResultRect,
} from '../src/domain/labStore';
import { parseWorkspace, serializeWorkspace } from '../src/domain/workspaceFile';

/**
 * FR-46 (v0.73/v0.75): генератор встроенного примера-стола.
 * Файл собирается через LabStore — схема FR-23 гарантированно валидна;
 * ручная правка JSON запрещена (NFR-4). Зоны показаны после реального
 * запуска: карточки-отчёты — настоящие, из базы знаний (FR-15 v0.70),
 * призраки израсходованных реагентов сериализуются (FR-13, v0.93) —
 * пример открывается с честным результатом, кнопка ↩ возвращает реагенты.
 * Сцена построена с учётом переиспользования (FR-49): реагенты собраны
 * руками из атомов (зона сборки → копия «+» / «Реактивы» → связь → молекула
 * → реакция), поэтому лента событий показывает ветки процесса с рёбрами.
 * Раскладка доведена по редакторскому образцу: колонка комментариев слева,
 * зоны выровнены по левому краю, продукты — рядами без наложений.
 * Файл на диске НЕ перезаписывается при обычном прогоне (id случайны —
 * диф-шум); тест сравнивает сцену с файлом после нормализации id.
 * Пересборка: UPDATE_EXAMPLE=1 npx vitest run tools/buildExampleWorkspace.test.ts
 */

const OUT = resolve(import.meta.dirname, '../content/examples/demo-workspace.json');

/**
 * Детерминированное сравнение: id атомов/связей/зон/заметок случайны (newId),
 * поэтому перед сравнением все идентификаторы заменяются на порядковые
 * «id-1», «id-2», … — структура и позиции при этом сравниваются полностью.
 */
function normalizeIds(value: unknown, map = new Map<string, string>()): unknown {
  const normalizeId = (s: string): string => {
    let replacement = map.get(s);
    if (!replacement) {
      replacement = `id-${map.size + 1}`;
      map.set(s, replacement);
    }
    return replacement;
  };
  const looksLikeId = (s: string) => s.length > 24 && !s.includes(' ');
  if (Array.isArray(value)) return value.map((v) => normalizeIds(v, map));
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, v]) => [
        // Ключи словарей atoms/bonds — тоже идентификаторы.
        looksLikeId(key) ? normalizeId(key) : key,
        normalizeIds(v, map),
      ]),
    );
  }
  if (typeof value === 'string' && looksLikeId(value)) return normalizeId(value);
  return value;
}

function zoneOf(state: LabState, id: string): ReactionZone {
  const zone = state.zones.find((z) => z.id === id);
  if (!zone) throw new Error(`Зона ${id} не найдена`);
  return zone;
}

/** Молекула (компонент), которой принадлежит атом. */
function moleculeOf(lab: LabStore, atomId: string): MoleculeView {
  const molecule = deriveMolecules(lab.getSnapshot()).find((m) => m.atomIds.includes(atomId));
  if (!molecule) throw new Error(`Атом ${atomId} не найден`);
  return molecule;
}

/** Реальный запуск реакции в зоне — как будто школьник нажал «Запустить» (v0.75). */
function runZoneReaction(lab: LabStore, zoneId: string): void {
  const state = lab.getSnapshot();
  const zone = zoneOf(state, zoneId);
  const input = zoneInputRect(zone);
  const result = zoneResultRect(zone);
  const ids = moleculeIdsInRect(state, input);
  lab.runReaction(
    ids,
    { origin: { x: result.x + 20, y: result.y + 20 }, width: result.width - 40 },
    zoneId,
  );
}

/** Переместить молекулу центром bbox в точку (после авторазмещения — ручная доводка ряда). */
function moveMoleculeTo(lab: LabStore, molecule: MoleculeView, target: Vec2): void {
  const state = lab.getSnapshot();
  const points = molecule.atomIds.map((id) => state.atoms[id].position);
  const cx = points.reduce((s, p) => s + p.x, 0) / points.length;
  const cy = points.reduce((s, p) => s + p.y, 0) / points.length;
  lab.moveMoleculeOf(molecule.atomIds[0], { x: target.x - cx, y: target.y - cy });
}

/** Карточка-отчёт зоны — последняя автогенерированная заметка (по строке источника). */
function lastReportNote(state: LabState): string {
  const note = [...state.notes].reverse().find((n) => n.text.includes('Источник: БЗ · реакция'));
  if (!note) throw new Error('Карточка-отчёт не найдена');
  return note.id;
}

function moveNoteTo(lab: LabStore, noteId: string, target: Vec2): void {
  const note = lab.getSnapshot().notes.find((n) => n.id === noteId)!;
  lab.moveNoteBy(noteId, { x: target.x - note.x, y: target.y - note.y });
}

function buildScene(): string {
  const lab = new LabStore();

  // Ряд 1: колонка комментария слева (x=60), зона сборки справа.
  // FR-49: собранный атом — первая ветка ленты «частицы → атом» (assemble),
  // две кнопки «+» — события copy; первая копия уйдёт в O₂ зоны «Синтез воды»
  // (ребро переиспользования), вторая остаётся на столе для демонстрации.
  const builderId = lab.addBuilder({ x: 460, y: 60 });
  lab.builderAdd(builderId, 'protons', 8);
  lab.builderAdd(builderId, 'neutrons', 8);
  lab.builderAdd(builderId, 'electrons', 8);
  const builtOId = lab.buildAtom(builderId)!;
  lab.cloneMolecule(builtOId);
  lab.cloneMolecule(builtOId);
  // Копии определяются по порядку создания: [собранный, копия-в-реакцию, копия-на-столе].
  const oAtoms = Object.keys(lab.getSnapshot().atoms);
  const copyForReaction = oAtoms[oAtoms.length - 2];
  const copyOnTable = oAtoms[oAtoms.length - 1];
  moveMoleculeTo(lab, moleculeOf(lab, builtOId), { x: 860, y: 150 });
  moveMoleculeTo(lab, moleculeOf(lab, copyOnTable), { x: 930, y: 150 });
  const note1 = lab.addNote({ x: 60, y: 67 });
  lab.resizeNote(note1, 360, 160);
  lab.updateNoteText(
    note1,
    'Сборка атома: из частиц собран один атом кислорода — 8 p⁺, 8 n⁰, 8 e⁻ (заряд 0). ' +
      'Меняйте счётчики +/− и нажимайте «Собрать» — получите другой элемент или ион. ' +
      'Атом рядом с зоной можно разобрать обратно кнопкой «Разобрать».',
  );

  // Ряд 2: свободные атомы + инструкция слева.
  lab.addAtom('H', { x: 490, y: 470 });
  lab.addAtom('H', { x: 560, y: 470 });
  lab.addAtom('O', { x: 630, y: 470 });
  lab.addAtom('C', { x: 700, y: 470 });
  const note2 = lab.addNote({ x: 60, y: 425 });
  lab.resizeNote(note2, 340, 120);
  lab.updateNoteText(
    note2,
    'Свободные атомы можно взять из «Реактивов» (кнопка в тулбаре: таблица элементов или вкладка «Вещества») ' +
      'либо добавить копию кнопкой «+» на соседнем атоме.',
  );

  // Зона «Синтез воды» (редакторский образец: 872×512, выровнена по левому краю контента).
  // Реагенты собираются руками из атомов — лента (FR-49) показывает ветку
  // «Реактивы/копия → связь → молекула → реакция»:
  //   H₂₁ — два H из «Реактивов» + связь;
  //   H₂₂ — H из «Реактивов» + его копия «+» + связь;
  //   O₂  — атом из зоны сборки + его копия «+» + двойная связь (DR-3).
  const waterZoneId = lab.addZone({ x: 460, y: 524 });
  lab.resizeZone(waterZoneId, 872, 512);
  lab.renameZone(waterZoneId, 'Синтез воды');
  const h1a = lab.addAtom('H', { x: 733, y: 625 });
  const h1b = lab.addAtom('H', { x: 767, y: 625 });
  lab.createBond(h1a, h1b, 1);
  const h2a = lab.addAtom('H', { x: 591, y: 753 });
  lab.cloneMolecule(h2a);
  const h2b = Object.keys(lab.getSnapshot().atoms).at(-1)!;
  lab.createBond(h2a, h2b, 1);
  lab.createBond(builtOId, copyForReaction, 1);
  lab.createBond(builtOId, copyForReaction, 1);
  moveMoleculeTo(lab, moleculeOf(lab, builtOId), { x: 711, y: 846 });
  const beforeWater = new Set(deriveMolecules(lab.getSnapshot()).map((m) => m.id));
  runZoneReaction(lab, waterZoneId);
  // Продукты — только новые молекулы запуска (предыдущие на столе не трогаем).
  const waterProducts = deriveMolecules(lab.getSnapshot()).filter(
    (m) => !beforeWater.has(m.id) && m.substance?.id === 'h2o',
  );
  moveMoleculeTo(lab, waterProducts[0], { x: 997.33, y: 677.33 });
  moveMoleculeTo(lab, waterProducts[1], { x: 1106.67, y: 684 });
  moveNoteTo(lab, lastReportNote(lab.getSnapshot()), { x: 882, y: 832.67 });
  // Реагенты запуска — призраки зоны (FR-13): сериализуются в файл (v0.93),
  // пример открывается с честным результатом, кнопка ↩ возвращает реагенты.

  const note3 = lab.addNote({ x: 60, y: 608 });
  lab.resizeNote(note3, 340, 190);
  lab.updateNoteText(
    note3,
    'Зона реакции: реагенты во входе (левая половина) → «Запустить реакцию» → продукты в области результата справа. ' +
      'Здесь реакция уже запущена: вода из 2 H₂ и O₂, а отчёт записан карточкой из базы знаний — ' +
      'она сохраняется в файле стола. Израсходованные реагенты остаются призраками во входе зоны — ' +
      'кнопка ↩ в заголовке зоны возвращает их (призраки сохраняются в файле, возврат работает и после открытия примера).',
  );

  // Ряд 3: зона «Горение метана» (863×704) — более сложная реакция со справочным блоком (FR-45).
  // addZone смещает вторую зону на +40 — компенсируем, зоны выровнены по x=460.
  // CH₄ собран из C и четырёх H (два из «Реактивов», два — их копии «+») + 4 связи;
  // обе O₂ — из пар атомов O с двойной связью.
  const methaneZoneId = lab.addZone({ x: 420, y: 1009 });
  lab.resizeZone(methaneZoneId, 863, 704);
  lab.renameZone(methaneZoneId, 'Горение метана');
  const cAtom = lab.addAtom('C', { x: 669.33, y: 1202.33 });
  const ch1 = lab.addAtom('H', { x: 722.363, y: 1149.297 });
  const ch2 = lab.addAtom('H', { x: 616.297, y: 1149.297 });
  lab.cloneMolecule(ch1);
  const ch3 = Object.keys(lab.getSnapshot().atoms).at(-1)!;
  moveMoleculeTo(lab, moleculeOf(lab, ch3), { x: 616.297, y: 1255.363 });
  lab.cloneMolecule(ch2);
  const ch4 = Object.keys(lab.getSnapshot().atoms).at(-1)!;
  moveMoleculeTo(lab, moleculeOf(lab, ch4), { x: 722.363, y: 1255.363 });
  lab.createBond(cAtom, ch1, 1);
  lab.createBond(cAtom, ch2, 1);
  lab.createBond(cAtom, ch3, 1);
  lab.createBond(cAtom, ch4, 1);
  const o1a = lab.addAtom('O', { x: 671, y: 1373 });
  const o1b = lab.addAtom('O', { x: 721, y: 1373 });
  lab.createBond(o1a, o1b, 1);
  lab.createBond(o1a, o1b, 1);
  const o2a = lab.addAtom('O', { x: 617, y: 1491.67 });
  const o2b = lab.addAtom('O', { x: 667, y: 1491.67 });
  lab.createBond(o2a, o2b, 1);
  lab.createBond(o2a, o2b, 1);
  const beforeMethane = new Set(deriveMolecules(lab.getSnapshot()).map((m) => m.id));
  runZoneReaction(lab, methaneZoneId);
  const methaneProducts = deriveMolecules(lab.getSnapshot()).filter(
    (m) => !beforeMethane.has(m.id),
  );
  const co2 = methaneProducts.find((m) => m.substance?.id === 'co2')!;
  const waters = methaneProducts.filter((m) => m.substance?.id === 'h2o');
  moveMoleculeTo(lab, waters[0], { x: 988, y: 1231.67 });
  moveMoleculeTo(lab, co2, { x: 1082.67, y: 1226.67 });
  moveMoleculeTo(lab, waters[1], { x: 1209.33, y: 1229.67 });
  moveNoteTo(lab, lastReportNote(lab.getSnapshot()), { x: 921.33, y: 1510.33 });

  const note4 = lab.addNote({ x: 60, y: 1061.67 });
  lab.resizeNote(note4, 340, 170);
  lab.updateNoteText(
    note4,
    'Более сложная реакция — горение метана CH₄ + 2 O₂ → CO₂ + 2 H₂O — тоже запущена. ' +
      'У неё есть справочный блок: карточка-отчёт показывает ΔH = −890 кДж/моль, механизм и побочные продукты ' +
      'из базы знаний. Клик по подписи молекулы открывает меню свойств, ⓘ — 3D-инспектор.',
  );

  // Зоны не умеют уменьшаться (growZoneToFit только растит), а временные
  // позиции сборки (стопка продуктов до ручного ряда, карточка-отчёт до переноса)
  // уже раздули их сверх образца. Финальный контент влезает в дизайн-размеры —
  // возвращаем зонам редакторские габариты, иначе соседние зоны перекрываются.
  lab.resizeZone(waterZoneId, 872, 512);
  lab.resizeZone(methaneZoneId, 863, 704);

  return JSON.stringify(serializeWorkspace(lab.getSnapshot()), null, 2);
}

describe('FR-46 (v0.73/v0.75): пример-стол генерируется из LabStore и валиден по схеме FR-23', () => {
  it('content/examples/demo-workspace.json соответствует генератору и парсится', () => {
    const json = buildScene();
    // Запись на диск — только по явному флагу (id случайны, иначе диф-шум).
    if (process.env.UPDATE_EXAMPLE) {
      mkdirSync(dirname(OUT), { recursive: true });
      writeFileSync(OUT, json);
    }
    // Свежесть файла: сцена и диск совпадают после нормализации id.
    const onDisk = JSON.parse(readFileSync(OUT, 'utf8')) as unknown;
    expect(normalizeIds(JSON.parse(json))).toEqual(normalizeIds(onDisk));
    const parsed = parseWorkspace(json);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.file.builders).toHaveLength(1);
    expect(parsed.file.builders[0]).toMatchObject({ protons: 8, neutrons: 8, electrons: 8 });
    expect(parsed.file.zones).toHaveLength(2);
    expect(parsed.file.zones.map((z) => z.title)).toEqual(['Синтез воды', 'Горение метана']);
    // Зоны выровнены по левому краю контента и растянуты по редакторскому образцу.
    expect(parsed.file.zones[0].width).toBeCloseTo(872, 0);
    expect(parsed.file.zones[1].width).toBeCloseTo(863, 0);
    expect(parsed.file.zones[0].height).toBeCloseTo(512, 0);
    expect(parsed.file.zones[1].height).toBeCloseTo(704, 0);
    // Зоны не перекрываются: нижний край первой выше верхнего края второй.
    expect(parsed.file.zones[0].y + parsed.file.zones[0].height).toBeLessThanOrEqual(
      parsed.file.zones[1].y,
    );
    expect(parsed.file.zones[0].x).toBeCloseTo(parsed.file.zones[1].x, 0);
    // 4 рукописные заметки + 2 автогенерированные карточки-отчёта (v0.75).
    expect(parsed.file.notes).toHaveLength(6);
    const reports = parsed.file.notes.filter((n) => n.text.includes('Источник: БЗ · реакция'));
    expect(reports).toHaveLength(2);
    expect(reports[0].text).toContain('2H2 + O2 → 2H2O');
    expect(reports[1].text).toContain('CH4 + 2O2 → CO2 + 2H2O');
    expect(reports[1].text).toContain('ΔH = −890 кДж/моль');
    // Копия собранного атома на столе (1) + свободные (4) + вода: продукты
    // 2×H2O (6) + метан: продукты CO2 + 2×H2O (9). Реагенты запусков — призраки
    // зон (FR-13, v0.93): вода 2×H2 + O2 (6), метан CH4 + 2×O2 (9).
    expect(Object.keys(parsed.file.atoms)).toHaveLength(1 + 4 + 6 + 9);
    const ghosts = parsed.file.ghosts ?? {};
    expect(Object.keys(ghosts)).toHaveLength(2);
    const ghostAtomCounts = parsed.file.zones.map((zone) => Object.keys(ghosts[zone.id].atoms));
    expect(ghostAtomCounts[0]).toHaveLength(6);
    expect(ghostAtomCounts[1]).toHaveLength(9);
    // Возврат из файла: продукты на столе — призраки восстановимы (v0.93).
    // FR-49: сцена построена с переиспользованием — журнал показывает ветки процесса.
    const events = parsed.file.events ?? [];
    const kinds = events.map((e) => e.kind);
    for (const kind of ['assemble', 'copy', 'spawn', 'bond', 'reaction'] as const) {
      expect(kinds).toContain(kind);
    }
    expect(kinds.filter((k) => k === 'reaction')).toHaveLength(2);
    expect(kinds.filter((k) => k === 'copy').length).toBeGreaterThanOrEqual(4);
    // Обе зоны отмечены запусками — отметка «зона запускалась» (P4).
    expect(Object.values(zoneRunCounts(events))).toEqual([1, 1]);
  });
});
