// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

// biome-ignore-start lint/a11y/noStaticElementInteractions lint/a11y/useSemanticElements lint/a11y/useKeyWithClickEvents lint/a11y/useAriaPropsSupportedByRole lint/a11y/noSvgWithoutTitle lint/a11y/useFocusableInteractive: стол — кастомные pointer-взаимодействия (атомы, связи, зоны); полноценная a11y-переработка отложена на v2+ (SPEC v0.81, NFR-6)

import { useEffect, useRef, useState } from 'react';
import { formatCharge } from '../domain/atomBuilder';
import { getElement } from '../domain/data/elements';
import { getPeriodicEntry } from '../domain/data/periodicTable';
import { deriveMolecules, type LabState, type LabStore } from '../domain/labStore';
import { placeCart } from '../domain/placement';
import { freeValence } from '../domain/validation';
import { Formula } from '../graph/format';
import { rejectionMessage } from '../i18n/rejectionMessage';
import { t } from '../i18n/ru';
import { IconAtom, IconFlask, IconLoad, IconMissions, IconNote, IconSave } from '../icons';
import { useVisualSettings } from '../visualSettings';
import { AtomCardContent } from './AtomCard';
import { BondLayer } from './BondLayer';
import { BuilderZone } from './BuilderZone';
import { elementColor } from './elementColors';
import { FormulaBuilder } from './FormulaBuilder';
import { Minimap } from './Minimap';
import { MoleculeMenu } from './MoleculeMenu';
import { ReactionZone } from './ReactionZone';

/** v0.23: безразмерный стол — холст с запасом, прокрутка наружу. */
const CANVAS_WIDTH = 4000;
const CANVAS_HEIGHT = 3000;

/**
 * Рабочий стол 2D (SPEC.md 4.2): рендер узлов и жесты.
 * Никакой химии внутри — только команды в LabStore (раздел 9).
 * Клик по атому — карточка (FR-33); двойной клик — модалка результата (FR-34);
 * у молекул — компактная подпись (формула + молярная масса).
 * Связь создаётся одинарной ковалентной; кратность/тип/удаление —
 * в контекстном меню связи (FR-4/FR-7, v0.11).
 */

interface WorkspaceCanvasProps {
  store: LabStore;
  state: LabState;
  innerRef: (el: HTMLDivElement | null) => void;
  layoutId: string;
  onOpenShop: () => void;
  onInspect: (moleculeId: string) => void;
  /** v0.45: файл рабочего пространства и задания — иконки в тулбаре (FR-23/FR-36). */
  onSave: () => void;
  onLoadFile: (file: File) => void;
  onOpenMissions: () => void;
  /** FR-46 (v0.73): пример-стол. */
  onOpenExample: () => void;
}

export function WorkspaceCanvas({
  store,
  state,
  innerRef,
  layoutId,
  onOpenShop,
  onInspect,
  onSave,
  onLoadFile,
  onOpenMissions,
  onOpenExample,
}: WorkspaceCanvasProps) {
  const [bondDrag, setBondDrag] = useState<{ fromId: string; x: number; y: number } | null>(null);
  const [atomCardId, setAtomCardId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  // FR-40 (v0.47): панорамирование стола жестом (мышь/тач на пустом месте).
  const panRef = useRef<{
    id: number;
    x: number;
    y: number;
    left: number;
    top: number;
    moved: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);
  const [panning, setPanning] = useState(false);

  // v0.49: при открытии видимая область центрирована на холсте.
  useEffect(() => {
    const el = localRef.current;
    if (!el || el.clientWidth === 0) return;
    el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
    el.scrollTop = (el.scrollHeight - el.clientHeight) / 2;
  }, []);

  // FR-47 (v0.85): Ctrl+Z / Cmd+Z — отмена последнего деструктивного действия;
  // в полях ввода не перехватываем (там свой undo текста).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.key.toLowerCase() !== 'z') return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (store.getSnapshot().undoDepth === 0) return;
      e.preventDefault();
      store.undo();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [store]);
  const [bondMenuId, setBondMenuId] = useState<string | null>(null);
  const [menuMoleculeId, setMenuMoleculeId] = useState<string | null>(null);
  const bondDragRef = useRef(bondDrag);
  bondDragRef.current = bondDrag;

  const localRef = useRef<HTMLDivElement | null>(null);
  const molecules = deriveMolecules(state);
  // FR-42 (v0.58): переопределения палитры элементов из настроек визуала.
  const vs = useVisualSettings();

  function moleculeOf(atomId: string) {
    return molecules.find((m) => m.atomIds.includes(atomId)) ?? null;
  }

  function toLocal(clientX: number, clientY: number) {
    const el = localRef.current;
    const rect = el?.getBoundingClientRect();
    // Координаты холста = клиентские − позиция контейнера + его прокрутка.
    return {
      x: clientX - (rect?.left ?? 0) + (el?.scrollLeft ?? 0),
      y: clientY - (rect?.top ?? 0) + (el?.scrollTop ?? 0),
    };
  }

  // Перемещение: указатель на атоме; связная группа движется как единая молекула.
  function onAtomPointerDown(e: React.PointerEvent, atomId: string) {
    e.stopPropagation();
    const drag = { lastX: e.clientX, lastY: e.clientY, moved: false };
    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - drag.lastX;
      const dy = ev.clientY - drag.lastY;
      if (dx !== 0 || dy !== 0) drag.moved = true;
      drag.lastX = ev.clientX;
      drag.lastY = ev.clientY;
      store.moveMoleculeOf(atomId, { x: dx, y: dy });
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      // FR-33: клик без перемещения — карточка атома.
      if (!drag.moved && !bondDragRef.current) {
        setAtomCardId((current) => (current === atomId ? null : atomId));
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  // FR-4: протягивание связи от «ручки связи» к другому атому.
  function onHandlePointerDown(e: React.PointerEvent, fromId: string) {
    e.stopPropagation();
    setAtomCardId(null);
    setBondDrag({ fromId, ...toLocal(e.clientX, e.clientY) });
    const onMove = (ev: PointerEvent) =>
      setBondDrag({ fromId, ...toLocal(ev.clientX, ev.clientY) });
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      setBondDrag(null);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  function onAtomPointerUp(atomId: string) {
    const current = bondDragRef.current;
    // FR-4 (v0.11): новая связь — всегда одинарная ковалентная.
    if (current && current.fromId !== atomId) {
      store.createBond(current.fromId, atomId, 1, 'covalent');
    }
  }

  const dragSource = bondDrag ? state.atoms[bondDrag.fromId] : null;
  const cardAtom = atomCardId ? state.atoms[atomCardId] : null;

  // FR-25: конструктор по формуле размещает молекулу на свободное место.
  /** v0.51: начало координат текущей видимой области (новые объекты — на экране). */
  function scrollOrigin() {
    return {
      left: localRef.current?.scrollLeft ?? 0,
      top: localRef.current?.scrollTop ?? 0,
    };
  }

  function handleBuild(substanceId: string) {
    const occupied = Object.values(state.atoms).map((a) => a.position);
    const [position] = placeCart([{ width: 200 }], occupied, localRef.current?.clientWidth || 800);
    const origin = scrollOrigin();
    store.addSubstance(substanceId, { x: position.x + origin.left, y: position.y + origin.top });
  }

  return (
    <section
      aria-label={t('workspace.title')}
      className="relative flex min-h-0 min-w-0 flex-1 flex-col"
    >
      {/* v0.45: тулбар — «Реактивы» текстом, широкое поле формулы, далее иконки с разделителями */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 px-4 py-2 dark:border-slate-700">
        <button
          type="button"
          className="rounded-md bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-emerald-500"
          onClick={onOpenShop}
        >
          {t('shop.open')}
        </button>
        {/* FR-25: конструктор по формуле */}
        <FormulaBuilder onBuild={handleBuild} />
        {/* FR-13 (v0.22): добавить зону-явление */}
        <button
          type="button"
          aria-label={t('zone.add')}
          title={t('zone.add')}
          className="rounded-md border border-dashed border-emerald-600 p-2 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-700 dark:text-emerald-500 dark:hover:bg-slate-800"
          onClick={() => store.addZone({ x: scrollOrigin().left + 40, y: scrollOrigin().top + 40 })}
        >
          <IconFlask />
        </button>
        {/* FR-44 (v0.61): добавить зону сборки атома */}
        <button
          type="button"
          aria-label={t('builder.add')}
          title={t('builder.add')}
          className="rounded-md border border-dashed border-sky-600 p-2 text-sky-700 hover:bg-sky-50 dark:border-sky-600 dark:text-sky-400 dark:hover:bg-slate-800"
          onClick={() =>
            store.addBuilder({ x: scrollOrigin().left + 40, y: scrollOrigin().top + 40 })
          }
        >
          <IconAtom />
        </button>
        <span aria-hidden="true" className="mx-1 h-5 w-px bg-slate-300 dark:bg-slate-600" />
        {/* FR-35: добавить текстовую карточку */}
        <button
          type="button"
          aria-label={t('note.add')}
          title={t('note.add')}
          className="rounded-md border border-slate-300 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
          onClick={() =>
            store.addNote({
              x: scrollOrigin().left + 60 + state.notes.length * 20,
              y: scrollOrigin().top + 60,
            })
          }
        >
          <IconNote />
        </button>
        <span aria-hidden="true" className="mx-1 h-5 w-px bg-slate-300 dark:bg-slate-600" />
        {/* FR-23: сохранить/загрузить стол (спущены из шапки, v0.45) */}
        <button
          type="button"
          aria-label={t('file.save')}
          title={t('file.save')}
          className="rounded-md border border-slate-300 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
          onClick={onSave}
        >
          <IconSave />
        </button>
        <button
          type="button"
          aria-label={t('file.load')}
          title={t('file.load')}
          className="rounded-md border border-slate-300 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
          onClick={() => fileInputRef.current?.click()}
        >
          <IconLoad />
        </button>
        <input
          ref={fileInputRef}
          data-testid="workspace-file-input"
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onLoadFile(file);
            e.target.value = '';
          }}
        />
        <span aria-hidden="true" className="mx-1 h-5 w-px bg-slate-300 dark:bg-slate-600" />
        {/* FR-36: панель заданий (спущена из шапки, v0.45) */}
        <button
          type="button"
          aria-label={t('mission.open')}
          title={t('mission.open')}
          className="rounded-md border border-emerald-300 p-2 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-700 dark:text-emerald-300 dark:hover:bg-emerald-900/30"
          onClick={onOpenMissions}
        >
          <IconMissions />
        </button>
        {/* FR-46 (v0.73): пример-стол — текстовая ссылка после иконки заданий */}
        <button
          type="button"
          aria-label={t('example.open')}
          title={t('example.open')}
          className="rounded-md px-2 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          onClick={onOpenExample}
        >
          {t('example.open')}
        </button>
        <span aria-hidden="true" className="mx-1 h-5 w-px bg-slate-300 dark:bg-slate-600" />
        {/* FR-47 (v0.85): отмена последнего деструктивного действия */}
        <button
          type="button"
          aria-label={t('toolbar.undo')}
          title={t('toolbar.undoHint')}
          disabled={state.undoDepth === 0}
          className="rounded-md px-2 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800"
          onClick={() => store.undo()}
        >
          {t('toolbar.undo')}
        </button>
      </div>

      <div
        ref={(el) => {
          localRef.current = el;
          innerRef(el);
        }}
        data-testid="workspace"
        className={`relative min-h-0 flex-1 overflow-auto bg-white dark:bg-slate-900 ${panning ? 'canvas-panning' : 'canvas-pan'}`}
        onPointerDown={(e) => {
          // FR-40 (v0.47): пан жестом — только с пустого места стола.
          if (e.button !== 0) return;
          const target = e.target as HTMLElement;
          if (
            target.closest(
              'button, input, textarea, a, [data-atom-id], [data-note-id], [data-bond-id], [data-atom-card], [data-bond-menu], [data-molecule-menu], [data-molecule-label], [data-testid="reaction-zone"], [data-testid="builder-zone"]',
            )
          ) {
            return;
          }
          const el = e.currentTarget;
          panRef.current = {
            id: e.pointerId,
            x: e.clientX,
            y: e.clientY,
            left: el.scrollLeft,
            top: el.scrollTop,
            moved: false,
          };
          el.setPointerCapture?.(e.pointerId);
        }}
        onPointerMove={(e) => {
          const pan = panRef.current;
          if (!pan || pan.id !== e.pointerId) return;
          const dx = e.clientX - pan.x;
          const dy = e.clientY - pan.y;
          if (!pan.moved && Math.hypot(dx, dy) < 4) return; // порог против клика
          pan.moved = true;
          setPanning(true);
          e.currentTarget.scrollLeft = pan.left - dx;
          e.currentTarget.scrollTop = pan.top - dy;
        }}
        onPointerUp={(e) => {
          if (panRef.current?.moved) suppressClickRef.current = true;
          panRef.current = null;
          setPanning(false);
          e.currentTarget.releasePointerCapture?.(e.pointerId);
        }}
        onPointerCancel={() => {
          panRef.current = null;
          setPanning(false);
        }}
        onClick={(e) => {
          // После пана клик не считается «кликом по пустому месту» (FR-40).
          if (suppressClickRef.current) {
            suppressClickRef.current = false;
            return;
          }
          const target = e.target as HTMLElement;
          if (
            !target.closest('[data-atom-id]') &&
            !target.closest('[data-atom-card]') &&
            !target.closest('[data-bond-id]') &&
            !target.closest('[data-bond-menu]') &&
            !target.closest('[data-molecule-menu]')
          ) {
            setAtomCardId(null);
            setBondMenuId(null);
            setMenuMoleculeId(null);
          }
        }}
      >
        {/* v0.23: стол безразмерен вправо и вниз — большой холст со скроллом;
            v0.48: точечная сетка фона — видно панорамирование (FR-40) */}
        <div
          className="canvas-dots relative"
          style={{ width: CANVAS_WIDTH, height: CANVAS_HEIGHT }}
        >
          {Object.keys(state.atoms).length === 0 && (
            // Пустой стол (v0.84): маршрут первого успеха вместо строки-заглушки.
            <div className="sticky top-1/3 flex h-0 justify-center">
              <div className="h-fit max-w-md rounded-xl border border-dashed border-slate-300 bg-white/80 px-6 py-5 text-sm text-slate-600 dark:border-slate-600 dark:bg-slate-900/80 dark:text-slate-400">
                <ol className="list-decimal space-y-1.5 pl-5">
                  <li>{t('workspace.empty.step1')}</li>
                  <li>{t('workspace.empty.step2')}</li>
                  <li>{t('workspace.empty.step3')}</li>
                </ol>
                <p className="mt-3">
                  {t('workspace.empty.examplePrefix')}
                  <button
                    type="button"
                    className="font-semibold text-sky-700 underline hover:text-sky-600 dark:text-sky-300 dark:hover:text-sky-200"
                    onClick={onOpenExample}
                  >
                    {t('example.open')}
                  </button>
                </p>
              </div>
            </div>
          )}

          {/* FR-13 (v0.23): призраки израсходованных реагентов — затенённый след */}
          {Object.entries(state.ghosts).map(([zoneId, ghost]) => (
            <svg
              key={zoneId}
              className="pointer-events-none absolute inset-0"
              style={{ width: CANVAS_WIDTH, height: CANVAS_HEIGHT }}
            >
              {Object.values(ghost.bonds).map((bond) => {
                const a = ghost.atoms[bond.atomIds[0]];
                const b = ghost.atoms[bond.atomIds[1]];
                if (!a || !b) return null;
                return (
                  <line
                    key={bond.id}
                    x1={a.position.x}
                    y1={a.position.y}
                    x2={b.position.x}
                    y2={b.position.y}
                    className="stroke-slate-300 dark:stroke-slate-600"
                    strokeWidth={2}
                  />
                );
              })}
            </svg>
          ))}
          {Object.values(state.ghosts).flatMap((ghost) =>
            Object.values(ghost.atoms).map((atom) => (
              <div
                key={atom.id}
                data-ghost-atom={atom.id}
                className="pointer-events-none absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-dashed border-slate-300 font-bold text-slate-500 select-none dark:border-slate-600 dark:text-slate-500"
                style={{
                  left: atom.position.x,
                  top: atom.position.y,
                  width: 'var(--vs-atom-size)',
                  height: 'var(--vs-atom-size)',
                  fontSize: 'var(--vs-atom-font)',
                }}
              >
                {atom.element}
              </div>
            )),
          )}

          <BondLayer
            atoms={state.atoms}
            bonds={state.bonds}
            onMenu={(id) => {
              setAtomCardId(null);
              setBondMenuId(id);
            }}
          />

          {dragSource && bondDrag && (
            <svg className="pointer-events-none absolute inset-0 h-full w-full">
              <line
                x1={dragSource.position.x}
                y1={dragSource.position.y}
                x2={bondDrag.x}
                y2={bondDrag.y}
                stroke="#38bdf8"
                strokeWidth={2}
                strokeDasharray="6 4"
              />
            </svg>
          )}

          {Object.values(state.atoms).map((atom) => {
            const element = getElement(atom.element);
            return (
              <div
                key={atom.id}
                data-atom-id={atom.id}
                data-element={atom.element}
                role="button"
                tabIndex={0}
                className="absolute flex -translate-x-1/2 -translate-y-1/2 cursor-grab items-center justify-center rounded-full border-solid font-bold text-slate-900 select-none"
                style={{
                  left: atom.position.x,
                  top: atom.position.y,
                  // FR-42 (v0.58/v0.59): размеры, граница и палитра — из настроек визуала.
                  width: 'var(--vs-atom-size)',
                  height: 'var(--vs-atom-size)',
                  fontSize: 'var(--vs-atom-font)',
                  borderWidth: 'var(--vs-atom-border-w)',
                  borderColor: 'var(--vs-atom-border)',
                  backgroundColor: elementColor(getPeriodicEntry(atom.element), vs.groupColors),
                  touchAction: 'none',
                }}
                onPointerDown={(e) => onAtomPointerDown(e, atom.id)}
                onPointerUp={() => onAtomPointerUp(atom.id)}
                onDoubleClick={() => {
                  const molecule = moleculeOf(atom.id);
                  if (molecule) {
                    setAtomCardId(null);
                    onInspect(molecule.id);
                  }
                }}
              >
                {element.symbol}
                {/* FR-44 (v0.61): заряд иона */}
                {(atom.charge ?? 0) !== 0 && (
                  <span
                    className="absolute -top-1 -left-1 flex items-center justify-center rounded-full bg-violet-600 font-semibold text-white"
                    style={{
                      minWidth: 'var(--vs-ctrl-size)',
                      height: 'var(--vs-ctrl-size)',
                      fontSize: 'calc(var(--vs-ctrl-size) * 0.55)',
                      paddingInline: '2px',
                    }}
                  >
                    {formatCharge(atom.charge!)}
                  </span>
                )}
                {/* FR-3: свободные валентности */}
                <span
                  aria-label={t('workspace.freeValence', { n: freeValence(atom, state.bonds) })}
                  title={t('workspace.freeValence', { n: freeValence(atom, state.bonds) })}
                  className="absolute -top-1 -right-1 flex items-center justify-center rounded-full bg-slate-700 font-semibold text-slate-100"
                  style={{
                    width: 'var(--vs-ctrl-size)',
                    height: 'var(--vs-ctrl-size)',
                    fontSize: 'calc(var(--vs-ctrl-size) * 0.62)',
                  }}
                >
                  {freeValence(atom, state.bonds)}
                </span>
                {/* FR-4: ручка связи */}
                <span
                  role="button"
                  tabIndex={0}
                  aria-label={t('workspace.bondHandle')}
                  title={t('workspace.bondHandle')}
                  className="absolute -right-2 top-1/2 -translate-y-1/2 cursor-crosshair rounded-full border border-slate-400 bg-slate-600 hover:bg-sky-400"
                  style={{
                    touchAction: 'none',
                    width: 'var(--vs-ctrl-size)',
                    height: 'var(--vs-ctrl-size)',
                  }}
                  onPointerDown={(e) => onHandlePointerDown(e, atom.id)}
                />
                {/* FR-1 (v0.12): копия атома без магазина */}
                <span
                  role="button"
                  tabIndex={0}
                  aria-label={t('atom.clone')}
                  title={t('atom.clone')}
                  className="absolute -bottom-1 -left-1 flex items-center justify-center rounded-full border border-slate-400 bg-emerald-600 font-bold text-white hover:bg-emerald-500"
                  style={{
                    width: 'var(--vs-ctrl-size)',
                    height: 'var(--vs-ctrl-size)',
                    fontSize: 'calc(var(--vs-ctrl-size) * 0.62)',
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    store.addAtom(atom.element, {
                      x: atom.position.x + 60,
                      y: atom.position.y + 44,
                    });
                  }}
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  +
                </span>
                {/* FR-1 (v0.27): удаление атома вместе со связями */}
                <span
                  role="button"
                  tabIndex={0}
                  aria-label={t('atom.delete')}
                  title={t('atom.delete')}
                  className="absolute -bottom-1 -right-1 flex items-center justify-center rounded-full border border-slate-400 bg-red-700 font-bold text-white hover:bg-red-600"
                  style={{
                    width: 'var(--vs-ctrl-size)',
                    height: 'var(--vs-ctrl-size)',
                    fontSize: 'calc(var(--vs-ctrl-size) * 0.62)',
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    store.removeAtom(atom.id);
                  }}
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  ✕
                </span>
              </div>
            );
          })}

          {/* FR-34 (v0.23): подпись молекулы — формула (меню свойств), «Подробнее», «+» */}
          {molecules
            .filter((m) => m.bondIds.length > 0)
            .map((molecule) => {
              const xs = molecule.atomIds.map((id) => state.atoms[id].position.x);
              const ys = molecule.atomIds.map((id) => state.atoms[id].position.y);
              const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
              const bottom = Math.max(...ys) + 34;
              return (
                <div
                  key={molecule.id}
                  data-molecule-label={molecule.id}
                  className="absolute flex -translate-x-1/2 items-center gap-1.5 rounded-md bg-white/90 px-2 py-0.5 text-xs text-slate-800 ring-1 ring-slate-300 dark:bg-slate-800/90 dark:text-slate-200 dark:ring-0"
                  style={{ left: cx, top: bottom }}
                >
                  <button
                    type="button"
                    aria-label={t('molecule.menu.title')}
                    title={t('molecule.menu.title')}
                    className="rounded px-1 font-semibold hover:bg-sky-100 hover:text-sky-800 dark:hover:bg-slate-700 dark:hover:text-sky-300"
                    onClick={(e) => {
                      e.stopPropagation();
                      setMenuMoleculeId((current) =>
                        current === molecule.id ? null : molecule.id,
                      );
                    }}
                  >
                    <Formula formula={molecule.formula} />
                  </button>
                  <button
                    type="button"
                    aria-label={t('result.open')}
                    title={t('result.open')}
                    className="flex h-5 w-5 items-center justify-center rounded-full border border-slate-400 text-[10px] font-bold text-slate-600 hover:bg-slate-200 dark:border-slate-500 dark:text-slate-300 dark:hover:bg-slate-700"
                    onClick={() => onInspect(molecule.id)}
                  >
                    ⓘ
                  </button>
                  {/* FR-34 (v0.12): копия молекулы без магазина */}
                  <button
                    type="button"
                    aria-label={t('molecule.clone')}
                    title={t('molecule.clone')}
                    className="rounded bg-emerald-700 px-1.5 py-0.5 text-[10px] font-bold text-white hover:bg-emerald-600"
                    onClick={() => store.cloneMolecule(molecule.id)}
                  >
                    +
                  </button>
                  {/* FR-34 (v0.27): удаление молекулы */}
                  <button
                    type="button"
                    aria-label={t('molecule.delete')}
                    title={t('molecule.delete')}
                    className="rounded bg-red-800 px-1.5 py-0.5 text-[10px] font-bold text-red-100 hover:bg-red-700"
                    onClick={() => store.removeMolecule(molecule.id)}
                  >
                    ✕
                  </button>
                </div>
              );
            })}

          {/* FR-7 (v0.11): контекстное меню связи — кратность, тип, удаление */}
          {bondMenuId &&
            state.bonds[bondMenuId] &&
            (() => {
              const bond = state.bonds[bondMenuId];
              const a = state.atoms[bond.atomIds[0]];
              const b = state.atoms[bond.atomIds[1]];
              const mid = {
                x: (a.position.x + b.position.x) / 2,
                y: (a.position.y + b.position.y) / 2,
              };
              return (
                <div
                  data-bond-menu
                  role="menu"
                  aria-label={t('bond.menu.title')}
                  className="absolute z-10 flex -translate-x-1/2 -translate-y-1/2 items-center gap-1 rounded-lg bg-white p-1.5 shadow-xl ring-1 ring-slate-300 dark:bg-slate-800 dark:ring-slate-600"
                  style={{ left: mid.x, top: mid.y }}
                >
                  <span className="px-1 text-[10px] text-slate-500">{t('bond.menu.order')}:</span>
                  {([1, 2, 3] as const).map((order) => (
                    <button
                      key={order}
                      type="button"
                      role="menuitem"
                      aria-label={t(
                        `workspace.bondOrder.${order === 1 ? 'single' : order === 2 ? 'double' : 'triple'}`,
                      )}
                      aria-pressed={bond.kind === 'covalent' && bond.order === order}
                      className={`h-7 w-7 rounded text-xs font-bold ${
                        bond.kind === 'covalent' && bond.order === order
                          ? 'bg-sky-500 text-white'
                          : 'bg-slate-200 text-slate-700 hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600'
                      }`}
                      onClick={() => {
                        store.changeBond(bond.id, order, 'covalent');
                        setBondMenuId(null);
                      }}
                    >
                      {order}
                    </button>
                  ))}
                  <button
                    type="button"
                    role="menuitem"
                    aria-pressed={bond.kind === 'ionic'}
                    className={`h-7 rounded px-2 text-xs font-semibold ${
                      bond.kind === 'ionic'
                        ? 'bg-violet-500 text-white'
                        : 'bg-slate-200 text-slate-700 hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600'
                    }`}
                    onClick={() => {
                      store.changeBond(bond.id, 1, 'ionic');
                      setBondMenuId(null);
                    }}
                  >
                    {t('bond.menu.ionic')}
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="h-7 rounded bg-red-800 px-2 text-xs font-semibold text-red-100 hover:bg-red-700"
                    onClick={() => {
                      store.breakBond(bond.id);
                      setBondMenuId(null);
                    }}
                  >
                    {t('bond.menu.delete')}
                  </button>
                </div>
              );
            })()}

          {/* FR-33: карточка атома — поповер, не модалка */}
          {cardAtom && (
            <div
              data-atom-card
              className="absolute z-10"
              style={{ left: cardAtom.position.x + 30, top: cardAtom.position.y - 20 }}
            >
              <AtomCardContent
                symbol={cardAtom.element}
                freeValence={freeValence(cardAtom, state.bonds)}
                layoutId={layoutId}
              />
            </div>
          )}

          {/* FR-34 (v0.23): меню свойств молекулы по клику на формулу */}
          {menuMoleculeId &&
            (() => {
              const molecule = molecules.find((m) => m.id === menuMoleculeId);
              if (!molecule) return null;
              const xs = molecule.atomIds.map((id) => state.atoms[id].position.x);
              const ys = molecule.atomIds.map((id) => state.atoms[id].position.y);
              return (
                <div
                  data-molecule-menu
                  className="absolute z-10"
                  style={{ left: Math.min(...xs) - 20, top: Math.max(...ys) + 60 }}
                >
                  <MoleculeMenu
                    store={store}
                    molecule={molecule}
                    onClose={() => setMenuMoleculeId(null)}
                  />
                </div>
              );
            })()}

          {state.lastRejection && (
            <div
              role="alert"
              className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-3 rounded-lg bg-red-900/90 px-4 py-2 text-sm text-red-100"
            >
              {rejectionMessage(state.lastRejection)}
              <button
                type="button"
                className="rounded bg-red-800 px-2 py-0.5 text-xs hover:bg-red-700"
                onClick={() => store.clearRejection()}
              >
                {t('error.dismiss')}
              </button>
            </div>
          )}

          {/* FR-35: текстовые карточки — «лист задания» на столе */}
          {state.notes.map((note) => (
            <div
              key={note.id}
              data-note-id={note.id}
              className="note-card absolute flex flex-col rounded-lg text-slate-800 shadow-sm dark:text-amber-100"
              style={{ left: note.x, top: note.y, width: note.width, height: note.height }}
            >
              <div
                data-note-header
                className="note-header flex h-6 cursor-grab items-center justify-end rounded-t-lg px-1"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  const drag = { lastX: e.clientX, lastY: e.clientY };
                  const onMove = (ev: PointerEvent) => {
                    const dx = ev.clientX - drag.lastX;
                    const dy = ev.clientY - drag.lastY;
                    drag.lastX = ev.clientX;
                    drag.lastY = ev.clientY;
                    store.moveNoteBy(note.id, { x: dx, y: dy });
                  };
                  const onUp = () => {
                    window.removeEventListener('pointermove', onMove);
                    window.removeEventListener('pointerup', onUp);
                  };
                  window.addEventListener('pointermove', onMove);
                  window.addEventListener('pointerup', onUp);
                }}
              >
                <button
                  type="button"
                  aria-label={t('note.delete')}
                  title={t('note.delete')}
                  className="flex h-5 w-5 items-center justify-center rounded text-xs text-slate-600 hover:bg-red-100 hover:text-red-700 dark:hover:bg-red-900/40 dark:hover:text-red-300"
                  onClick={() => store.removeNote(note.id)}
                >
                  ✕
                </button>
              </div>
              {/* FR-35 (v0.55/v0.56): иллюстрация задания над текстом;
                data-URI — встроена (офлайн), иначе — путь статики */}
              {note.image && (
                <img
                  src={
                    note.image.startsWith('data:')
                      ? note.image
                      : `${import.meta.env.BASE_URL}${note.image}`
                  }
                  alt=""
                  draggable={false}
                  className="max-h-[45%] w-full shrink-0 object-contain px-2 pt-1"
                />
              )}
              <textarea
                value={note.text}
                placeholder={t('note.placeholder')}
                aria-label={t('note.placeholder')}
                onChange={(e) => store.updateNoteText(note.id, e.target.value)}
                onPointerDown={(e) => e.stopPropagation()}
                className="min-h-0 flex-1 resize-none bg-transparent px-2 py-1 text-xs outline-none placeholder:text-slate-400 dark:placeholder:text-amber-200/50"
              />
              <span
                role="button"
                aria-label={t('note.resize')}
                title={t('note.resize')}
                className="note-resize absolute bottom-0 right-0 h-3 w-3 cursor-nwse-resize rounded-tl-md"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  const start = { x: e.clientX, y: e.clientY, w: note.width, h: note.height };
                  const onMove = (ev: PointerEvent) => {
                    store.resizeNote(
                      note.id,
                      start.w + (ev.clientX - start.x),
                      start.h + (ev.clientY - start.y),
                    );
                  };
                  const onUp = () => {
                    window.removeEventListener('pointermove', onMove);
                    window.removeEventListener('pointerup', onUp);
                  };
                  window.addEventListener('pointermove', onMove);
                  window.addEventListener('pointerup', onUp);
                }}
              />
            </div>
          ))}

          {/* FR-13…17: зона реакции */}
          <ReactionZone store={store} state={state} molecules={molecules} />

          {/* FR-44 (v0.61): зоны сборки атома */}
          {state.builders.map((builder) => (
            <BuilderZone key={builder.id} store={store} state={state} builder={builder} />
          ))}
        </div>
      </div>

      {/* FR-41 (v0.54): миникарта — вне скролл-контейнера, не уезжает с прокруткой */}
      <Minimap
        state={state}
        canvasWidth={CANVAS_WIDTH}
        canvasHeight={CANVAS_HEIGHT}
        scrollEl={() => localRef.current}
      />
    </section>
  );
}

// biome-ignore-end lint/a11y/noStaticElementInteractions lint/a11y/useSemanticElements lint/a11y/useKeyWithClickEvents lint/a11y/useAriaPropsSupportedByRole lint/a11y/noSvgWithoutTitle lint/a11y/useFocusableInteractive: см. начало файла
