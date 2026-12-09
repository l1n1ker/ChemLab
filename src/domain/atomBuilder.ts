// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { ELEMENT_FACTS } from './data/elementsFacts.generated';

/**
 * FR-44 (v0.61): сборка атома из частиц — доменная логика зоны сборки.
 * Элемент — по числу протонов (Z); массовое число A = p + n; заряд = p − e.
 * Конфигурация нейтрального атома — справочная (ELEMENT_FACTS.shells,
 * включая аномалии Cr/Cu); конфигурация иона — упрощённая по модели Бора
 * (электроны снимаются/добавляются с внешнего слоя) и помечается.
 * Справочника нуклидов нет: стабильность изотопа не оценивается (P1, TBD).
 */

export type ParticleKind = 'protons' | 'neutrons' | 'electrons';

export interface BuilderState {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  protons: number;
  neutrons: number;
  electrons: number;
}

export interface BuilderReadout {
  /** Символ элемента по Z; null, если протонов нет. */
  symbol: string | null;
  /** Массовое число A = p + n. */
  massNumber: number;
  /** Заряд частицы = p − e. */
  charge: number;
  /** Электроны по слоям (для иона — упрощённо). */
  shells: number[];
  /** true — конфигурация упрощённая (ион, модель Бора). */
  simplified: boolean;
}

const SYMBOL_BY_Z = new Map<number, string>(
  Object.values(ELEMENT_FACTS).map((f) => [f.atomicNumber, f.symbol]),
);

export function symbolByZ(z: number): string | null {
  return SYMBOL_BY_Z.get(z) ?? null;
}

/** Конфигурация иона по модели Бора: снимаем/добавляем с внешнего слоя (упрощённо). */
function ionShells(baseShells: number[], charge: number): number[] {
  const shells = [...baseShells];
  if (charge > 0) {
    // Катион: снимаем электроны с внешних слоёв.
    let remove = charge;
    for (let i = shells.length - 1; i >= 0 && remove > 0; i--) {
      const taken = Math.min(shells[i], remove);
      shells[i] -= taken;
      remove -= taken;
    }
    while (shells.length > 0 && shells[shells.length - 1] === 0) shells.pop();
  } else if (charge < 0) {
    // Анион: добавляем на внешний слой (школьная упрощённая модель).
    shells[shells.length - 1] += -charge;
  }
  return shells;
}

export function builderReadout(
  state: Pick<BuilderState, 'protons' | 'neutrons' | 'electrons'>,
): BuilderReadout {
  const symbol = symbolByZ(state.protons);
  const charge = state.protons - state.electrons;
  let shells: number[] = [];
  let simplified = false;
  if (symbol) {
    const base = ELEMENT_FACTS[symbol].shells;
    if (charge === 0) {
      shells = base;
    } else {
      shells = ionShells(base, charge);
      simplified = true;
    }
  }
  return {
    symbol,
    massNumber: state.protons + state.neutrons,
    charge,
    shells,
    simplified,
  };
}

/** Разбор атома на частицы: n — по основному изотопу (округлённая масса − Z). */
export function atomToParticles(
  symbol: string,
  charge: number,
): { protons: number; neutrons: number; electrons: number } {
  const facts = ELEMENT_FACTS[symbol];
  const protons = facts.atomicNumber;
  return {
    protons,
    neutrons: Math.max(0, Math.round(facts.atomicMass) - protons),
    electrons: protons - charge,
  };
}

/** Подпись заряда: 2−, +, 3+ … */
export function formatCharge(charge: number): string {
  if (charge === 0) return '';
  const abs = Math.abs(charge);
  const sign = charge > 0 ? '+' : '−';
  return abs === 1 ? sign : `${abs}${sign}`;
}
