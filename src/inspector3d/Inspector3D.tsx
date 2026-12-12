// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { getElement } from '../domain/data/elements';
import { vdwRadiusPm } from '../domain/data/elementsOverlay';
import type { LabState } from '../domain/labStore';
import type { MoleculeView } from '../domain/types';
import { t } from '../i18n/ru';
import { useTheme } from '../theme';
import { computeGeometry } from './geometry';

/**
 * FR-9/FR-10: шаростержневая и масштабная модели выбранной молекулы,
 * вращение и зум. Read-only потребитель модели (P3): редактирование только в 2D.
 * v0.96: переключатель представления «шаростержневая / масштабная»
 * (space-filling, Ван-дер-Ваальсовы радиусы из справочника) и легенда
 * элементов в цветах CPK — по образцу открытых 3D-просмотрщиков.
 */

interface Inspector3DProps {
  molecule: MoleculeView | null;
  state: LabState;
}

type ViewMode = 'ball-stick' | 'spacefill';

/** Масштаб сцены: шаростержневый радиус 0.34 ≈ ковалентный ~76 пм. */
const PM_TO_SCENE = 0.34 / 76;

/** Условные радиусы шаров шаростержневой модели (масштаб условный — FR-9). */
function atomRadius(symbol: string, mode: ViewMode): number {
  return mode === 'spacefill' ? vdwRadiusPm(symbol) * PM_TO_SCENE : symbol === 'H' ? 0.22 : 0.34;
}

function sceneBackground(mode: string): THREE.Color {
  return new THREE.Color(mode === 'dark' ? '#0f172a' : '#f1f5f9');
}

export function Inspector3D({ molecule, state }: Inspector3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const [webglError, setWebglError] = useState(false);
  // FR-10 (v0.96): представление — шаростержневая или масштабная модель.
  const [viewMode, setViewMode] = useState<ViewMode>('ball-stick');
  // FR-38: фон 3D-сцены следует теме.
  const { mode } = useTheme();

  // Геометрия зависит только от структуры (элементы, пары атомов, кратности),
  // а не от позиций на столе — мемоизируем по структурной сигнатуре,
  // чтобы перетаскивание атомов не пересобирало 3D-сцену (NFR-2).
  const signature = molecule
    ? JSON.stringify({
        a: molecule.atomIds.map((id) => [id, state.atoms[id]?.element]),
        b: molecule.bondIds.map((id) => {
          const bond = state.bonds[id];
          return [id, bond?.atomIds, bond?.order];
        }),
      })
    : null;

  // biome-ignore lint/correctness/useExhaustiveDependencies: мемоизация намеренно по структурной сигнатуре, а не по ссылкам molecule/state
  const model = useMemo(() => {
    if (!molecule) return null;
    const atoms = molecule.atomIds.map((id) => state.atoms[id]);
    const bonds = molecule.bondIds.map((id) => state.bonds[id]);
    return { atoms, bonds, geometry: computeGeometry(atoms, bonds) };
  }, [signature]);

  // Жизненный цикл сцены привязан к структуре молекулы: сцена пересоздаётся
  // только при смене структуры, не при смене темы или перемещении атомов.
  useEffect(() => {
    const mount = mountRef.current;
    if (!model || !mount) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      setWebglError(true);
      return;
    }

    const scene = new THREE.Scene();
    scene.background = sceneBackground(
      document.documentElement.classList.contains('dark') ? 'dark' : 'light',
    );
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 0, 6);

    scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    const directional = new THREE.DirectionalLight(0xffffff, 1.4);
    directional.position.set(3, 4, 5);
    scene.add(directional);

    const group = new THREE.Group();

    // Центрируем модель.
    const center = new THREE.Vector3();
    for (const position of model.geometry.positions.values()) {
      center.add(new THREE.Vector3(...position));
    }
    center.divideScalar(Math.max(1, model.geometry.positions.size));

    for (const atom of model.atoms) {
      const element = getElement(atom.element);
      const position = model.geometry.positions.get(atom.id) ?? [0, 0, 0];
      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(atomRadius(atom.element, viewMode), 32, 24),
        new THREE.MeshStandardMaterial({ color: element.cpkColor }),
      );
      sphere.position.set(position[0] - center.x, position[1] - center.y, position[2] - center.z);
      group.add(sphere);
    }

    // v0.96: в масштабной модели стержни не рисуются (space-filling).
    for (const bond of viewMode === 'spacefill' ? [] : model.bonds) {
      const pa = model.geometry.positions.get(bond.atomIds[0]);
      const pb = model.geometry.positions.get(bond.atomIds[1]);
      if (!pa || !pb) continue;
      const start = new THREE.Vector3(pa[0] - center.x, pa[1] - center.y, pa[2] - center.z);
      const end = new THREE.Vector3(pb[0] - center.x, pb[1] - center.y, pb[2] - center.z);

      // Кратность связи = число стержней (FR-9).
      const axis = end.clone().sub(start).normalize();
      const across = new THREE.Vector3(0, 1, 0).cross(axis);
      if (across.lengthSq() < 1e-6) across.set(1, 0, 0);
      across.normalize();
      const offsets = bond.order === 1 ? [0] : bond.order === 2 ? [-0.09, 0.09] : [-0.15, 0, 0.15];

      for (const offset of offsets) {
        const shift = across.clone().multiplyScalar(offset);
        const s = start.clone().add(shift);
        const e = end.clone().add(shift);
        const length = s.distanceTo(e);
        const cylinder = new THREE.Mesh(
          new THREE.CylinderGeometry(0.05, 0.05, length, 12),
          new THREE.MeshStandardMaterial({ color: '#cbd5e1' }),
        );
        cylinder.position.copy(s.clone().add(e).multiplyScalar(0.5));
        cylinder.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis);
        group.add(cylinder);
      }
    }

    scene.add(group);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    const resize = () => {
      const { clientWidth, clientHeight } = mount;
      if (clientWidth === 0 || clientHeight === 0) return;
      renderer.setSize(clientWidth, clientHeight);
      camera.aspect = clientWidth / clientHeight;
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(mount);
    resize();

    mount.appendChild(renderer.domElement);

    let frame = 0;
    const animate = () => {
      frame = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      controls.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      sceneRef.current = null;
    };
  }, [model, viewMode]);

  // Смена темы меняет только фон сцены: камера и модель не пересоздаются (FR-38).
  useEffect(() => {
    if (sceneRef.current) sceneRef.current.background = sceneBackground(mode);
  }, [mode]);

  return (
    <section aria-label={t('inspector.title')} className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2 dark:border-slate-700">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
          {t('inspector.title')}
        </h2>
        {model && (
          <span
            className={`rounded px-2 py-0.5 text-xs ${
              model.geometry.schematic
                ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200'
                : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200'
            }`}
          >
            {model.geometry.schematic ? t('inspector.schematic') : t('inspector.reference')}
          </span>
        )}
      </div>
      {model && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-2 dark:border-slate-700">
          {/* v0.96: легенда элементов в цветах CPK (как в открытых 3D-просмотрщиках). */}
          <div className="flex flex-wrap items-center gap-3" data-testid="inspector-legend">
            {[...new Set(model.atoms.map((a) => a.element))].map((symbol) => {
              const element = getElement(symbol);
              return (
                <span
                  key={symbol}
                  className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300"
                >
                  <span
                    aria-hidden="true"
                    className="h-3 w-3 rounded-full border border-slate-300 dark:border-slate-600"
                    style={{ background: element.cpkColor }}
                  />
                  {element.name} ({element.symbol})
                </span>
              );
            })}
          </div>
          {/* v0.96: переключатель представления. */}
          <div
            role="group"
            aria-label={t('inspector.view')}
            className="flex overflow-hidden rounded-full border border-slate-300 text-xs dark:border-slate-600"
          >
            {(['ball-stick', 'spacefill'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={viewMode === mode}
                onClick={() => setViewMode(mode)}
                className={`px-3 py-1 ${
                  viewMode === mode
                    ? 'bg-sky-600 text-white'
                    : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {t(`inspector.view.${mode}`)}
              </button>
            ))}
          </div>
        </div>
      )}
      <div ref={mountRef} className="relative min-h-0 flex-1">
        {!molecule && (
          <p className="absolute inset-0 flex items-center justify-center p-4 text-center text-sm text-slate-500 dark:text-slate-500">
            {t('inspector.none')}
          </p>
        )}
        {webglError && (
          <p className="absolute inset-0 flex items-center justify-center p-4 text-center text-sm text-red-600 dark:text-red-300">
            {t('inspector.webglError')}
          </p>
        )}
      </div>
    </section>
  );
}
