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
import { angleKeys, bondSign, computeBondAngles, dedupeAngles } from './angles';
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

/** Цвета дуг углов (v0.97) — общие для дуги на модели и строки панели. */
const ANGLE_COLORS = ['#38bdf8', '#34d399', '#fbbf24', '#f472b6', '#a78bfa', '#f87171'];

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
  // FR-11 (v0.97): дуги углов связей и панель значений (тумблер по умолчанию включён).
  const [showAngles, setShowAngles] = useState(true);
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

  // v0.97: углы связей вычисляются из геометрии (независимо от WebGL —
  // панель значений доступна и в fallback).
  const angles = useMemo(
    () => (model ? computeBondAngles(model.atoms, model.bonds, model.geometry.positions) : []),
    [model],
  );
  const anglePalette = useMemo(() => {
    const keys = angleKeys(angles);
    return new Map(keys.map((key, i) => [key, ANGLE_COLORS[i % ANGLE_COLORS.length]]));
  }, [angles]);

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

    // v0.97: дуги углов связей (тумблер «Геометрия связей»).
    if (showAngles) {
      for (const angle of angles) {
        const vertex = model.geometry.positions.get(angle.centerId);
        const pa = model.geometry.positions.get(angle.aId);
        const pb = model.geometry.positions.get(angle.bId);
        if (!vertex || !pa || !pb) continue;
        // Центровка — как у шаров и стержней (group не транслируется).
        const origin = new THREE.Vector3(...vertex).sub(center);
        const u = new THREE.Vector3(...pa).sub(origin).normalize();
        const v = new THREE.Vector3(...pb).sub(origin).normalize();
        // Дуга — интерполяция направлений (нормализованный lerp ≈ slerp).
        const points: THREE.Vector3[] = [];
        for (let i = 0; i <= 20; i++) {
          const w = u
            .clone()
            .multiplyScalar(1 - i / 20)
            .add(v.clone().multiplyScalar(i / 20));
          points.push(origin.clone().add(w.normalize().multiplyScalar(0.42)));
        }
        const arc = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(points),
          new THREE.LineBasicMaterial({
            color: anglePalette.get(angle.key) ?? '#94a3b8',
          }),
        );
        group.add(arc);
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
  }, [model, viewMode, showAngles, angles, anglePalette]);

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
      {model && angles.length > 0 && (
        <div className="border-t border-slate-200 px-4 py-2 dark:border-slate-700">
          {/* v0.97: тумблер дуг и панель значений углов (дедуплицированы). */}
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              {t('inspector.angles.title')}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={showAngles}
              aria-label={t('inspector.angles.toggle')}
              onClick={() => setShowAngles((v) => !v)}
              className={`relative h-5 w-9 rounded-full transition-colors ${
                showAngles ? 'bg-sky-600' : 'bg-slate-300 dark:bg-slate-600'
              }`}
            >
              <span
                className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${
                  showAngles ? 'right-0.5' : 'left-0.5'
                }`}
              />
            </button>
          </div>
          {showAngles && (
            <ul
              data-testid="inspector-angles"
              className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300"
            >
              {dedupeAngles(angles).map((angle) => (
                <li key={angle.key} className="flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ background: anglePalette.get(angle.key) }}
                  />
                  <span>
                    {`${angle.aSymbol}${bondSign(angle.aOrder)}${angle.centerSymbol}${bondSign(angle.bOrder)}${angle.bSymbol}`}
                  </span>
                  <span className="font-semibold">
                    {angle.degrees.toFixed(1).replace('.', ',')}°
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
