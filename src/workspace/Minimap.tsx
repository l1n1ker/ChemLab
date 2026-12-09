// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { useEffect, useState } from 'react';
import type { LabState } from '../domain/labStore';
import { t } from '../i18n/ru';

/**
 * FR-41 (v0.54): миникарта стола — навигация по безразмерному холсту.
 * Линейный масштаб: весь холст виден целиком; рамка видимой области
 * обновляется по событию scroll (без таймеров); клик/перетаскивание
 * по карте центрирует видимую область на указанной точке холста.
 * Призраки и подписи молекул не показываются (шум).
 */

interface MinimapProps {
  state: LabState;
  canvasWidth: number;
  canvasHeight: number;
  /** Скролл-контейнер стола. */
  scrollEl: () => HTMLDivElement | null;
}

const MAP_WIDTH = 180;
const MAP_HEIGHT = 135;

export function Minimap({ state, canvasWidth, canvasHeight, scrollEl }: MinimapProps) {
  const [viewport, setViewport] = useState({ left: 0, top: 0, width: 0, height: 0 });

  useEffect(() => {
    const el = scrollEl();
    if (!el) return;
    const update = () =>
      setViewport({
        left: el.scrollLeft,
        top: el.scrollTop,
        width: el.clientWidth,
        height: el.clientHeight,
      });
    update();
    el.addEventListener('scroll', update);
    window.addEventListener('resize', update);
    return () => {
      el.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [scrollEl]);

  const sx = MAP_WIDTH / canvasWidth;
  const sy = MAP_HEIGHT / canvasHeight;

  function jumpTo(clientX: number, clientY: number, mapEl: HTMLElement) {
    const rect = mapEl.getBoundingClientRect();
    const x = (clientX - rect.left) / sx;
    const y = (clientY - rect.top) / sy;
    const ws = scrollEl();
    if (!ws) return;
    ws.scrollLeft = x - ws.clientWidth / 2;
    ws.scrollTop = y - ws.clientHeight / 2;
  }

  function onPointerDown(e: React.PointerEvent) {
    e.stopPropagation();
    const mapEl = e.currentTarget as HTMLElement;
    jumpTo(e.clientX, e.clientY, mapEl);
    const onMove = (ev: PointerEvent) => jumpTo(ev.clientX, ev.clientY, mapEl);
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  return (
    // biome-ignore lint/a11y/useFocusableInteractive lint/a11y/useSemanticElements: миникарта — pointer-навигатор (FR-41); клавиатурная навигация стола — v2+ (SPEC v0.81)
    <div
      data-minimap
      role="button"
      aria-label={t('minimap.title')}
      title={t('minimap.title')}
      className="absolute bottom-3 left-3 z-10 cursor-pointer rounded-lg bg-white/80 shadow-md ring-1 ring-slate-300 select-none dark:bg-slate-800/80 dark:ring-slate-600"
      style={{ width: MAP_WIDTH, height: MAP_HEIGHT, touchAction: 'none' }}
      onPointerDown={onPointerDown}
    >
      {/* biome-ignore lint/a11y/noSvgWithoutTitle: миникарта — декоративная миниатюра, подпись на контейнере */}
      <svg width={MAP_WIDTH} height={MAP_HEIGHT} className="block">
        {state.zones.map((zone) => (
          <rect
            key={zone.id}
            x={zone.x * sx}
            y={zone.y * sy}
            width={zone.width * sx}
            height={zone.height * sy}
            className="fill-none stroke-emerald-600/60 dark:stroke-emerald-500/60"
            strokeWidth={1}
          />
        ))}
        {state.notes.map((note) => (
          <rect
            key={note.id}
            x={note.x * sx}
            y={note.y * sy}
            width={note.width * sx}
            height={note.height * sy}
            className="fill-amber-400/70 dark:fill-amber-600/70"
          />
        ))}
        {Object.values(state.atoms).map((atom) => (
          <circle
            key={atom.id}
            cx={atom.position.x * sx}
            cy={atom.position.y * sy}
            r={1.5}
            className="fill-slate-700 dark:fill-slate-300"
          />
        ))}
        <rect
          data-testid="minimap-viewport"
          x={viewport.left * sx}
          y={viewport.top * sy}
          width={viewport.width * sx}
          height={viewport.height * sy}
          className="fill-sky-400/20 stroke-sky-600 dark:stroke-sky-400"
          strokeWidth={1.5}
        />
      </svg>
    </div>
  );
}
