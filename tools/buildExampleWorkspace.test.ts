// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LabStore } from '../src/domain/labStore';
import { serializeWorkspace, parseWorkspace } from '../src/domain/workspaceFile';

/**
 * FR-46 (v0.73): генератор встроенного примера-стола.
 * Файл собирается через LabStore — схема FR-23 гарантированно валидна;
 * ручная правка JSON запрещена (NFR-4). Пересборка: npx vitest run tools/buildExampleWorkspace.test.ts
 */

const OUT = resolve(import.meta.dirname, '../content/examples/demo-workspace.json');

function buildScene(): string {
  const lab = new LabStore();

  // Ряд 1: зона сборки атома + собранный атом + заметка о составе.
  const builderId = lab.addBuilder({ x: 60, y: 60 });
  lab.builderAdd(builderId, 'protons', 8);
  lab.builderAdd(builderId, 'neutrons', 8);
  lab.builderAdd(builderId, 'electrons', 8);
  lab.buildAtom(builderId);
  const note1 = lab.addNote({ x: 540, y: 60 });
  lab.resizeNote(note1, 360, 160);
  lab.updateNoteText(
    note1,
    'Сборка атома: из частиц собран один атом кислорода — 8 p⁺, 8 n⁰, 8 e⁻ (заряд 0). ' +
      'Меняйте счётчики +/− и нажимайте «Собрать» — получите другой элемент или ион. ' +
      'Атом рядом с зоной можно разобрать обратно кнопкой «Разобрать».',
  );

  // Ряд 2: свободные атомы + инструкция, зона реакции с реагентами и продуктом + комментарий.
  lab.addAtom('H', { x: 90, y: 470 });
  lab.addAtom('H', { x: 160, y: 470 });
  lab.addAtom('O', { x: 230, y: 470 });
  lab.addAtom('C', { x: 300, y: 470 });
  const note2 = lab.addNote({ x: 390, y: 440 });
  lab.resizeNote(note2, 340, 120);
  lab.updateNoteText(
    note2,
    'Свободные атомы можно взять из «Реактивов» (кнопка в тулбаре: таблица элементов или вкладка «Вещества») ' +
      'либо добавить копию кнопкой «+» на соседнем атоме.',
  );
  const zoneId = lab.addZone({ x: 60, y: 600 });
  lab.renameZone(zoneId, 'Синтез воды');
  // Реагенты во входе (левая половина зоны), продукт в области результата (правая).
  // Координаты — с учётом измеренных габаритов: H₂/O₂ растут влево от якоря на 75 px,
  // H₂O — вертикальная, ±75 px от якоря; bbox молекул целиком в своей половине зоны.
  lab.addSubstance('h2', { x: 150, y: 660 });
  lab.addSubstance('h2', { x: 240, y: 660 });
  lab.addSubstance('o2', { x: 150, y: 760 });
  lab.addSubstance('h2o', { x: 340, y: 745 });
  lab.addSubstance('h2o', { x: 460, y: 745 });
  const note3 = lab.addNote({ x: 580, y: 600 });
  lab.resizeNote(note3, 340, 170);
  lab.updateNoteText(
    note3,
    'Зона реакции: положите реагенты во вход (левая половина) и нажмите «Запустить реакцию» — ' +
      'продукты появятся в области результата справа. Здесь: вода из 2 H₂ и O₂. ' +
      'Отчёт запишется текстовой карточкой из базы знаний, израсходованные реагенты останутся призраками с кнопкой ↩.',
  );

  // Ряд 3: более сложное вещество + заметка.
  lab.addSubstance('c2h5oh', { x: 70, y: 960 });
  const note4 = lab.addNote({ x: 400, y: 940 });
  lab.resizeNote(note4, 340, 130);
  lab.updateNoteText(
    note4,
    'Более сложное вещество собирается теми же связями: этанол C₂H₅OH — цепь C–C, связи C–O и O–H. ' +
      'Клик по подписи молекулы открывает меню свойств, ⓘ — 3D-инспектор с моделью.',
  );

  return JSON.stringify(serializeWorkspace(lab.getSnapshot()), null, 2);
}

describe('FR-46 (v0.73): пример-стол генерируется из LabStore и валиден по схеме FR-23', () => {
  it('content/examples/demo-workspace.json пересобран и парсится', () => {
    const json = buildScene();
    mkdirSync(dirname(OUT), { recursive: true });
    writeFileSync(OUT, json);
    const parsed = parseWorkspace(json);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.file.builders).toHaveLength(1);
    expect(parsed.file.builders[0]).toMatchObject({ protons: 8, neutrons: 8, electrons: 8 });
    expect(parsed.file.zones).toHaveLength(1);
    expect(parsed.file.zones[0].title).toBe('Синтез воды');
    expect(parsed.file.notes.length).toBeGreaterThanOrEqual(4);
    // Атом O из сборки + 4 свободных + молекулы 2×H2, O2, 2×H2O, C2H5OH.
    expect(Object.keys(parsed.file.atoms)).toHaveLength(5 + 2 * 2 + 2 + 2 * 3 + 9);
  });
});
