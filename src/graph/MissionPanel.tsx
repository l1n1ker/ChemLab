// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { useState } from 'react';
import type { MissionEngine, MissionState, MissionTree } from '../domain/missions';
import { t } from '../i18n/ru';

/**
 * FR-36 (v0.35): выезжающая боковая панель у левого края с деревом
 * заданий по разделам/темам (структура — как оглавление источника).
 * Активное задание — карточка в той же панели: текст, подсказки по одной,
 * атрибуция, индикатор выполнения. Панель отделена от стола.
 */

interface MissionPanelProps {
  open: boolean;
  tree: MissionTree;
  engine: MissionEngine;
  state: MissionState;
  onStartTask: (file: string) => void;
  onClose: () => void;
}

export function MissionPanel({ open, tree, engine, state, onStartTask, onClose }: MissionPanelProps) {
  const [view, setView] = useState<'tree' | 'task'>('tree');
  const { task } = state;
  const showTask = view === 'task' && task !== null;

  return (
    <aside
      aria-label={t('mission.open')}
      aria-hidden={!open}
      className={`fixed inset-y-0 left-0 z-40 flex w-80 flex-col border-r border-slate-200 bg-white shadow-2xl transition-transform duration-200 dark:border-slate-700 dark:bg-slate-900 ${
        open ? 'translate-x-0' : 'pointer-events-none invisible -translate-x-full'
      }`}
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-700">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
          {t('mission.open')}
          {state.completedIds.length > 0 && (
            <span className="ml-2 text-emerald-600 dark:text-emerald-400">
              {state.completedIds.length}✓
            </span>
          )}
        </h2>
        <button
          type="button"
          aria-label={t('mission.collapse')}
          className="rounded-md bg-slate-200 px-2 py-1 text-xs text-slate-700 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          onClick={onClose}
        >
          ✕
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {!showTask ? (
          /* Дерево: разделы/темы → названия заданий */
          <ul className="space-y-2">
            {tree.topics.map((topic) => (
              <li key={topic.id}>
                <details open className="group">
                  <summary className="cursor-pointer rounded-md px-2 py-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800">
                    {topic.title}
                  </summary>
                  <ul className="mt-1 space-y-1 pl-2">
                    {topic.tasks.map((item) => {
                      const completed = state.completedIds.includes(item.id);
                      const active = task?.id === item.id && !state.done;
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            className={`w-full rounded-md border px-3 py-2 text-left text-sm ${
                              active
                                ? 'border-emerald-400 bg-emerald-50 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-100'
                                : 'border-slate-200 text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800'
                            }`}
                            onClick={() => {
                              onStartTask(item.file);
                              setView('task');
                            }}
                          >
                            {completed && '✓ '}
                            {item.title}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </details>
              </li>
            ))}
          </ul>
        ) : (
          /* Карточка активного задания */
          <div>
            <p className="text-xs text-slate-400 dark:text-slate-500">{task.topic}</p>
            <p className="mt-1 text-sm text-slate-800 dark:text-slate-200">{task.prompt}</p>

            {state.done ? (
              <p className="mt-3 rounded-md bg-emerald-100 px-3 py-2 text-sm font-semibold text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200">
                {t('mission.taskDone')}
              </p>
            ) : (
              <>
                {state.hintsShown > 0 && (
                  <ul className="mt-2 space-y-1">
                    {task.hints.slice(0, state.hintsShown).map((hint, i) => (
                      <li
                        key={i}
                        className="rounded-md bg-amber-50 px-2 py-1 text-xs text-amber-800 dark:bg-amber-900/30 dark:text-amber-200"
                      >
                        {hint}
                      </li>
                    ))}
                  </ul>
                )}
                {state.hintsShown < task.hints.length && (
                  <button
                    type="button"
                    className="mt-2 rounded-md border border-amber-300 px-2 py-1 text-xs text-amber-700 hover:bg-amber-50 dark:border-amber-700 dark:text-amber-300 dark:hover:bg-amber-900/30"
                    onClick={() => engine.useHint()}
                  >
                    {t('mission.hint')} ({state.hintsShown + 1}/{task.hints.length})
                  </button>
                )}
              </>
            )}

            {task.attribution && (
              <p className="mt-3 text-[10px] leading-snug text-slate-400 dark:text-slate-500">
                {t('mission.source')}: {task.attribution}
              </p>
            )}

            <button
              type="button"
              className="mt-3 rounded-md bg-slate-200 px-3 py-1 text-xs text-slate-700 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              onClick={() => setView('tree')}
            >
              {t('mission.back')}
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
