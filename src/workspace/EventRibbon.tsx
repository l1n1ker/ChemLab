// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { useEffect, useMemo } from 'react';
import { SecondaryButton } from '../components/ui';
import { PERIODIC_TABLE } from '../domain/data/periodicTable';
import type { LabState, LabStore } from '../domain/labStore';
import { aliveCount, deriveProcessGraph, nodeGone, type ProcessNode } from '../domain/processGraph';
import { useDraggable } from '../graph/useDraggable';
import { t } from '../i18n/ru';
import { elementColor } from './elementColors';

/**
 * FR-49 (v0.92): «Лента событий» — большая перетаскиваемая модалка (FR-43)
 * с графом сборки веществ кружками и линиями (стиль pyvis/networkx):
 * узел — круг с формулой, одинаковые сущности слиты с бейджем «×N»,
 * рёбра — превращения со стрелками. Правило горизонта-хронологии отменено:
 * раскладка слоями по глубине ветки (processGraph), слева направо.
 * Граф обновляется только по событиям (без таймеров, NFR-2). Миникарту
 * (FR-41) модалка не перекрывает — окно перемещается за заголовок.
 */

const ATOM_R = 22;
const MOLECULE_R = 28;
const X_STEP = 150;
const Y_STEP = 104;
const PAD = 56;
const LABEL_H = 16;

interface EventRibbonProps {
  store: LabStore;
  state: LabState;
  /** Прокрутка стола к точке холста (FR-49: узел центрирует объект). */
  onLocate: (point: { x: number; y: number }) => void;
  onClose: () => void;
}

function radius(node: ProcessNode): number {
  return node.kind === 'atom' ? ATOM_R : MOLECULE_R;
}

function nodeX(node: ProcessNode): number {
  return PAD + node.layer * X_STEP;
}

function nodeY(node: ProcessNode): number {
  return PAD + node.row * Y_STEP;
}

export function EventRibbon({ store, state, onLocate, onClose }: EventRibbonProps) {
  const { dragStyle, onHeaderPointerDown } = useDraggable();
  // NFR-2 (v0.95): граф пересчитывается только при смене журнала, не на каждый рендер.
  const graph = useMemo(() => deriveProcessGraph(state.events), [state.events]);
  const posByKey = new Map(graph.nodes.map((n) => [n.key, { x: nodeX(n), y: nodeY(n) }]));
  const maxLayer = Math.max(0, ...graph.nodes.map((n) => n.layer));
  const maxRow = Math.max(0, ...graph.nodes.map((n) => n.row));
  const width = PAD * 2 + maxLayer * X_STEP + MOLECULE_R * 2;
  const height = PAD * 2 + maxRow * Y_STEP + MOLECULE_R * 2 + LABEL_H;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Клик по узлу: первый живой атом группы центрируется и подсвечивается.
  function locateAtoms(atomIds: string[]) {
    const existing = atomIds.find((id) => id in state.atoms);
    if (!existing) return;
    onLocate(state.atoms[existing].position);
    store.selectMoleculeOf(existing);
  }

  function nodeView(node: ProcessNode) {
    const r = radius(node);
    const gone = nodeGone(node);
    const alive = aliveCount(node);
    const entry =
      node.kind === 'atom' ? PERIODIC_TABLE.find((e) => e.symbol === node.label) : undefined;
    const clickable = node.atomIds.some((id) => id in state.atoms);
    const hint = node.reactionId
      ? t(`ribbon.event.${node.hint}`, { id: node.reactionId })
      : t(`ribbon.event.${node.hint}`);
    return (
      <button
        key={node.key}
        type="button"
        data-testid="ribbon-node"
        disabled={!clickable}
        onClick={() => locateAtoms(node.atomIds)}
        title={`${node.label} · ${hint}`}
        className={`absolute flex flex-col items-center ${
          gone ? 'opacity-60' : ''
        } ${clickable ? 'cursor-pointer' : 'cursor-default'}`}
        style={{ left: nodeX(node) - r, top: nodeY(node) - r, width: r * 2 }}
      >
        <span
          className={`flex items-center justify-center rounded-full border-2 font-semibold ${
            gone
              ? 'border-dashed border-slate-300 text-slate-400 dark:border-slate-600 dark:text-slate-500'
              : 'border-slate-400 text-slate-800 hover:border-slate-600 dark:border-slate-500 dark:text-slate-100 dark:hover:border-slate-300'
          } ${node.kind === 'atom' ? 'text-xs' : 'text-[11px]'}`}
          style={{
            width: r * 2,
            height: r * 2,
            background: node.kind === 'atom' && entry && !gone ? elementColor(entry) : undefined,
          }}
        >
          {node.label}
        </span>
        {/* Бейдж количества: одинаковые сущности слиты (дедупликация, v0.92). */}
        {node.groups.length > 1 && (
          <span
            data-testid="ribbon-badge"
            className={`absolute -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border bg-white px-1 text-[10px] font-bold dark:bg-slate-800 ${
              alive === 0
                ? 'border-dashed border-slate-300 text-slate-400 dark:border-slate-600'
                : 'border-slate-400 text-slate-700 dark:border-slate-500 dark:text-slate-200'
            }`}
            style={{ right: -6 }}
            title={t('ribbon.badge', { alive, total: node.groups.length })}
          >
            ×{alive > 0 ? alive : node.groups.length}
          </span>
        )}
        <span className="mt-0.5 max-w-24 truncate text-[10px] text-slate-500 dark:text-slate-400">
          {hint}
        </span>
      </button>
    );
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center">
      <div
        data-testid="event-ribbon"
        role="dialog"
        aria-label={t('ribbon.title')}
        className="pointer-events-auto flex h-[70vh] w-[min(1100px,94vw)] flex-col rounded-xl bg-white shadow-2xl ring-1 ring-slate-300 dark:bg-slate-900 dark:ring-slate-600"
        style={dragStyle}
      >
        <div
          data-modal-header
          className="flex cursor-move items-center justify-between border-b border-slate-200 px-4 py-2 select-none dark:border-slate-700"
          onPointerDown={onHeaderPointerDown}
        >
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
            {t('ribbon.title')}
          </h2>
          <SecondaryButton aria-label={t('result.close')} onClick={onClose}>
            ✕
          </SecondaryButton>
        </div>
        <div className="relative min-h-0 flex-1 overflow-auto">
          {state.events.length === 0 ? (
            <p className="px-4 py-3 text-sm text-slate-500 dark:text-slate-400">
              {t('ribbon.empty')}
            </p>
          ) : (
            <div className="relative" style={{ width, height }}>
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-0"
                width={width}
                height={height}
              >
                <defs>
                  <marker
                    id="ribbon-arrow"
                    viewBox="0 0 10 10"
                    refX="9"
                    refY="5"
                    markerWidth="7"
                    markerHeight="7"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 9 5 L 0 9 z" className="fill-slate-400 dark:fill-slate-500" />
                  </marker>
                </defs>
                {graph.edges.map((edge) => {
                  const fromNode = graph.nodes.find((n) => n.key === edge.from);
                  const toNode = graph.nodes.find((n) => n.key === edge.to);
                  const from = posByKey.get(edge.from);
                  const to = posByKey.get(edge.to);
                  if (!from || !to || !fromNode || !toNode) return null;
                  // Линия укорочена на радиусы кругов — стрелка у края узла.
                  const dx = to.x - from.x;
                  const dy = to.y - from.y;
                  const len = Math.hypot(dx, dy) || 1;
                  const r1 = radius(fromNode);
                  const r2 = radius(toNode) + 4;
                  return (
                    <line
                      key={`${edge.from}-${edge.to}`}
                      x1={from.x + (dx / len) * r1}
                      y1={from.y + (dy / len) * r1}
                      x2={to.x - (dx / len) * r2}
                      y2={to.y - (dy / len) * r2}
                      className="stroke-slate-400 dark:stroke-slate-500"
                      strokeWidth={1.5}
                      markerEnd="url(#ribbon-arrow)"
                    />
                  );
                })}
              </svg>
              {graph.nodes.map(nodeView)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
