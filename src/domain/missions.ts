// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

/**
 * FR-36: движок заданий и миссия-пакеты (первичный пользователь — самоучка).
 * Дескрипторы декларативны (content/missions/, TR-6); движок проверяет
 * цель-предикат по событиям Domain Core и не вводит новых доменных механик.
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
  hints: string[];
  target: CalculateTarget;
  license: string;
  source?: TaskSource;
  attribution?: string;
}

export interface MissionPack {
  id: string;
  title: string;
  description: string;
  topic: string;
  tasks: TaskDescriptor[];
}

export interface MissionState {
  pack: MissionPack | null;
  /** Индекс текущей задачи в пакете. */
  taskIndex: number;
  /** Id выполненных задач. */
  done: string[];
  /** Сколько подсказок текущей задачи уже открыто. */
  hintsShown: number;
  /** Все задачи пакета выполнены. */
  finished: boolean;
}

const IDLE: MissionState = { pack: null, taskIndex: 0, done: [], hintsShown: 0, finished: false };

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

  /** Запуск пакета: прогресс обнуляется, движок слушает события стола. */
  startPack(pack: MissionPack): void {
    this.unsubscribe?.();
    this.unsubscribe = this.store.subscribeEvents((event) => this.handleEvent(event));
    this.setState({ pack, taskIndex: 0, done: [], hintsShown: 0, finished: false });
  }

  stop(): void {
    this.unsubscribe?.();
    this.unsubscribe = null;
    this.setState(IDLE);
  }

  currentTask(): TaskDescriptor | null {
    const { pack, taskIndex, finished } = this.state;
    if (!pack || finished) return null;
    return pack.tasks[taskIndex] ?? null;
  }

  /** Открыть следующую подсказку текущей задачи. */
  useHint(): void {
    const task = this.currentTask();
    if (!task || this.state.hintsShown >= task.hints.length) return;
    this.setState({ ...this.state, hintsShown: this.state.hintsShown + 1 });
  }

  private handleEvent(event: LabEvent): void {
    const task = this.currentTask();
    if (!task || event.type !== 'calculation') return;
    if (!matchesCalculate(task.target, event)) return;

    const done = [...this.state.done, task.id];
    const finished = done.length === this.state.pack!.tasks.length;
    this.setState({
      ...this.state,
      done,
      finished,
      taskIndex: finished ? this.state.taskIndex : this.state.taskIndex + 1,
      hintsShown: 0,
    });
  }
}
