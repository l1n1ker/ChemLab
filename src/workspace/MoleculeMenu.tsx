// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { useState } from 'react';
import type { LabStore } from '../domain/labStore';
import type { MoleculeView } from '../domain/types';
import { Formula, fmt, formatOxidation } from '../graph/format';
import { t } from '../i18n/ru';

/**
 * FR-34 (v0.23): контекстное меню свойств молекулы — открывается кликом
 * по формуле в подписи. Все данные FR-6, кроме конвертера, плюс команда
 * «Разложить на реагенты» (FR-39).
 */

interface MoleculeMenuProps {
  store: LabStore;
  molecule: MoleculeView;
  onClose: () => void;
}

export function MoleculeMenu({ store, molecule, onClose }: MoleculeMenuProps) {
  const [decomposeHint, setDecomposeHint] = useState<string | null>(null);
  const { substance } = molecule;
  const properties = substance?.properties;

  const rows: [string, string][] = [
    [t('properties.molarMass'), `${fmt(molecule.molarMass, 3)} ${t('properties.molarMass.unit')}`],
  ];
  if (substance?.class)
    rows.push([t('properties.class'), t(`properties.class.${substance.class}`)]);
  if (substance?.stateAtSTP) {
    rows.push([t('properties.stateAtSTP'), t(`properties.state.${substance.stateAtSTP}`)]);
  }
  if (properties?.mp !== undefined) rows.push([t('properties.mp'), `${properties.mp} °C`]);
  if (properties?.bp !== undefined) rows.push([t('properties.bp'), `${properties.bp} °C`]);
  if (properties?.density !== undefined) {
    rows.push([
      t('properties.density'),
      `${fmt(properties.density, 2)} ${t(`properties.densityUnit.${properties.densityUnit ?? 'g/cm3'}`)}`,
    ]);
  }

  function handleDecompose() {
    const result = store.decomposeMolecule(molecule.id);
    if (result.ok) {
      onClose();
      return;
    }
    setDecomposeHint(
      result.reason === 'not-enough'
        ? t('molecule.decompose.need', { need: result.need!, have: result.have! })
        : t('molecule.decompose.unavailable'),
    );
  }

  return (
    <div
      role="menu"
      aria-label={t('molecule.menu.title')}
      className="w-64 rounded-lg bg-white p-3 text-sm shadow-xl ring-1 ring-slate-300 dark:bg-slate-800 dark:ring-slate-600"
    >
      {substance ? (
        <p className="font-semibold text-slate-900 dark:text-slate-100">{substance.name}</p>
      ) : (
        <p className="rounded bg-amber-100 px-2 py-1 text-xs text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
          {t('properties.hypothetical')}
        </p>
      )}
      <p className="mt-0.5 text-lg font-semibold text-slate-900 dark:text-slate-100">
        <Formula formula={molecule.formula} />
        {molecule.isHillFormula && (
          <span className="ml-2 text-[10px] font-normal text-slate-500 dark:text-slate-500">
            {t('formula.hillNote')}
          </span>
        )}
      </p>

      <dl className="mt-2 space-y-1">
        {rows.map(([dt, dd]) => (
          <div key={dt} className="flex justify-between gap-2">
            <dt className="text-slate-600 dark:text-slate-400">{dt}</dt>
            <dd className="text-slate-900 dark:text-slate-100">{dd}</dd>
          </div>
        ))}
      </dl>

      <p className="mt-2 text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
        {t('properties.composition')}
      </p>
      <ul className="mt-1 space-y-0.5 text-xs">
        {molecule.fractions.map((fraction) => (
          <li key={fraction.element} className="flex justify-between gap-2">
            <span className="text-slate-600 dark:text-slate-300">
              {fraction.name} ({fraction.element}),{' '}
              {t('properties.atomCount', { count: fraction.count })}
            </span>
            <span className="text-slate-900 dark:text-slate-100">{fmt(fraction.percent, 1)} %</span>
          </li>
        ))}
      </ul>

      {molecule.bondIds.length > 0 && (
        <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
          {t('properties.oxidation')}:{' '}
          {[...molecule.oxidationStates.entries()]
            .map(([element, states]) => `${element} ${states.map(formatOxidation).join(', ')}`)
            .join(' · ')}
        </p>
      )}

      {/* FR-39: обратное разложение по библиотечной реакции */}
      <button
        type="button"
        role="menuitem"
        className="mt-3 w-full rounded-md bg-violet-600 px-2 py-1.5 text-xs font-semibold text-white hover:bg-violet-500"
        onClick={handleDecompose}
      >
        {t('molecule.decompose')}
      </button>
      {decomposeHint && (
        <p role="alert" className="mt-1.5 text-xs text-amber-700 dark:text-amber-300">
          {decomposeHint}
        </p>
      )}
    </div>
  );
}
