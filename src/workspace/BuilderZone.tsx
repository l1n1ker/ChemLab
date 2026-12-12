// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { useState } from 'react';
import { ChipButton } from '../components/ui';
import {
  type BuilderState,
  builderReadout,
  formatCharge,
  type ParticleKind,
} from '../domain/atomBuilder';
import { getElement } from '../domain/data/elements';
import { getPeriodicEntry } from '../domain/data/periodicTable';
import type { LabState, LabStore } from '../domain/labStore';
import { t } from '../i18n/ru';
import { IconGripVertical } from '../icons';

/** Частицы зоны сборки (FR-44, v0.62): добавление — только счётчиками зоны. */
const PARTICLES: { kind: ParticleKind; sign: string }[] = [
  { kind: 'protons', sign: 'p⁺' },
  { kind: 'neutrons', sign: 'n⁰' },
  { kind: 'electrons', sign: 'e⁻' },
];

/**
 * FR-44 (v0.98): счётчик — поле ввода (много кликов +/- не требуется).
 * Коммит по Enter/blur, откат по Escape; пустое и нечисловое — откат.
 */
function CountInput({
  kind,
  value,
  onCommit,
}: {
  kind: ParticleKind;
  value: number;
  onCommit: (count: number) => void;
}) {
  const [text, setText] = useState<string | null>(null);
  const commit = () => {
    if (text !== null) {
      const parsed = Number.parseInt(text, 10);
      if (!Number.isNaN(parsed)) onCommit(parsed);
    }
    setText(null);
  };
  return (
    <input
      data-particle-count={kind}
      type="number"
      min={0}
      step={1}
      inputMode="numeric"
      aria-label={t(`particle.${kind}.name`)}
      title={t('builder.countHint')}
      value={text ?? String(value)}
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') commit();
        if (e.key === 'Escape') setText(null);
      }}
      className="w-10 rounded border border-slate-300 bg-white text-center text-sm font-semibold text-slate-800 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
    />
  );
}

/**
 * FR-44 (v0.61): зона сборки атома — счётчики p/n/e, живая модель Бора
 * (ядро + слои с электронами), читаемый итог (элемент, изотоп, заряд,
 * конфигурация), «Собрать» и «Разобрать». Перенос — за заголовок.
 */

interface BuilderZoneProps {
  store: LabStore;
  state: LabState;
  builder: BuilderState;
}

const SHELL_COLORS = ['#38bdf8', '#34d399', '#fbbf24', '#f472b6', '#a78bfa', '#f87171', '#94a3b8'];

/** Буквы слоёв модели Бора (K, L, M…). */
const SHELL_LETTERS = ['K', 'L', 'M', 'N', 'O', 'P', 'Q'];

/** Шары ядра рисуем до предела, дальше — подпись «+N» (тяжёлые ядра). */
const NUCLEUS_BALLS_LIMIT = 28;

/**
 * Детерминированная упаковка шариков ядра спиралью Филлотаксиса —
 * p⁺ (оранжевые) и n⁰ (серые) перемешаны по чередованию, как в открытых
 * интерактивных моделях атома.
 */
function nucleusBalls(protons: number, neutrons: number) {
  // Чередование p⁺/n⁰: два круга сливаются в один список круговым обходом.
  const kinds: boolean[] = [];
  let p = 0;
  let n = 0;
  while (p < protons || n < neutrons) {
    if (p < protons) {
      kinds.push(true);
      p += 1;
    }
    if (n < neutrons) {
      kinds.push(false);
      n += 1;
    }
  }
  const shown = Math.min(kinds.length, NUCLEUS_BALLS_LIMIT);
  const balls: { x: number; y: number; proton: boolean }[] = [];
  for (let i = 0; i < shown; i++) {
    const angle = i * 2.399963; // золотой угол
    const radius = 2.6 * Math.sqrt(i);
    balls.push({
      x: radius * Math.cos(angle),
      y: radius * Math.sin(angle),
      proton: kinds[i],
    });
  }
  return { balls, hidden: kinds.length - shown };
}

/** Модель Бора (v0.97): живое ядро из p⁺/n⁰ и электроны на вращающихся кольцах. */
function BohrModel({
  protons,
  neutrons,
  shells,
}: {
  protons: number;
  neutrons: number;
  shells: number[];
}) {
  const size = 150;
  const center = size / 2;
  const ringGap = 17;
  const nucleus = nucleusBalls(protons, neutrons);
  return (
    <div className="shrink-0">
      <svg width={size} height={size} aria-hidden="true" className="shrink-0">
        <circle cx={center} cy={center} r={15} className="fill-rose-100 dark:fill-rose-950" />
        {nucleus.balls.map((ball, i) => (
          <circle
            // biome-ignore lint/suspicious/noArrayIndexKey: упаковка детерминирована, порядок стабилен
            key={i}
            cx={center + ball.x}
            cy={center + ball.y}
            r={2.6}
            fill={ball.proton ? '#f97316' : '#94a3b8'}
          />
        ))}
        {nucleus.hidden > 0 && (
          <text
            x={center}
            y={center + 3}
            textAnchor="middle"
            className="fill-slate-600 text-[8px] font-bold dark:fill-slate-300"
          >
            +{nucleus.hidden}
          </text>
        )}
        {shells.map((count, shellIndex) => {
          const r = 16 + ringGap * (shellIndex + 1);
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: слои модели Бора статичны, порядок не меняется
            <g key={shellIndex}>
              <circle
                cx={center}
                cy={center}
                r={r}
                className="fill-none stroke-slate-300 dark:stroke-slate-600"
                strokeWidth={1}
              />
              <g
                className="bohr-orbit"
                style={{
                  transformOrigin: `${center}px ${center}px`,
                  animationDuration: `${8 + shellIndex * 5}s`,
                  animationDirection: shellIndex % 2 === 0 ? 'normal' : 'reverse',
                }}
              >
                {Array.from({ length: count }, (_, i) => {
                  const angle = (2 * Math.PI * i) / count - Math.PI / 2;
                  return (
                    <circle
                      key={angle.toFixed(6)}
                      cx={center + r * Math.cos(angle)}
                      cy={center + r * Math.sin(angle)}
                      r={2.6}
                      fill={SHELL_COLORS[shellIndex % SHELL_COLORS.length]}
                    />
                  );
                })}
              </g>
            </g>
          );
        })}
      </svg>
      {/* Легенда слоёв: «K: 2» в цвете кольца (n — номер слоя по позиции). */}
      <div data-testid="bohr-shells" className="flex flex-wrap gap-x-2 text-[9px] leading-tight">
        {shells.map((count, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: слои статичны
          <span key={i} className="flex items-center gap-0.5 text-slate-600 dark:text-slate-400">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full"
              style={{ background: SHELL_COLORS[i % SHELL_COLORS.length] }}
            />
            {SHELL_LETTERS[i]}: {count}
          </span>
        ))}
      </div>
    </div>
  );
}

export function BuilderZone({ store, state, builder }: BuilderZoneProps) {
  const readout = builderReadout(builder);
  const entry = readout.symbol ? getPeriodicEntry(readout.symbol) : null;

  // Атом, чей центр внутри зоны, можно разобрать на частицы (FR-44).
  const atomInside = Object.values(state.atoms).find(
    (atom) =>
      atom.position.x >= builder.x &&
      atom.position.x <= builder.x + builder.width &&
      atom.position.y >= builder.y &&
      atom.position.y <= builder.y + builder.height,
  );

  function onHeaderPointerDown(e: React.PointerEvent) {
    e.stopPropagation();
    const drag = { lastX: e.clientX, lastY: e.clientY };
    const onMove = (ev: PointerEvent) => {
      store.moveBuilderBy(builder.id, { x: ev.clientX - drag.lastX, y: ev.clientY - drag.lastY });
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

  return (
    <div
      data-testid="builder-zone"
      className="pointer-events-none absolute rounded-xl border-2 border-solid border-sky-500/60 dark:border-sky-600/60"
      style={{ left: builder.x, top: builder.y, width: builder.width, height: builder.height }}
    >
      <div
        data-testid="builder-zone-header"
        className="pointer-events-auto flex cursor-move items-center gap-2 rounded-t-[9px] border-b border-sky-500/40 bg-sky-100/80 px-2 py-1 select-none dark:border-sky-600/40 dark:bg-sky-900/40"
        style={{ touchAction: 'none' }}
        onPointerDown={onHeaderPointerDown}
      >
        <IconGripVertical size={14} className="shrink-0 text-sky-700/70 dark:text-sky-400/70" />
        <span className="flex-1 text-xs font-semibold text-sky-800 dark:text-sky-300">
          {t('builder.title')}
        </span>
        <ChipButton
          tone="red"
          aria-label={t('builder.delete')}
          title={t('builder.delete')}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => store.removeBuilder(builder.id)}
        >
          ✕
        </ChipButton>
      </div>

      <div className="pointer-events-auto flex items-start gap-2 px-2 pt-2">
        {/* Счётчики частиц */}
        <div className="w-36 shrink-0 space-y-1">
          {PARTICLES.map(({ kind, sign }) => (
            <div key={kind} className="flex items-center gap-1.5">
              <span className="w-6 text-center text-xs font-bold text-slate-600 dark:text-slate-300">
                {sign}
              </span>
              <button
                type="button"
                aria-label={`− ${t(`particle.${kind}.name`)}`}
                className="h-5 w-5 rounded bg-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-300 disabled:opacity-40 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600"
                disabled={builder[kind] === 0}
                onClick={() => store.builderAdd(builder.id, kind as ParticleKind, -1)}
              >
                −
              </button>
              <CountInput
                kind={kind}
                value={builder[kind]}
                onCommit={(count) => store.builderSet(builder.id, kind as ParticleKind, count)}
              />
              <button
                type="button"
                aria-label={`+ ${t(`particle.${kind}.name`)}`}
                className="h-5 w-5 rounded bg-sky-600 text-xs font-bold text-white hover:bg-sky-500"
                onClick={() => store.builderAdd(builder.id, kind as ParticleKind, 1)}
              >
                +
              </button>
            </div>
          ))}
        </div>

        <BohrModel protons={builder.protons} neutrons={builder.neutrons} shells={readout.shells} />
      </div>

      {/* Итог и команды */}
      <div className="pointer-events-auto px-2 pb-2">
        {readout.symbol && entry ? (
          <p data-testid="builder-readout" className="text-xs text-slate-700 dark:text-slate-300">
            <span className="font-semibold text-slate-900 dark:text-slate-100">{entry.name}</span>
            {` · ${t('builder.isotope')} ${readout.massNumber > 0 ? `${readout.massNumber}` : ''}${readout.symbol}`}
            {readout.charge !== 0 && ` · ${t('builder.charge')} ${formatCharge(readout.charge)}`}
            {` · ${t('builder.config')} ${readout.shells.join(', ')}`}
            {readout.simplified && (
              <span className="text-amber-700 dark:text-amber-300">
                {' '}
                ({t('builder.simplified')})
              </span>
            )}
          </p>
        ) : (
          <p className="text-xs text-slate-500 dark:text-slate-500">{t('builder.empty')}</p>
        )}
        {/* v0.97: чипы фактов из справочника (масса, ЭО, валентные e⁻,
            категория, группа/период) — как в открытых моделях атома. */}
        {readout.symbol && entry && (
          <div
            data-testid="builder-facts"
            className="mt-1 flex flex-wrap gap-1 text-[10px] text-slate-600 dark:text-slate-300"
          >
            {(() => {
              const element = getElement(readout.symbol);
              const facts = [
                `${t('builder.facts.mass')} ${String(element.atomicMass).replace('.', ',')} u`,
                ...(element.electronegativity !== undefined
                  ? [
                      `${t('builder.facts.en')} ${String(element.electronegativity).replace('.', ',')}`,
                    ]
                  : []),
                `${t('builder.facts.valence')} ${readout.shells.at(-1) ?? 0}`,
                ...(entry.category ? [t(`atomcard.category.${entry.category}`)] : []),
                ...(entry.iupacGroup !== null ? [t('builder.group', { n: entry.iupacGroup })] : []),
                t('builder.period', { n: entry.period }),
              ];
              return facts.map((fact) => (
                <span
                  key={fact}
                  className="rounded-full bg-slate-100 px-2 py-0.5 dark:bg-slate-800"
                >
                  {fact}
                </span>
              ));
            })()}
          </div>
        )}
        <div className="mt-1.5 flex gap-2">
          <button
            type="button"
            disabled={!readout.symbol}
            className="rounded-md bg-sky-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-40"
            onClick={() => store.buildAtom(builder.id)}
          >
            {t('builder.build')}
          </button>
          {atomInside && (
            <button
              type="button"
              title={t('builder.mainIsotope')}
              className="rounded-md bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-200 dark:bg-amber-900/40 dark:text-amber-200 dark:hover:bg-amber-900/60"
              onClick={() => store.dismantleAtom(atomInside.id, builder.id)}
            >
              {t('builder.dismantle')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
