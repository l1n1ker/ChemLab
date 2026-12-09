// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { useState } from 'react';
import type { MissionTree, MissionTreeTopic } from '../domain/missions';
import { t } from '../i18n/ru';

/**
 * FR-36 (v0.36…v0.39): выезжающая панель у правого края — только список
 * ссылок: дерево разделов/тем → названия заданий. Условие задания —
 * карточка на столе. Два вида (v0.39): «по темам» (как в источнике) и
 * «по классам» (перегруппировка тем по атрибуту grade); переключатель —
 * в заголовке панели.
 */

interface MissionPanelProps {
  open: boolean;
  tree: MissionTree;
  onStartTask: (file: string) => void;
  onClose: () => void;
}

type ViewMode = 'source' | 'grade';

function TopicGroup({
  topic,
  onStartTask,
}: {
  topic: MissionTreeTopic;
  onStartTask: (file: string) => void;
}) {
  return (
    <details className="group">
      <summary className="cursor-pointer truncate whitespace-nowrap rounded-md px-2 py-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800">
        {topic.title}
      </summary>
      {/* v0.57: компактные текстовые ссылки с номером упражнения источника */}
      <ul className="mt-1 pl-2">
        {topic.tasks.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              className="w-full rounded px-2 py-0.5 text-left text-sm text-slate-800 hover:bg-slate-100 hover:underline dark:text-slate-200 dark:hover:bg-slate-800"
              onClick={() => onStartTask(item.file)}
            >
              {item.exercise && (
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                  {item.exercise}.
                </span>
              )}{' '}
              {item.title}
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}

export function MissionPanel({ open, tree, onStartTask, onClose }: MissionPanelProps) {
  const [view, setView] = useState<ViewMode>('source');

  // «По классам»: темы перегруппированы по атрибуту grade (v0.39).
  const byGrade = new Map<number, MissionTreeTopic[]>();
  for (const topic of tree.topics) {
    const grade = topic.grade ?? 0;
    byGrade.set(grade, [...(byGrade.get(grade) ?? []), topic]);
  }
  const grades = [...byGrade.keys()].sort((a, b) => a - b);

  return (
    <aside
      aria-label={t('mission.open')}
      aria-hidden={!open}
      className={`fixed inset-y-0 right-0 z-40 flex w-[30rem] max-w-[92vw] flex-col border-l border-slate-200 bg-white shadow-2xl transition-transform duration-200 dark:border-slate-700 dark:bg-slate-900 ${
        open ? 'translate-x-0' : 'pointer-events-none invisible translate-x-full'
      }`}
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-700">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
          {t('mission.open')}
        </h2>
        <div className="flex items-center gap-1">
          {/* v0.39: переключатель вида дерева */}
          {/* biome-ignore lint/a11y/useSemanticElements: группа кнопок-переключателей, семантического аналога нет */}
          <div
            role="group"
            aria-label={t('mission.view.label')}
            className="flex rounded-md border border-slate-300 dark:border-slate-600"
          >
            {(['source', 'grade'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={view === mode}
                className={`px-2 py-0.5 text-xs ${
                  view === mode
                    ? 'bg-slate-700 text-white dark:bg-slate-200 dark:text-slate-900'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
                onClick={() => setView(mode)}
              >
                {t(mode === 'source' ? 'mission.view.source' : 'mission.view.grade')}
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-label={t('mission.collapse')}
            className="rounded-md bg-slate-200 px-2 py-1 text-xs text-slate-700 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            onClick={onClose}
          >
            ✕
          </button>
        </div>
      </div>

      <nav className="min-h-0 flex-1 overflow-y-auto p-3">
        {view === 'source' ? (
          <ul className="space-y-2">
            {tree.topics.map((topic) => (
              <li key={topic.id}>
                <TopicGroup topic={topic} onStartTask={onStartTask} />
              </li>
            ))}
          </ul>
        ) : (
          <ul className="space-y-2">
            {grades.map((grade) => (
              <li key={grade}>
                <details className="group">
                  <summary className="cursor-pointer rounded-md px-2 py-1.5 text-sm font-bold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800">
                    {t('mission.grade', { grade })}
                  </summary>
                  <ul className="mt-1 space-y-2 pl-2">
                    {byGrade.get(grade)!.map((topic) => (
                      <li key={topic.id}>
                        <TopicGroup topic={topic} onStartTask={onStartTask} />
                      </li>
                    ))}
                  </ul>
                </details>
              </li>
            ))}
          </ul>
        )}
      </nav>
    </aside>
  );
}
