// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

/**
 * FR-36: контентный контракт заданий — задание = файл рабочего пространства
 * с дескриптором `mission` (v0.35); условие — карточка на пустом столе,
 * без автопроверки (v0.37); лицензионные поля обязательны (v0.32).
 */

import { describe, expect, it } from 'vitest';
import type { MissionTree } from './missions';
import { parseWorkspace } from './workspaceFile';
import indexJson from '../../content/missions/index.json';
import waterTaskRaw from '../../content/missions/water/01-moles-36g.json?raw';

const tree = indexJson as MissionTree;

describe('FR-36 (v0.35…v0.37): задание = файл рабочего пространства', () => {
  it('индекс дерева ссылается на существующую тему и файл задания', () => {
    expect(tree.topics.length).toBeGreaterThan(0);
    const task = tree.topics[0].tasks[0];
    expect(task.id).toBe('water-moles-36g');
    expect(task.file).toBe('water/01-moles-36g.json');
  });

  it('файл задания — валидное рабочее пространство: пустой стол + карточка условия + дескриптор', () => {
    const parsed = parseWorkspace(waterTaskRaw);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    // v0.37: без предзаполненных веществ — воду ученик собирает сам.
    expect(Object.keys(parsed.file.atoms)).toHaveLength(0);
    expect(Object.keys(parsed.file.bonds)).toHaveLength(0);
    // Условие — текстовая карточка; в ней только задача и атрибуция.
    expect(parsed.file.notes).toHaveLength(1);
    expect(parsed.file.notes[0].text).toContain('ЗАДАНИЕ');
    expect(parsed.file.notes[0].text).toContain('36 г воды');
    expect(parsed.file.notes[0].text).toContain('OpenStax');
    expect(parsed.file.mission?.id).toBe('water-moles-36g');
  });

  it('заимствованная задача несёт source, license CC BY 4.0 и атрибуцию с пометкой перевода (v0.32)', () => {
    const parsed = parseWorkspace(waterTaskRaw);
    if (!parsed.ok || !parsed.file.mission) throw new Error('Файл задания не разобран');
    const mission = parsed.file.mission;
    expect(mission.license).toBe('CC BY 4.0');
    expect(mission.source?.name).toContain('OpenStax');
    expect(mission.source?.url).toMatch(/^https:\/\/openstax\.org\//);
    expect(mission.attribution).toContain('Адаптированный перевод');
  });
});
