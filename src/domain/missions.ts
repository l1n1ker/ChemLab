// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

/**
 * FR-36: задания (первичный пользователь — самоучка).
 * Задание = файл рабочего пространства с встроенным дескриптором `mission`
 * (v0.35, content/missions/, TR-6); дерево заданий по тематикам — индексный
 * файл content/missions/index.json. Условие — текстовая карточка в файле
 * (v0.36/v0.37). Автопроверка решения отключена (v0.37, TBD): задание —
 * условие + рабочее пространство, проверяет учитель или сам ученик.
 * Лицензионные поля (v0.32): source/license/attribution обязательны
 * для заимствованных задач.
 */

/** Источник заимствованной задачи (атрибуция, v0.32). */
export interface TaskSource {
  name: string;
  url: string;
  /** Идентификатор упражнения в первоисточнике. */
  exercise: string;
}

export interface TaskDescriptor {
  id: string;
  /** Тема школьной программы (SPEC.md, раздел 14). */
  topic: string;
  prompt: string;
  license: string;
  /** v0.38: false — английский оригинал; 'machine' — машинный перевод до вычитки. */
  translated?: boolean | 'machine';
  source?: TaskSource;
  attribution?: string;
}

/** Дерево заданий по тематикам (v0.35): content/missions/index.json. */
export interface MissionTreeTask {
  id: string;
  title: string;
  /** Путь к файлу задания относительно content/missions/. */
  file: string;
  /** Номер упражнения в первоисточнике (v0.57), отображается перед названием. */
  exercise?: string;
}

export interface MissionTreeTopic {
  id: string;
  title: string;
  /** Класс школьной программы (v0.39) — для перегруппировки дерева «по классам». */
  grade?: number;
  tasks: MissionTreeTask[];
}

export interface MissionTree {
  topics: MissionTreeTopic[];
}
