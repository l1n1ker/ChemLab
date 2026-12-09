// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { useState } from 'react';
import { ELEMENTS } from '../domain/data/elements';
import {
  type ElementCategory,
  PERIODIC_TABLE,
  type PeriodicEntry,
} from '../domain/data/periodicTable';
import { fmt } from '../graph/format';
import { t } from '../i18n/ru';
import { useVisualSettings } from '../visualSettings';
import { elementColor } from './elementColors';
import type { TableLayout } from './layouts';

/**
 * FR-28/FR-29/FR-30: вкладка «Атомы» — полная периодическая таблица.
 * Активны элементы контентного набора M1 (18); фильтры и поиск затемняют
 * без перестановки; клик по активной ячейке — в корзину.
 */

interface AtomsTabProps {
  layout: TableLayout;
  onAdd: (symbol: string) => void;
  /** v0.64: одинарный клик/фокус — карточка в информационной области; двойной клик — на поднос. */
  onSelect: (symbol: string) => void;
  /** v0.63: показанная в инфо-области ячейка подсвечивается (липкая область). */
  shownSymbol: string | null;
}

interface Filters {
  category: 'any' | ElementCategory;
  state: 'any' | 'solid' | 'liquid' | 'gas';
  valence: 'any' | '1' | '2' | '3' | '4';
}

const INITIAL_FILTERS: Filters = {
  category: 'any',
  state: 'any',
  valence: 'any',
};

function isActive(entry: PeriodicEntry): boolean {
  return entry.symbol in ELEMENTS;
}

export function AtomsTab({ layout, onAdd, onSelect, shownSymbol }: AtomsTabProps) {
  const [filters, setFilters] = useState<Filters>(INITIAL_FILTERS);
  // FR-42 (v0.58): переопределения палитры из настроек визуала.
  const vs = useVisualSettings();
  const [search, setSearch] = useState('');
  const [rowSel, setRowSel] = useState<number | null>(null);
  const [colSel, setColSel] = useState<number | null>(null);
  const [rejectedHint, setRejectedHint] = useState(false);

  function matches(entry: PeriodicEntry): boolean {
    if (filters.category !== 'any' && entry.category !== filters.category) return false;
    if (filters.state !== 'any' && entry.stateAtSTP !== filters.state) return false;
    if (filters.valence !== 'any') {
      const element = ELEMENTS[entry.symbol];
      if (!element?.valences.includes(Number(filters.valence))) return false;
    }
    if (rowSel !== null && entry.period !== rowSel) return false;
    if (colSel !== null && layout.positions[entry.number][0] !== colSel) return false;
    const q = search.trim().toLowerCase();
    if (q !== '') {
      const hit = entry.symbol.toLowerCase().startsWith(q) || entry.name.toLowerCase().includes(q);
      if (!hit) return false;
    }
    return true;
  }

  const activeMatches = PERIODIC_TABLE.filter((e) => isActive(e) && matches(e)).length;

  function resetFilters() {
    setFilters(INITIAL_FILTERS);
    setSearch('');
    setRowSel(null);
    setColSel(null);
    setRejectedHint(false);
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('shop.search.placeholder')}
          className="w-48 rounded-md border border-slate-300 bg-white px-2 py-1.5 text-slate-900 focus:border-sky-400 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        />
        <select
          aria-label={t('shop.filter.category')}
          value={filters.category}
          onChange={(e) =>
            setFilters({ ...filters, category: e.target.value as Filters['category'] })
          }
          className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        >
          <option value="any">
            {t('shop.filter.category')}: {t('shop.filter.any')}
          </option>
          <option value="metal">{t('atomcard.category.metal')}</option>
          <option value="nonmetal">{t('atomcard.category.nonmetal')}</option>
          <option value="metalloid">{t('atomcard.category.metalloid')}</option>
        </select>
        <select
          aria-label={t('shop.filter.state')}
          value={filters.state}
          onChange={(e) => setFilters({ ...filters, state: e.target.value as Filters['state'] })}
          className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        >
          <option value="any">
            {t('shop.filter.state')}: {t('shop.filter.any')}
          </option>
          <option value="solid">{t('properties.state.solid')}</option>
          <option value="liquid">{t('properties.state.liquid')}</option>
          <option value="gas">{t('properties.state.gas')}</option>
        </select>
        <select
          aria-label={t('shop.filter.valence')}
          value={filters.valence}
          onChange={(e) =>
            setFilters({ ...filters, valence: e.target.value as Filters['valence'] })
          }
          className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        >
          <option value="any">
            {t('shop.filter.valence')}: {t('shop.filter.any')}
          </option>
          {['1', '2', '3', '4'].map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </select>
        <span className="text-slate-600 dark:text-slate-400">
          {t('shop.filter.matches', { count: activeMatches })}
        </span>
        <button
          type="button"
          className="rounded-md bg-slate-200 px-2 py-1.5 text-slate-700 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          onClick={resetFilters}
        >
          {t('shop.filter.reset')}
        </button>
      </div>

      {rejectedHint && (
        <div
          role="status"
          className="mb-2 flex items-center gap-2 rounded-md bg-amber-100 px-3 py-1.5 text-xs text-amber-800 dark:bg-slate-800 dark:text-amber-200"
        >
          {t('shop.filter.rejected')}
          <button type="button" className="underline" onClick={resetFilters}>
            {t('shop.filter.reset')}
          </button>
        </div>
      )}

      <div
        className="grid gap-1"
        style={{ gridTemplateColumns: 'auto repeat(18, minmax(52px, 1fr))' }}
      >
        {/* v0.46: двойная нумерация групп — строка IUPAC (1–18) над школьной (FR-30) */}
        <span />
        {Array.from({ length: 18 }, (_, i) => i + 1).map((num) => (
          <button
            key={`iupac-${num}`}
            type="button"
            aria-pressed={colSel === num}
            onClick={() => setColSel(colSel === num ? null : num)}
            className={`rounded px-0.5 py-0.5 text-center text-[9px] font-semibold ${
              colSel === num
                ? 'bg-sky-600 text-white'
                : 'text-slate-500 hover:bg-slate-200 dark:text-slate-500 dark:hover:bg-slate-800'
            }`}
          >
            {num}
          </button>
        ))}

        {/* Заголовки колонок — клик выделяет колонку (FR-29) */}
        <span />
        {layout.columnLabels.map((label, i) => (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: подписи колонок статичны (1–18, I A…VIII B), порядок не меняется
            key={label + i}
            type="button"
            aria-pressed={colSel === i + 1}
            onClick={() => setColSel(colSel === i + 1 ? null : i + 1)}
            className={`rounded px-0.5 py-1 text-center text-[10px] font-semibold ${
              colSel === i + 1
                ? 'bg-sky-600 text-white'
                : 'text-slate-600 hover:bg-slate-200 dark:text-slate-400 dark:hover:bg-slate-800'
            }`}
          >
            {label}
          </button>
        ))}

        {/* Строки периодов 1–7 + f-блок */}
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((row) => (
          <span key={`row-${row}`} className="contents">
            <button
              type="button"
              aria-pressed={rowSel === row}
              disabled={row > 7}
              onClick={() => setRowSel(rowSel === row ? null : row)}
              className={`rounded px-1 text-[10px] font-semibold ${
                rowSel === row
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-600 hover:bg-slate-200 dark:text-slate-400 dark:hover:bg-slate-800'
              } ${row > 7 ? 'opacity-40' : ''}`}
            >
              {row > 7 ? '*' : row}
            </button>
            {PERIODIC_TABLE.filter((e) => layout.positions[e.number][1] === row).map((entry) => {
              const [col] = layout.positions[entry.number];
              const active = isActive(entry);
              const matched = matches(entry);
              const dimmed = !matched;
              return (
                // biome-ignore lint/a11y/useSemanticElements: ячейка таблицы Менделеева — интерактивный элемент сетки, семантического аналога нет
                <div
                  key={entry.number}
                  role="button"
                  tabIndex={active ? 0 : -1}
                  aria-disabled={!active || dimmed}
                  data-element-cell={entry.symbol}
                  data-dimmed={dimmed || undefined}
                  title={entry.name}
                  style={{
                    gridColumn: col + 1,
                    backgroundColor: elementColor(entry, vs.groupColors),
                  }}
                  className={`relative flex min-h-14 cursor-pointer flex-col items-center justify-start rounded px-0.5 pt-3 text-slate-900 transition-opacity ${
                    !active || dimmed ? 'opacity-25' : ''
                  } ${!active ? 'cursor-not-allowed' : ''} ${
                    // v0.63: показанная в инфо-области ячейка подсвечена.
                    entry.symbol === shownSymbol ? 'ring-2 ring-sky-600' : ''
                  }`}
                  onClick={() => {
                    if (!active) return;
                    if (dimmed) {
                      setRejectedHint(true);
                      return;
                    }
                    // v0.64: клик — выбор и карточка; на поднос — двойной клик.
                    onSelect(entry.symbol);
                  }}
                  onDoubleClick={() => {
                    if (active && !dimmed) onAdd(entry.symbol);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && active && !dimmed) onAdd(entry.symbol);
                  }}
                  onFocus={() => onSelect(entry.symbol)}
                >
                  {/* v0.42: ячейка как на учебном плакате — номер, символ, название, масса */}
                  <span className="absolute left-1 top-0.5 text-[8px]">{entry.number}</span>
                  <span className="text-sm font-bold leading-none">{entry.symbol}</span>
                  <span className="w-full truncate px-0.5 text-center text-[8px] leading-tight">
                    {entry.name}
                  </span>
                  <span className="text-[8px] leading-tight">
                    {ELEMENTS[entry.symbol] ? fmt(ELEMENTS[entry.symbol].atomicMass, 3) : ''}
                  </span>
                </div>
              );
            })}
          </span>
        ))}
      </div>
    </div>
  );
}
