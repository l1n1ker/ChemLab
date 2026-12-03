// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { useState } from 'react';
import type { MissionEngine, MissionPack, MissionState } from '../domain/missions';
import { t } from '../i18n/ru';

/**
 * FR-36 (v0.34): боковая сворачиваемая панель-карточка задания —
 * текст, чек-лист шагов, подсказки из дескриптора. Отделена от стола:
 * не смешивается с учебными записями ученика (FR-35).
 */

interface MissionPanelProps {
  packs: MissionPack[];
  engine: MissionEngine;
  state: MissionState;
}

export function MissionPanel({ packs, engine, state }: MissionPanelProps) {
  const [collapsed, setCollapsed] = useState(false);
  const { pack } = state;
  const task = pack && !state.finished ? (pack.tasks[state.taskIndex] ?? null) : null;

  // Свёрнутый вид — иконка с индикатором прогресса (v0.34).
  if (collapsed) {
    return (
      <button
        type="button"
        className="fixed right-4 top-16 z-40 rounded-full bg-emerald-600 px-3 py-2 text-sm font-semibold text-white shadow-lg hover:bg-emerald-500"
        onClick={() => setCollapsed(false)}
      >
        {t('mission.open')}
        {pack && ` · ${state.done.length}/${pack.tasks.length}`}
      </button>
    );
  }

  return (
    <aside
      aria-label={t('mission.open')}
      className="fixed right-4 top-16 z-40 flex max-h-[70vh] w-80 flex-col rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900"
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-3 py-2 dark:border-slate-700">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
          {t('mission.open')}
        </h2>
        <button
          type="button"
          aria-label={t('mission.collapse')}
          className="rounded-md bg-slate-200 px-2 py-0.5 text-xs text-slate-700 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          onClick={() => setCollapsed(true)}
        >
          —
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {!pack ? (
          <ul className="space-y-2">
            {packs.map((p) => (
              <li
                key={p.id}
                className="rounded-lg border border-slate-200 p-3 dark:border-slate-700"
              >
                <p className="font-semibold text-slate-900 dark:text-slate-100">{p.title}</p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{p.description}</p>
                <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                  {t('mission.topics')}: {p.topic}
                </p>
                <button
                  type="button"
                  className="mt-2 rounded-md bg-emerald-600 px-3 py-1 text-sm font-semibold text-white hover:bg-emerald-500"
                  onClick={() => engine.startPack(p)}
                >
                  {t('mission.start')}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div>
            <p className="font-semibold text-slate-900 dark:text-slate-100">{pack.title}</p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {state.finished
                ? t('mission.progress', { current: pack.tasks.length, total: pack.tasks.length })
                : t('mission.progress', { current: state.taskIndex + 1, total: pack.tasks.length })}
            </p>

            {/* Чек-лист шагов */}
            <ul className="mt-2 space-y-1">
              {pack.tasks.map((item, i) => (
                <li key={item.id} className="flex items-center gap-2 text-sm">
                  <span aria-hidden>
                    {state.done.includes(item.id) ? '✅' : i === state.taskIndex && !state.finished ? '▶️' : '⬜'}
                  </span>
                  <span
                    className={
                      state.done.includes(item.id)
                        ? 'text-slate-400 line-through dark:text-slate-500'
                        : 'text-slate-700 dark:text-slate-300'
                    }
                  >
                    {item.topic}
                  </span>
                </li>
              ))}
            </ul>

            {state.finished ? (
              <p className="mt-3 rounded-md bg-emerald-100 px-3 py-2 text-sm font-semibold text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200">
                {t('mission.packDone')}
              </p>
            ) : (
              task && (
                <div className="mt-3">
                  <p className="text-sm text-slate-800 dark:text-slate-200">{task.prompt}</p>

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

                  {task.attribution && (
                    <p className="mt-3 text-[10px] leading-snug text-slate-400 dark:text-slate-500">
                      {t('mission.source')}: {task.attribution}
                    </p>
                  )}
                </div>
              )
            )}

            <div className="mt-3 flex gap-2">
              <button
                type="button"
                className="rounded-md bg-slate-200 px-3 py-1 text-xs text-slate-700 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                onClick={() => engine.stop()}
              >
                {t('mission.stop')}
              </button>
              {state.finished && (
                <button
                  type="button"
                  className="rounded-md bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-500"
                  onClick={() => engine.startPack(pack)}
                >
                  {t('mission.restart')}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
