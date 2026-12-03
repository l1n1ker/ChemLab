// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import type { MissionState, MissionTree } from '../domain/missions';
import { t } from '../i18n/ru';

/**
 * FR-36 (v0.36): выезжающая боковая панель у правого края — только
 * список ссылок: дерево разделов/тем → названия заданий. Условие задания —
 * предзаполненная карточка на столе (FR-35 внутри файла задания), панель
 * содержимого задания не показывает.
 */

interface MissionPanelProps {
  open: boolean;
  tree: MissionTree;
  state: MissionState;
  onStartTask: (file: string) => void;
  onClose: () => void;
}

export function MissionPanel({ open, tree, state, onStartTask, onClose }: MissionPanelProps) {
  return (
    <aside
      aria-label={t('mission.open')}
      aria-hidden={!open}
      className={`fixed inset-y-0 right-0 z-40 flex w-72 flex-col border-l border-slate-200 bg-white shadow-2xl transition-transform duration-200 dark:border-slate-700 dark:bg-slate-900 ${
        open ? 'translate-x-0' : 'pointer-events-none invisible translate-x-full'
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

      <nav className="min-h-0 flex-1 overflow-y-auto p-3">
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
                    const active = state.task?.id === item.id && !state.done;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          className={`w-full rounded-md border px-3 py-2 text-left text-sm ${
                            active
                              ? 'border-emerald-400 bg-emerald-50 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-100'
                              : 'border-slate-200 text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800'
                          }`}
                          onClick={() => onStartTask(item.file)}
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
      </nav>
    </aside>
  );
}
