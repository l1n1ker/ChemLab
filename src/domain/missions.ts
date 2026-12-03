// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

/**
 * FR-36: движок заданий (первичный пользователь — самоучка).
 * Задание = файл рабочего пространства с встроенным дескриптором `mission`
 * (v0.35, content/missions/, TR-6); дерево заданий по тематикам — индексный
 * файл content/missions/index.json. Движок проверяет цель-предикат по
 * событиям Domain Core и не вводит новых доменных механик.
 * Лицензионные поля (v0.32): source/license/attribution обязательны
 * для заимствованных задач.
 */

import type { CalculationEvent, LabEvent, LabStore } from './labStore';
import type { QuantityField } from './quantity';

/** Источник заимствованной задачи (атрибуция, v0.32). */
export interface TaskSource {
  name: string;
  url: string;
  /** Идентификатор упражнения в первоисточнике. */
  exercise: string;
}

/** Цель-предикат «рассчитай» (через конвертер FR-8). */
export interface CalculateTarget {
  substanceId: string;
  /** Поле, куда ученик вводит данное из условия. */
  inputField: QuantityField;
  inputValue: number;
  inputTolerance: number;
  /** Поле с искомой величиной. */
  resultField: QuantityField;
  resultValue: number;
  resultTolerance: number;
}

export interface TaskDescriptor {
  id: string;
  type: 'calculate';
  /** Тема школьной программы (SPEC.md, раздел 14). */
  topic: string;
  prompt: string;
  /** Подсказки (v0.36: текстом в карточке условия; поле — для будущих форматов). */
  hints?: string[];
  target: CalculateTarget;
  license: string;
  source?: TaskSource;
  attribution?: string;
  /**
   * FR-36 (v0.36): id текстовой карточки с условием в файле задания.
   * При выполнении движок дописывает отметку в эту карточку.
   */
  noteId?: string;
}

/** Дерево заданий по тематикам (v0.35): content/missions/index.json. */
export interface MissionTreeTask {
  id: string;
  title: string;
  /** Путь к файлу задания относительно content/missions/. */
  file: string;
}

export interface MissionTreeTopic {
  id: string;
  title: string;
  tasks: MissionTreeTask[];
}

export interface MissionTree {
  topics: MissionTreeTopic[];
}

export interface MissionState {
  /** Активное задание (null — не запущено). */
  task: TaskDescriptor | null;
  /** Активное задание выполнено. */
  done: boolean;
  /** Id заданий, выполненных за сессию (отметки в дереве). */
  completedIds: string[];
}

const IDLE: MissionState = { task: null, done: false, completedIds: [] };

/**
 * Отметка о выполнении — контент карточки задания (RU, как весь контент);
 * попадает в сохранённый файл рабочего пространства (v0.36).
 */
export const TASK_DONE_MARK = '✅ Верно! Задание выполнено.';

/** Проверка предиката «рассчитай» по событию конвертера. */
export function matchesCalculate(target: CalculateTarget, event: CalculationEvent): boolean {
  return (
    event.substanceId === target.substanceId &&
    event.editedField === target.inputField &&
    Math.abs(event.values[target.inputField] - target.inputValue) <= target.inputTolerance &&
    Math.abs(event.values[target.resultField] - target.resultValue) <= target.resultTolerance
  );
}

export class MissionEngine {
  private state: MissionState = IDLE;
  private listeners = new Set<() => void>();
  private unsubscribe: (() => void) | null = null;
  private store: LabStore;

  constructor(store: LabStore) {
    this.store = store;
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = (): MissionState => this.state;

  private setState(next: MissionState): void {
    this.state = next;
    for (const listener of this.listeners) listener();
  }

  /** Запуск задания по его дескриптору (стол уже загружен из файла задания). */
  startTask(task: TaskDescriptor): void {
    this.unsubscribe?.();
    this.unsubscribe = this.store.subscribeEvents((event) => this.handleEvent(event));
    this.setState({ ...this.state, task, done: false });
  }

  /** Снять активное задание; выполненные за сессию сохраняются. */
  stop(): void {
    this.unsubscribe?.();
    this.unsubscribe = null;
    this.setState({ ...this.state, task: null, done: false });
  }

  private handleEvent(event: LabEvent): void {
    const { task, done } = this.state;
    if (!task || done || event.type !== 'calculation') return;
    if (!matchesCalculate(task.target, event)) return;

    // v0.36: отметка о выполнении дописывается в карточку условия на столе —
    // она попадает в сохранённый файл «условие + решение».
    if (task.noteId) {
      const note = this.store.getSnapshot().notes.find((n) => n.id === task.noteId);
      if (note && !note.text.includes(TASK_DONE_MARK)) {
        this.store.updateNoteText(note.id, `${note.text}\n\n${TASK_DONE_MARK}`);
      }
    }

    this.setState({
      ...this.state,
      done: true,
      completedIds: this.state.completedIds.includes(task.id)
        ? this.state.completedIds
        : [...this.state.completedIds, task.id],
    });
  }
}
