// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { useState } from 'react';
import { SUBSTANCES } from '../domain/data/substances';
import { matchesSubstanceQuery } from '../domain/formulaSearch';
import type { SubstanceClass } from '../domain/types';
import { Formula } from '../graph/format';
import { t } from '../i18n/ru';

/**
 * FR-31/FR-32 (v0.42): вкладка «Вещества» — компактные строки в три колонки
 * (формула · название · теги). Фильтрация реально сокращает выборку;
 * теги кликабельны — нажатие применяет соответствующий фильтр.
 */

interface SubstancesTabProps {
  onAdd: (substanceId: string) => void;
  /** v0.44: наведение на строку — описание вещества в правой информационной области. */
  /** v0.64: одинарный клик/фокус — описание в информационной области; двойной клик — на поднос. */
  onSelect: (substanceId: string) => void;
  /** v0.63: показанная в инфо-области строка подсвечивается (липкая область). */
  shownId: string | null;
}

const CLASS_KEYS: SubstanceClass[] = ['simple', 'oxide', 'acid', 'base', 'salt'];

const CATALOG_ELEMENTS = [
  ...new Set(SUBSTANCES.flatMap((s) => s.structure.atoms.map((a) => a.element))),
].sort();

/** v0.46: ширина чипа формулы — по самой длинной формуле каталога. */
const FORMULA_CH = Math.max(...SUBSTANCES.map((s) => s.displayFormula.length));

export function SubstancesTab({ onAdd, onSelect, shownId }: SubstancesTabProps) {
  const [classFilter, setClassFilter] = useState<'any' | SubstanceClass>('any');
  const [elementFilter, setElementFilter] = useState<'any' | string>('any');
  const [stateFilter, setStateFilter] = useState<'any' | 'solid' | 'liquid' | 'gas'>('any');
  const [search, setSearch] = useState('');

  function matches(substanceId: string): boolean {
    const substance = SUBSTANCES.find((s) => s.id === substanceId)!;
    if (classFilter !== 'any' && substance.class !== classFilter) return false;
    if (stateFilter !== 'any' && substance.stateAtSTP !== stateFilter) return false;
    if (
      elementFilter !== 'any' &&
      !substance.structure.atoms.some((a) => a.element === elementFilter)
    ) {
      return false;
    }
    return matchesSubstanceQuery(search, substance);
  }

  const visible = SUBSTANCES.filter((s) => matches(s.id));

  function resetFilters() {
    setClassFilter('any');
    setElementFilter('any');
    setStateFilter('any');
    setSearch('');
  }

  return (
    // issue #2: панель фильтров закреплена — скроллится только список веществ.
    <div className="flex h-full min-h-0 flex-col">
      <div className="mb-3 flex shrink-0 flex-wrap items-center gap-2 text-xs">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('shop.search.placeholder')}
          className="w-48 rounded-md border border-slate-300 bg-white px-2 py-1.5 text-slate-900 focus:border-sky-400 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        />
        <select
          aria-label={t('shop.filter.class')}
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value as typeof classFilter)}
          className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        >
          <option value="any">
            {t('shop.filter.class')}: {t('shop.filter.any')}
          </option>
          {CLASS_KEYS.map((cls) => (
            <option key={cls} value={cls}>
              {t(`properties.class.${cls}`)}
            </option>
          ))}
        </select>
        <select
          aria-label={t('shop.filter.containsElement')}
          value={elementFilter}
          onChange={(e) => setElementFilter(e.target.value)}
          className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        >
          <option value="any">
            {t('shop.filter.containsElement')}: {t('shop.filter.any')}
          </option>
          {CATALOG_ELEMENTS.map((symbol) => (
            <option key={symbol} value={symbol}>
              {symbol}
            </option>
          ))}
        </select>
        <select
          aria-label={t('shop.filter.state')}
          value={stateFilter}
          onChange={(e) => setStateFilter(e.target.value as typeof stateFilter)}
          className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        >
          <option value="any">
            {t('shop.filter.state')}: {t('shop.filter.any')}
          </option>
          <option value="solid">{t('properties.state.solid')}</option>
          <option value="liquid">{t('properties.state.liquid')}</option>
          <option value="gas">{t('properties.state.gas')}</option>
        </select>
        <span className="text-slate-500 dark:text-slate-400">
          {t('shop.filter.matches', { count: visible.length })}
        </span>
        <button
          type="button"
          className="rounded-md bg-slate-200 px-2 py-1.5 text-slate-700 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          onClick={resetFilters}
        >
          {t('shop.filter.reset')}
        </button>
      </div>

      {visible.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-400 dark:text-slate-500">
          {t('shop.substances.empty')}
        </p>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto" data-testid="substances-list">
          <div className="grid grid-cols-3 gap-1.5">
            {visible.map((substance) => (
              <button
                key={substance.id}
                type="button"
                data-substance-card={substance.id}
                onClick={() => onSelect(substance.id)}
                onDoubleClick={() => onAdd(substance.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') onAdd(substance.id);
                }}
                onFocus={() => onSelect(substance.id)}
                className={`flex items-center justify-between gap-2 rounded-md bg-white px-2.5 py-1.5 text-left ring-1 hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 ${
                  // v0.63: показанная в инфо-области строка подсвечена.
                  substance.id === shownId ? 'ring-sky-600' : 'ring-slate-200 dark:ring-0'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    className="inline-block shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-sm font-semibold text-slate-900 dark:bg-slate-700 dark:text-slate-100"
                    style={{ width: `${FORMULA_CH}ch` }}
                  >
                    <Formula formula={substance.displayFormula} />
                  </span>
                  <span className="truncate text-xs text-slate-600 dark:text-slate-300">
                    {substance.name}
                  </span>
                </span>
                <span className="flex shrink-0 gap-1 text-[10px]">
                  {substance.class && (
                    // biome-ignore lint/a11y/useSemanticElements: тег внутри <button>-строки; вложенные кнопки недопустимы (a11y-переработка — v2+, SPEC v0.81)
                    <span
                      role="button"
                      tabIndex={0}
                      title={t('shop.tag.filterHint')}
                      onClick={(e) => {
                        e.stopPropagation();
                        setClassFilter(substance.class!);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.stopPropagation();
                          setClassFilter(substance.class!);
                        }
                      }}
                      className="cursor-pointer rounded bg-slate-200 px-1.5 py-0.5 text-slate-600 hover:bg-sky-200 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-sky-800"
                    >
                      {t(`properties.class.${substance.class}`)}
                    </span>
                  )}
                  {substance.stateAtSTP && (
                    // biome-ignore lint/a11y/useSemanticElements: тег внутри <button>-строки; вложенные кнопки недопустимы (a11y-переработка — v2+, SPEC v0.81)
                    <span
                      role="button"
                      tabIndex={0}
                      title={t('shop.tag.filterHint')}
                      onClick={(e) => {
                        e.stopPropagation();
                        setStateFilter(substance.stateAtSTP!);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.stopPropagation();
                          setStateFilter(substance.stateAtSTP!);
                        }
                      }}
                      className="cursor-pointer rounded bg-slate-200 px-1.5 py-0.5 text-slate-600 hover:bg-sky-200 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-sky-800"
                    >
                      {t(`properties.state.${substance.stateAtSTP}`)}
                    </span>
                  )}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
