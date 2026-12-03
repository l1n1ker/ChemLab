// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

/**
 * FR-36: контентный контракт заданий — задание = файл рабочего пространства
 * с дескриптором `mission` (v0.35); условие — карточка на пустом столе (v0.37);
 * массовый занос оригиналов скриптом (v0.38); лицензионные поля обязательны (v0.32).
 * Чтение файлов — через import.meta.glob (content-as-code, TR-6), без node-API.
 */

import { describe, expect, it } from 'vitest';
import type { MissionTree } from './missions';
import { parseWorkspace } from './workspaceFile';

const files = import.meta.glob('../../content/missions/**/*.json', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const tree = JSON.parse(files['../../content/missions/index.json']) as MissionTree;

describe('FR-36 (v0.35…v0.38): контентный контракт файлов заданий', () => {
  it('дерево содержит темы с заданиями', () => {
    expect(tree.topics.length).toBeGreaterThan(0);
    expect(tree.topics[0].tasks.length).toBeGreaterThan(0);
  });

  it('каждая ссылка дерева ведёт на валидный файл: пустой стол, карточка условия, лицензия и атрибуция', () => {
    let count = 0;
    for (const topic of tree.topics) {
      for (const task of topic.tasks) {
        const raw = files[`../../content/missions/${task.file}`];
        expect(raw, `${task.file}: файла нет в бандле`).toBeTruthy();
        const parsed = parseWorkspace(raw);
        expect(parsed.ok, `${task.file}: файл не разобран`).toBe(true);
        if (!parsed.ok) continue;

        // v0.37: пустой стол — стартовые вещества ученик собирает сам.
        expect(Object.keys(parsed.file.atoms), task.file).toHaveLength(0);
        // Условие — одна карточка с текстом и строкой источника.
        expect(parsed.file.notes, task.file).toHaveLength(1);
        expect(parsed.file.notes[0].text, task.file).toContain('OpenStax');
        // Лицензионный контракт (v0.32).
        const mission = parsed.file.mission;
        expect(mission?.id, task.file).toBe(task.id);
        expect(mission?.license, task.file).toBe('CC BY 4.0');
        expect(mission?.source?.name, task.file).toContain('OpenStax');
        expect(mission?.source?.url, task.file).toMatch(/^https:\/\/openstax\.org\//);
        expect(mission?.attribution, task.file).toBeTruthy();
        count++;
      }
    }
    expect(count).toBeGreaterThan(1000);
  });
});
