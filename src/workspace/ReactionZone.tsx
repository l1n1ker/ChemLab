// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import {
  moleculeIdsInRect,
  zoneInputRect,
  zoneResultRect,
  type LabState,
  type LabStore,
  type ReactionZone as ReactionZoneModel,
} from '../domain/labStore';
import type { MoleculeView } from '../domain/types';
import type { ReactionReportEntry, RunResult } from '../domain/reactionEngine';
import type { ReactionInfo } from '../domain/data/reactions';
import { getSubstance } from '../domain/data/substances';
import { fmt, Formula } from '../graph/format';
import { t } from '../i18n/ru';
import { IconGripVertical } from '../icons';

/**
 * FR-13…17: зоны-явления на столе (v0.22).
 * Зон несколько; у каждой — пользовательское название, область входа
 * (реагенты) и область результата (продукты). Перенос зоны переносит
 * всё содержимое; отдельные молекулы внутри свободны (v0.16).
 * Зона кликабельна только за заголовок и ручку растяжения (v0.17).
 */

interface ReactionZoneProps {
  store: LabStore;
  state: LabState;
  molecules: MoleculeView[];
}

function EntryLine({ entry, highlight }: { entry: ReactionReportEntry; highlight?: boolean }) {
  return (
    <li className={`flex justify-between gap-2 ${highlight ? 'font-semibold text-amber-700 dark:text-amber-300' : ''}`}>
      <span>
        <Formula formula={entry.formula} /> {entry.name}
        {highlight ? ` ← ${t('reaction.limiting')}` : ''}
      </span>
      <span className="text-slate-600 dark:text-slate-300">
        {t('reaction.units', { moles: entry.moles, grams: fmt(entry.grams, entry.grams < 10 ? 2 : 1) })}
      </span>
    </li>
  );
}

/** FR-45 (v0.69): справочная карточка реакции; рендерится только при наличии блока info (P1). */
function InfoCard({ info }: { info: ReactionInfo }) {
  const dh = info.enthalpyKjPerMol;
  return (
    <div className="mt-2 rounded-lg bg-slate-50 p-2 text-xs ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700">
      <div className="flex flex-wrap gap-1">
        {dh !== undefined && (
          <span className={`rounded px-1.5 py-0.5 font-medium ${dh < 0 ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-200' : 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200'}`}>
            {t(dh < 0 ? 'reaction.info.exo' : 'reaction.info.endo', { dh: String(dh).replace('-', '−') })}
          </span>
        )}
        {info.reversible && (
          <span className="rounded bg-violet-100 px-1.5 py-0.5 font-medium text-violet-800 dark:bg-violet-900/40 dark:text-violet-200">
            {t('reaction.info.reversible')}
          </span>
        )}
      </div>
      {info.conditions && <p className="mt-1 text-slate-600 dark:text-slate-300">{t('reaction.info.conditions', { text: info.conditions })}</p>}
      {info.catalyst && <p className="text-slate-600 dark:text-slate-300">{t('reaction.info.catalyst', { text: info.catalyst })}</p>}
      {info.mechanism && <p className="text-slate-600 dark:text-slate-300">{t('reaction.info.mechanism', { text: info.mechanism })}</p>}
      {info.sideProducts && <p className="text-slate-600 dark:text-slate-300">{t('reaction.info.sideProducts', { text: info.sideProducts })}</p>}
    </div>
  );
}

function Outcome({ outcome, onClose }: { outcome: RunResult; onClose: () => void }) {
  if (!outcome.ok) {
    return (
      <div role="alert" className="fixed bottom-4 right-4 z-50 w-96 rounded-xl bg-white p-4 text-sm shadow-xl ring-1 ring-red-300 dark:bg-slate-800 dark:ring-red-800">
        <p className="font-semibold text-red-600 dark:text-red-300">
          {outcome.missing.length > 0 ? t('reaction.notEnough') : t('reaction.noReaction')}
        </p>
        {outcome.missing.length > 0 && (
          <ul className="mt-1 text-slate-600 dark:text-slate-300">
            {outcome.missing.map((m) => (
              <li key={m.substanceId}>
                <Formula formula={getSubstance(m.substanceId).displayFormula} /> {getSubstance(m.substanceId).name}:{' '}
                {t('reaction.need', { need: m.need, have: m.have })}
              </li>
            ))}
          </ul>
        )}
        {outcome.suggestions.length > 0 && (
          <div className="mt-2">
            <p className="text-slate-500 dark:text-slate-400">{t('reaction.suggestions')}</p>
            <ul className="mt-1 space-y-1 text-slate-600 dark:text-slate-300">
              {outcome.suggestions.map(({ reaction, missingSubstanceIds }) => (
                <li key={reaction.id}>
                  {reaction.equation}
                  <span className="text-slate-500">
                    {' '}
                    — {t('reaction.missing', {
                      list: missingSubstanceIds.map((id) => getSubstance(id).name).join(', '),
                    })}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <button
          type="button"
          className="mt-3 rounded-md bg-slate-200 px-3 py-1 text-xs hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600"
          onClick={onClose}
        >
          {t('reaction.close')}
        </button>
      </div>
    );
  }

  const { report } = outcome;
  return (
    <div role="dialog" aria-label={t('reaction.report')} className="fixed bottom-4 right-4 z-50 w-96 rounded-xl bg-white p-4 text-sm shadow-xl ring-1 ring-emerald-300 dark:bg-slate-800 dark:ring-emerald-700">
      <p className="font-semibold text-slate-900 dark:text-slate-100">{report.reaction.equation}</p>
      <p className="text-xs text-slate-500 dark:text-slate-400">{t(`reaction.type.${report.reaction.type}`)}</p>
      {report.reaction.info && <InfoCard info={report.reaction.info} />}

      <p className="mt-2 text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">{t('reaction.consumed')}</p>
      <ul className="space-y-0.5">
        {report.consumed.map((e) => (
          <EntryLine key={e.substanceId} entry={e} highlight={e.substanceId === report.limitingSubstanceId} />
        ))}
      </ul>
      <p className="mt-2 text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">{t('reaction.produced')}</p>
      <ul className="space-y-0.5">
        {report.produced.map((e) => (
          <EntryLine key={e.substanceId} entry={e} />
        ))}
      </ul>
      {report.excess.length > 0 && (
        <>
          <p className="mt-2 text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">{t('reaction.excess')}</p>
          <ul className="space-y-0.5">
            {report.excess.map((e) => (
              <EntryLine key={e.substanceId} entry={e} />
            ))}
          </ul>
        </>
      )}
      <button
        type="button"
        className="mt-3 rounded-md bg-slate-200 px-3 py-1 text-xs hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600"
        onClick={onClose}
      >
        {t('reaction.close')}
      </button>
    </div>
  );
}

function ZoneCard({ zone, store, state, molecules }: ReactionZoneProps & { zone: ReactionZoneModel }) {
  const input = zoneInputRect(zone);
  const result = zoneResultRect(zone);
  const reactantIds = new Set(moleculeIdsInRect(state, input));
  const reactants = molecules.filter((m) => reactantIds.has(m.id));

  // Перетаскивание зоны за заголовок (вместе с содержимым, v0.22).
  function onHeaderPointerDown(e: React.PointerEvent) {
    e.stopPropagation();
    const drag = { lastX: e.clientX, lastY: e.clientY };
    const onMove = (ev: PointerEvent) => {
      store.moveZoneBy(zone.id, { x: ev.clientX - drag.lastX, y: ev.clientY - drag.lastY });
      drag.lastX = ev.clientX;
      drag.lastY = ev.clientY;
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  // Растягивание за правый нижний угол.
  function onResizePointerDown(e: React.PointerEvent) {
    e.stopPropagation();
    const start = { x: e.clientX, y: e.clientY, width: zone.width, height: zone.height };
    const onMove = (ev: PointerEvent) => {
      store.resizeZone(zone.id, start.width + ev.clientX - start.x, start.height + ev.clientY - start.y);
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  return (
    <div
      data-testid="reaction-zone"
      className="zone-card pointer-events-none absolute rounded-xl border-2 border-dashed"
      style={{ left: zone.x, top: zone.y, width: zone.width, height: zone.height }}
    >
      <div
        data-testid="reaction-zone-header"
        className="zone-header pointer-events-auto flex cursor-move items-center gap-2 rounded-t-[9px] px-2 py-1"
        style={{ touchAction: 'none' }}
        onPointerDown={onHeaderPointerDown}
      >
        <IconGripVertical size={14} className="zone-label shrink-0" />
        <input
          type="text"
          value={zone.title}
          placeholder={t('reaction.zone')}
          aria-label={t('zone.title')}
          className="min-w-0 flex-1 rounded bg-transparent px-1 text-xs font-semibold text-emerald-700 placeholder:text-emerald-600/70 focus:bg-white focus:text-slate-900 focus:outline-none dark:text-emerald-500 dark:focus:bg-slate-800 dark:focus:text-slate-100"
          onChange={(e) => store.renameZone(zone.id, e.target.value)}
          onPointerDown={(e) => e.stopPropagation()}
        />
        <button
          type="button"
          disabled={reactants.length === 0}
          className="shrink-0 rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() =>
            store.runReaction(
              reactants.map((m) => m.id),
              { origin: { x: result.x + 20, y: result.y + 20 }, width: result.width - 40 },
              zone.id,
            )
          }
        >
          {t('reaction.run')}
        </button>
        {/* FR-13 (v0.24): универсальный возврат — откат либо разложение продуктов во вход */}
        <button
          type="button"
          aria-label={t('zone.revert')}
          title={t('zone.revert')}
          disabled={!store.canRevertZoneAction(zone.id)}
          className="shrink-0 rounded-md px-1.5 py-0.5 text-xs text-slate-500 hover:bg-amber-100 hover:text-amber-700 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-400 dark:hover:bg-amber-900/40 dark:hover:text-amber-300"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => store.revertZone(zone.id)}
        >
          ↩
        </button>
        {/* FR-13 (v0.23): копия зоны целиком */}
        <button
          type="button"
          aria-label={t('zone.clone')}
          title={t('zone.clone')}
          className="shrink-0 rounded-md px-1.5 py-0.5 text-xs text-slate-500 hover:bg-sky-100 hover:text-sky-700 dark:text-slate-400 dark:hover:bg-sky-900/40 dark:hover:text-sky-300"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => store.cloneZone(zone.id)}
        >
          ⧉
        </button>
        <button
          type="button"
          aria-label={t('zone.delete')}
          title={t('zone.delete')}
          className="shrink-0 rounded-md px-1.5 py-0.5 text-xs text-slate-500 hover:bg-red-100 hover:text-red-700 dark:text-slate-400 dark:hover:bg-red-900/40 dark:hover:text-red-300"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => store.removeZone(zone.id)}
        >
          ✕
        </button>
      </div>

      {/* Подписи областей: вход слева, результат справа */}
      <span className="zone-label absolute left-2 text-[10px] font-semibold uppercase tracking-wide" style={{ top: 36 }}>
        {t('zone.input')}
      </span>
      <span className="zone-label absolute text-[10px] font-semibold uppercase tracking-wide" style={{ left: zone.width / 2 + 8, top: 36 }}>
        {t('zone.output')}
      </span>
      <div
        className="zone-divider absolute top-8 bottom-1 border-l border-dashed"
        style={{ left: zone.width / 2 }}
      />

      <span
        data-testid="reaction-zone-resize"
        className="zone-resize pointer-events-auto absolute bottom-0 right-0 h-4 w-4 cursor-nwse-resize rounded-tl-md"
        style={{ touchAction: 'none' }}
        onPointerDown={onResizePointerDown}
      />
    </div>
  );
}

export function ReactionZone({ store, state, molecules }: ReactionZoneProps) {
  return (
    <>
      {state.zones.map((zone) => (
        <ZoneCard key={zone.id} zone={zone} store={store} state={state} molecules={molecules} />
      ))}
      {state.reactionOutcome && (
        <Outcome outcome={state.reactionOutcome} onClose={() => store.clearReactionOutcome()} />
      )}
    </>
  );
}
