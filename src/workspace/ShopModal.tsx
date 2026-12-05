// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { useEffect, useState } from 'react';
import type { ParticleKind } from '../domain/atomBuilder';
import { getSubstance } from '../domain/data/substances';
import { fmt, Formula } from '../graph/format';
import { KbBlock } from '../graph/KbBlock';
import { useDraggable } from '../graph/useDraggable';
import { t } from '../i18n/ru';
import { AtomCardContent } from './AtomCard';
import { getLayout } from './layouts';
import { AtomsTab } from './AtomsTab';
import { PARTICLES, ParticlesTab } from './ParticlesTab';
import { SubstancesTab } from './SubstancesTab';

/**
 * FR-28…32 (v0.44): «Реактивы» — увеличенное модальное окно, две колонки.
 * Слева — вкладки «Атомы» (таблица), «Вещества» (строки каталога)
 * и «Частицы» (FR-44, v0.61 — для зоны сборки атома).
 * Справа узкая колонка: верх — область информации об объекте под указателем
 * (пустая по умолчанию), низ — поднос (бывшая корзина). «Готово» размещает
 * набранное на столе. Поднос — не объекты домена до размещения (FR-28).
 */

export interface CartEntry {
  kind: 'element' | 'substance' | 'particle';
  id: string;
}

interface ShopModalProps {
  open: boolean;
  onClose: () => void;
  onDone: (cart: CartEntry[]) => void;
}

type HoverInfo = { kind: 'element' | 'substance' | 'particle'; id: string } | null;

function cartKey(entry: CartEntry): string {
  return `${entry.kind}:${entry.id}`;
}

/** FR-31 (v0.44): краткое описание вещества для информационной области. */
function SubstanceInfo({ id }: { id: string }) {
  const substance = getSubstance(id);
  const properties = substance.properties;
  return (
    <div className="text-sm" data-shop-info="substance">
      <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
        <Formula formula={substance.displayFormula} />
      </p>
      <p className="mt-0.5 text-slate-700 dark:text-slate-200">{substance.name}</p>
      <p className="mt-1 flex gap-1 text-[10px]">
        {substance.class && (
          <span className="rounded bg-slate-200 px-1.5 py-0.5 text-slate-600 dark:bg-slate-700 dark:text-slate-300">
            {t(`properties.class.${substance.class}`)}
          </span>
        )}
        {substance.stateAtSTP && (
          <span className="rounded bg-slate-200 px-1.5 py-0.5 text-slate-600 dark:bg-slate-700 dark:text-slate-300">
            {t(`properties.state.${substance.stateAtSTP}`)}
          </span>
        )}
      </p>
      <dl className="mt-2 space-y-1 text-xs">
        <div className="flex justify-between gap-2">
          <dt className="text-slate-500 dark:text-slate-400">{t('properties.molarMass')}</dt>
          <dd className="text-slate-900 dark:text-slate-100">
            {fmt(substance.molarMass, 3)} {t('properties.molarMass.unit')}
          </dd>
        </div>
        {properties?.mp !== undefined && (
          <div className="flex justify-between gap-2">
            <dt className="text-slate-500 dark:text-slate-400">{t('properties.mp')}</dt>
            <dd className="text-slate-900 dark:text-slate-100">{properties.mp} °C</dd>
          </div>
        )}
        {properties?.bp !== undefined && (
          <div className="flex justify-between gap-2">
            <dt className="text-slate-500 dark:text-slate-400">{t('properties.bp')}</dt>
            <dd className="text-slate-900 dark:text-slate-100">{properties.bp} °C</dd>
          </div>
        )}
        {properties?.density !== undefined && (
          <div className="flex justify-between gap-2">
            <dt className="text-slate-500 dark:text-slate-400">{t('properties.density')}</dt>
            <dd className="text-slate-900 dark:text-slate-100">
              {fmt(properties.density, 2)} {t(`properties.densityUnit.${properties.densityUnit ?? 'g/cm3'}`)}
            </dd>
          </div>
        )}
      </dl>
      {substance.propertiesSource === 'pubchem' && (
        <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">{t('properties.source.pubchem')}</p>
      )}
      <KbBlock entityRef={`substance:${substance.id}`} />
    </div>
  );
}

export function ShopModal({ open, onClose, onDone }: ShopModalProps) {
  // FR-30 (v0.46): единая менделеевская раскладка, двойная нумерация групп.
  const layout = getLayout('mendeleev');
  const [tab, setTab] = useState<'atoms' | 'substances' | 'particles'>('atoms');
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [info, setInfo] = useState<HoverInfo>(null);
  // FR-43 (v0.60): модалка перетаскивается за заголовок.
  const { dragStyle, onHeaderPointerDown } = useDraggable();

  // Esc — отмена и очистка подноса (FR-28).
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCart([]);
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const addToCart = (entry: CartEntry) => setCart((prev) => [...prev, entry]);
  const decrement = (key: string) =>
    setCart((prev) => {
      const index = prev.findIndex((e) => cartKey(e) === key);
      return index === -1 ? prev : [...prev.slice(0, index), ...prev.slice(index + 1)];
    });

  const chips = [...new Set(cart.map(cartKey))].map((key) => ({
    key,
    count: cart.filter((e) => cartKey(e) === key).length,
  }));

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/60"
      onClick={() => {
        setCart([]);
        onClose();
      }}
    >
      <div
        role="dialog"
        aria-label={t('shop.open')}
        className="flex h-[90vh] w-[min(1400px,98vw)] flex-col rounded-xl bg-white shadow-2xl dark:bg-slate-900"
        style={dragStyle}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          data-modal-header
          className="flex cursor-move items-center gap-4 border-b border-slate-200 px-4 py-2 select-none dark:border-slate-700"
          onPointerDown={onHeaderPointerDown}
        >
          <div role="tablist" className="flex gap-1">
            {(['atoms', 'substances', 'particles'] as const).map((tabId) => (
              <button
                key={tabId}
                role="tab"
                aria-selected={tab === tabId}
                onClick={() => setTab(tabId)}
                className={`rounded-md px-3 py-1.5 text-sm font-semibold ${
                  tab === tabId ? 'bg-sky-500 text-white' : 'bg-slate-200 text-slate-700 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {t(`shop.tab.${tabId}`)}
              </button>
            ))}
          </div>

          <button
            type="button"
            aria-label={t('shop.close')}
            className="ml-auto rounded-md bg-slate-200 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            onClick={() => {
              setCart([]);
              onClose();
            }}
          >
            ✕
          </button>
        </div>

        <div className="flex min-h-0 flex-1">
          <div className="min-w-0 flex-1 overflow-y-auto p-4">
            {tab === 'atoms' && (
              <AtomsTab
                layout={layout}
                onAdd={(symbol) => addToCart({ kind: 'element', id: symbol })}
                onHover={(symbol) => setInfo(symbol ? { kind: 'element', id: symbol } : null)}
              />
            )}
            {tab === 'substances' && (
              <SubstancesTab
                onAdd={(id) => addToCart({ kind: 'substance', id })}
                onHover={(id) => setInfo(id ? { kind: 'substance', id } : null)}
              />
            )}
            {tab === 'particles' && (
              <ParticlesTab
                onAdd={(kind) => addToCart({ kind: 'particle', id: kind })}
                onHover={(kind) => setInfo(kind ? { kind: 'particle', id: kind } : null)}
              />
            )}
          </div>

          {/* v0.44: правая колонка — информация об объекте под указателем + поднос */}
          <div className="flex w-64 shrink-0 flex-col border-l border-slate-200 dark:border-slate-700">
            <div
              className="min-h-0 flex-1 overflow-y-auto p-3"
              aria-label={t('shop.info.empty')}
            >
              {info === null ? (
                <p className="text-xs text-slate-400 dark:text-slate-500">{t('shop.info.empty')}</p>
              ) : info.kind === 'element' ? (
                <div data-shop-info="element">
                  <AtomCardContent symbol={info.id} layoutId={layout.id} />
                </div>
              ) : info.kind === 'particle' ? (
                <div data-shop-info="particle" className="text-sm">
                  <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {PARTICLES.find((p) => p.kind === info.id)?.sign}{' '}
                    {t(`particle.${(info.id as ParticleKind)}.name`)}
                  </p>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    {t(`particle.${(info.id as ParticleKind)}.desc`)}
                  </p>
                </div>
              ) : (
                <SubstanceInfo id={info.id} />
              )}
            </div>

            {/* Поднос (бывшая корзина, v0.44) */}
            <div className="border-t border-slate-200 p-3 dark:border-slate-700">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                  {t('shop.cart')}
                </span>
                {chips.length > 0 && (
                  <button
                    type="button"
                    className="rounded-md bg-slate-200 px-2 py-0.5 text-xs text-slate-700 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                    onClick={() => setCart([])}
                  >
                    {t('shop.cart.clear')}
                  </button>
                )}
              </div>
              <div className="mb-2 flex min-h-8 flex-wrap items-center gap-1.5">
                {chips.length === 0 && (
                  <span className="text-xs text-slate-400 dark:text-slate-500">{t('shop.cart.empty')}</span>
                )}
                {chips.map(({ key, count }) => {
                  const [kind, id] = key.split(':');
                  return (
                    <button
                      key={key}
                      type="button"
                      title={key}
                      onClick={() => decrement(key)}
                      className="rounded-full bg-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-100 dark:hover:bg-slate-600"
                    >
                      {kind === 'substance' ? (
                        <Formula formula={getSubstance(id).displayFormula} />
                      ) : kind === 'particle' ? (
                        PARTICLES.find((p) => p.kind === id)?.sign
                      ) : (
                        id
                      )}
                      {count > 1 ? ` ×${count}` : ''}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                disabled={cart.length === 0}
                className="w-full rounded-md bg-emerald-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
                onClick={() => {
                  onDone(cart);
                  setCart([]);
                  onClose();
                }}
              >
                {t('shop.done')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
