// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import type { BondKind, BondOrder, Substance } from '../types';
import { ELEMENTS } from './elements';
import { SUBSTANCE_FACTS } from './substanceFacts.generated';
import { SUBSTANCE_CANDIDATES } from './substancesCandidates.generated';

/**
 * Каталог веществ (SPEC.md 7.2) — 99 записей с дополнением v0.40.
 * Структура — эталон для сопоставления по DR-6 (структура, не формула).
 * Справочная геометрия (FR-11) задана только для подтверждённых справочных
 * углов; остальное — эвристика с ярлыком «схематичная геометрия» (P1, R2).
 * Физические свойства — стандартные справочные значения; где значение
 * неустойчиво к условиям (CO₂ сублимирует, CaCO₃ разлагается) — поле опущено (P1).
 * Плотность газов — г/л при н.у., жидкостей и твёрдых — г/см³.
 */

type Vec3 = [number, number, number];

function atom(element: string, position?: Vec3) {
  return { element, position };
}

function bond(a: number, b: number, order: BondOrder, kind: BondKind = 'covalent') {
  return { atoms: [a, b] as [number, number], order, kind };
}

function mm(counts: [string, number][]): number {
  return counts.reduce((sum, [symbol, n]) => sum + ELEMENTS[symbol].atomicMass * n, 0);
}

// --- Геометрия ----------------------------------------------------------------

function diatomic(length: number): [Vec3, Vec3] {
  return [
    [-length / 2, 0, 0],
    [length / 2, 0, 0],
  ];
}

/** Угловая молекула AX₂: центральный атом в начале, угол задан. */
function bent(angleDeg: number, bondLength: number): [Vec3, Vec3] {
  const half = ((angleDeg / 2) * Math.PI) / 180;
  return [
    [-bondLength * Math.sin(half), -bondLength * Math.cos(half), 0],
    [bondLength * Math.sin(half), -bondLength * Math.cos(half), 0],
  ];
}

/** Тетраэдр AX₄ (угол 109,47°). */
function tetrahedral(bondLength: number): [Vec3, Vec3, Vec3, Vec3] {
  const base: Vec3[] = [
    [1, 1, 1],
    [1, -1, -1],
    [-1, 1, -1],
    [-1, -1, 1],
  ];
  return base.map(([x, y, z]) => {
    const len = Math.sqrt(3);
    return [(x / len) * bondLength, (y / len) * bondLength, (z / len) * bondLength] as Vec3;
  }) as [Vec3, Vec3, Vec3, Vec3];
}

/** Треугольная пирамида AX₃ с заданным углом A-связей (аммиак ~107,8°). */
function pyramidal(angleDeg: number, bondLength: number): [Vec3, Vec3, Vec3] {
  const alpha = (angleDeg * Math.PI) / 180;
  // cos(α) = cos²β − ½ sin²β, где β — полярный угол связи от оси симметрии
  const cos2beta = (Math.cos(alpha) + 0.5) / 1.5;
  const sinBeta = Math.sqrt(1 - cos2beta);
  const cosBeta = -Math.sqrt(cos2beta);
  return [0, 120, 240].map((phiDeg) => {
    const phi = (phiDeg * Math.PI) / 180;
    return [
      bondLength * sinBeta * Math.cos(phi),
      bondLength * sinBeta * Math.sin(phi),
      bondLength * cosBeta,
    ] as Vec3;
  }) as [Vec3, Vec3, Vec3];
}

/** Плоский треугольник AX₃ (угол 120°). */
function trigonalPlanar(bondLength: number): [Vec3, Vec3, Vec3] {
  return [0, 120, 240].map((phiDeg) => {
    const phi = (phiDeg * Math.PI) / 180;
    return [bondLength * Math.cos(phi), bondLength * Math.sin(phi), 0] as Vec3;
  }) as [Vec3, Vec3, Vec3];
}

// --- Каталог ------------------------------------------------------------------

const [h2a, h2b] = diatomic(0.74);
const [o2a, o2b] = diatomic(1.21);
const [n2a, n2b] = diatomic(1.1);
const [cl2a, cl2b] = diatomic(1.99);
const [coA, coB] = diatomic(1.13);
const [noA, noB] = diatomic(1.15);
const [hclA, hclB] = diatomic(1.27);
const h2oH = bent(104.5, 0.96);
const h2sH = bent(92.1, 1.34);
const so2O = bent(119.5, 1.43);
const no2O = bent(134.3, 1.19);
const so3O = trigonalPlanar(1.42);
const nh3H = pyramidal(107.8, 1.015);
const ch4H = tetrahedral(1.09);

/** Запись каталога до нормализации: displayFormula выводится из formula (v0.26), переопределяется при расхождении. */
type SubstanceSeed = Omit<Substance, 'displayFormula'> & { displayFormula?: string };

const SEEDS: SubstanceSeed[] = [
  {
    id: 'h2',
    formula: 'H2',
    name: 'Водород',
    molarMass: mm([['H', 2]]),
    class: 'simple',
    stateAtSTP: 'gas',
    properties: { mp: -259, bp: -253, density: 0.09, densityUnit: 'g/L' },
    structure: { atoms: [atom('H', h2a), atom('H', h2b)], bonds: [bond(0, 1, 1)] },
  },
  {
    id: 'o2',
    formula: 'O2',
    name: 'Кислород',
    molarMass: mm([['O', 2]]),
    class: 'simple',
    stateAtSTP: 'gas',
    properties: { mp: -218, bp: -183, density: 1.43, densityUnit: 'g/L' },
    structure: { atoms: [atom('O', o2a), atom('O', o2b)], bonds: [bond(0, 1, 2)] },
  },
  {
    id: 'n2',
    formula: 'N2',
    name: 'Азот',
    molarMass: mm([['N', 2]]),
    class: 'simple',
    stateAtSTP: 'gas',
    properties: { mp: -210, bp: -196, density: 1.25, densityUnit: 'g/L' },
    structure: { atoms: [atom('N', n2a), atom('N', n2b)], bonds: [bond(0, 1, 3)] },
  },
  {
    id: 'cl2',
    formula: 'Cl2',
    name: 'Хлор',
    molarMass: mm([['Cl', 2]]),
    class: 'simple',
    stateAtSTP: 'gas',
    properties: { mp: -101, bp: -34, density: 3.21, densityUnit: 'g/L' },
    structure: { atoms: [atom('Cl', cl2a), atom('Cl', cl2b)], bonds: [bond(0, 1, 1)] },
  },
  {
    id: 'h2o',
    formula: 'H2O',
    name: 'Вода',
    molarMass: mm([
      ['H', 2],
      ['O', 1],
    ]),
    class: 'oxide',
    stateAtSTP: 'liquid',
    properties: { mp: 0, bp: 100, density: 1.0, densityUnit: 'g/cm3' },
    structure: {
      atoms: [atom('O', [0, 0, 0]), atom('H', h2oH[0]), atom('H', h2oH[1])],
      bonds: [bond(0, 1, 1), bond(0, 2, 1)],
    },
  },
  {
    id: 'h2o2',
    formula: 'H2O2',
    name: 'Пероксид водорода',
    molarMass: mm([
      ['H', 2],
      ['O', 2],
    ]),
    stateAtSTP: 'liquid',
    properties: { mp: -0.4, bp: 150, density: 1.45, densityUnit: 'g/cm3' },
    structure: {
      atoms: [atom('H'), atom('O'), atom('O'), atom('H')],
      bonds: [bond(0, 1, 1), bond(1, 2, 1), bond(2, 3, 1)],
    },
  },
  {
    id: 'co',
    formula: 'CO',
    name: 'Монооксид углерода',
    molarMass: mm([
      ['C', 1],
      ['O', 1],
    ]),
    class: 'oxide',
    stateAtSTP: 'gas',
    properties: { mp: -205, bp: -192, density: 1.25, densityUnit: 'g/L' },
    structure: { atoms: [atom('C', coA), atom('O', coB)], bonds: [bond(0, 1, 3)] },
  },
  {
    id: 'co2',
    formula: 'CO2',
    name: 'Диоксид углерода',
    molarMass: mm([
      ['C', 1],
      ['O', 2],
    ]),
    class: 'oxide',
    stateAtSTP: 'gas',
    properties: { density: 1.98, densityUnit: 'g/L' },
    structure: {
      atoms: [atom('C', [0, 0, 0]), atom('O', [-1.16, 0, 0]), atom('O', [1.16, 0, 0])],
      bonds: [bond(0, 1, 2), bond(0, 2, 2)],
    },
  },
  {
    id: 'ch4',
    formula: 'CH4',
    name: 'Метан',
    molarMass: mm([
      ['C', 1],
      ['H', 4],
    ]),
    stateAtSTP: 'gas',
    properties: { mp: -182, bp: -162, density: 0.72, densityUnit: 'g/L' },
    structure: {
      atoms: [
        atom('C', [0, 0, 0]),
        atom('H', ch4H[0]),
        atom('H', ch4H[1]),
        atom('H', ch4H[2]),
        atom('H', ch4H[3]),
      ],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1)],
    },
  },
  {
    id: 'nh3',
    formula: 'NH3',
    name: 'Аммиак',
    molarMass: mm([
      ['N', 1],
      ['H', 3],
    ]),
    stateAtSTP: 'gas',
    properties: { mp: -78, bp: -33, density: 0.77, densityUnit: 'g/L' },
    structure: {
      atoms: [atom('N', [0, 0, 0]), atom('H', nh3H[0]), atom('H', nh3H[1]), atom('H', nh3H[2])],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1)],
    },
  },
  {
    id: 'hcl',
    formula: 'HCl',
    name: 'Хлороводород',
    molarMass: mm([
      ['H', 1],
      ['Cl', 1],
    ]),
    class: 'acid',
    stateAtSTP: 'gas',
    properties: { mp: -114, bp: -85, density: 1.63, densityUnit: 'g/L' },
    structure: { atoms: [atom('H', hclA), atom('Cl', hclB)], bonds: [bond(0, 1, 1)] },
  },
  {
    id: 'h2s',
    formula: 'H2S',
    name: 'Сероводород',
    molarMass: mm([
      ['H', 2],
      ['S', 1],
    ]),
    class: 'acid',
    stateAtSTP: 'gas',
    properties: { mp: -86, bp: -60, density: 1.54, densityUnit: 'g/L' },
    structure: {
      atoms: [atom('S', [0, 0, 0]), atom('H', h2sH[0]), atom('H', h2sH[1])],
      bonds: [bond(0, 1, 1), bond(0, 2, 1)],
    },
  },
  {
    id: 'so2',
    formula: 'SO2',
    name: 'Диоксид серы',
    molarMass: mm([
      ['S', 1],
      ['O', 2],
    ]),
    class: 'oxide',
    stateAtSTP: 'gas',
    properties: { mp: -75, bp: -10, density: 2.93, densityUnit: 'g/L' },
    structure: {
      atoms: [atom('S', [0, 0, 0]), atom('O', so2O[0]), atom('O', so2O[1])],
      bonds: [bond(0, 1, 2), bond(0, 2, 2)],
    },
  },
  {
    id: 'so3',
    formula: 'SO3',
    name: 'Триоксид серы',
    molarMass: mm([
      ['S', 1],
      ['O', 3],
    ]),
    class: 'oxide',
    stateAtSTP: 'solid',
    properties: { mp: 17, bp: 45, density: 1.92, densityUnit: 'g/cm3' },
    structure: {
      atoms: [atom('S', [0, 0, 0]), atom('O', so3O[0]), atom('O', so3O[1]), atom('O', so3O[2])],
      bonds: [bond(0, 1, 2), bond(0, 2, 2), bond(0, 3, 2)],
    },
  },
  {
    id: 'h2so4',
    formula: 'H2SO4',
    name: 'Серная кислота',
    molarMass: mm([
      ['H', 2],
      ['S', 1],
      ['O', 4],
    ]),
    class: 'acid',
    stateAtSTP: 'liquid',
    // bp опущена (P1): кипит с разложением (~337 °C).
    properties: { mp: 10, density: 1.83, densityUnit: 'g/cm3' },
    structure: {
      atoms: [atom('S'), atom('O'), atom('O'), atom('O'), atom('O'), atom('H'), atom('H')],
      bonds: [
        bond(0, 1, 2),
        bond(0, 2, 2),
        bond(0, 3, 1),
        bond(0, 4, 1),
        bond(3, 5, 1),
        bond(4, 6, 1),
      ],
    },
  },
  {
    id: 'no',
    formula: 'NO',
    name: 'Монооксид азота',
    molarMass: mm([
      ['N', 1],
      ['O', 1],
    ]),
    class: 'oxide',
    stateAtSTP: 'gas',
    properties: { mp: -164, bp: -152, density: 1.34, densityUnit: 'g/L' },
    structure: { atoms: [atom('N', noA), atom('O', noB)], bonds: [bond(0, 1, 2)] },
  },
  {
    id: 'no2',
    formula: 'NO2',
    name: 'Диоксид азота',
    molarMass: mm([
      ['N', 1],
      ['O', 2],
    ]),
    class: 'oxide',
    stateAtSTP: 'gas',
    properties: { mp: -11, bp: 21, density: 2.05, densityUnit: 'g/L' },
    structure: {
      atoms: [atom('N', [0, 0, 0]), atom('O', no2O[0]), atom('O', no2O[1])],
      bonds: [bond(0, 1, 2), bond(0, 2, 2)],
    },
  },
  {
    id: 'nacl',
    formula: 'NaCl',
    name: 'Хлорид натрия',
    molarMass: mm([
      ['Na', 1],
      ['Cl', 1],
    ]),
    class: 'salt',
    stateAtSTP: 'solid',
    properties: { mp: 801, bp: 1465, density: 2.17, densityUnit: 'g/cm3' },
    structure: { atoms: [atom('Na'), atom('Cl')], bonds: [bond(0, 1, 1, 'ionic')] },
  },
  {
    id: 'naoh',
    formula: 'NaOH',
    name: 'Гидроксид натрия',
    molarMass: mm([
      ['Na', 1],
      ['O', 1],
      ['H', 1],
    ]),
    class: 'base',
    stateAtSTP: 'solid',
    properties: { mp: 318, bp: 1388, density: 2.13, densityUnit: 'g/cm3' },
    structure: {
      atoms: [atom('Na'), atom('O'), atom('H')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(1, 2, 1)],
    },
  },
  {
    id: 'koh',
    formula: 'KOH',
    name: 'Гидроксид калия',
    molarMass: mm([
      ['K', 1],
      ['O', 1],
      ['H', 1],
    ]),
    class: 'base',
    stateAtSTP: 'solid',
    properties: { mp: 360, density: 2.04, densityUnit: 'g/cm3' },
    structure: {
      atoms: [atom('K'), atom('O'), atom('H')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(1, 2, 1)],
    },
  },
  {
    id: 'cao',
    formula: 'CaO',
    name: 'Оксид кальция',
    molarMass: mm([
      ['Ca', 1],
      ['O', 1],
    ]),
    class: 'oxide',
    stateAtSTP: 'solid',
    properties: { mp: 2572, bp: 2850, density: 3.35, densityUnit: 'g/cm3' },
    structure: { atoms: [atom('Ca'), atom('O')], bonds: [bond(0, 1, 1, 'ionic')] },
  },
  {
    id: 'caco3',
    formula: 'CaCO3',
    name: 'Карбонат кальция',
    molarMass: mm([
      ['Ca', 1],
      ['C', 1],
      ['O', 3],
    ]),
    class: 'salt',
    stateAtSTP: 'solid',
    properties: { density: 2.71, densityUnit: 'g/cm3' },
    structure: {
      atoms: [atom('Ca'), atom('C'), atom('O'), atom('O'), atom('O')],
      bonds: [
        bond(1, 2, 2),
        bond(1, 3, 1),
        bond(1, 4, 1),
        bond(0, 3, 1, 'ionic'),
        bond(0, 4, 1, 'ionic'),
      ],
    },
  },
  {
    id: 'cuo',
    formula: 'CuO',
    name: 'Оксид меди(II)',
    molarMass: mm([
      ['Cu', 1],
      ['O', 1],
    ]),
    class: 'oxide',
    stateAtSTP: 'solid',
    properties: { mp: 1326, density: 6.31, densityUnit: 'g/cm3' },
    structure: { atoms: [atom('Cu'), atom('O')], bonds: [bond(0, 1, 1, 'ionic')] },
  },
  {
    id: 'fe2o3',
    formula: 'Fe2O3',
    name: 'Оксид железа(III)',
    molarMass: mm([
      ['Fe', 2],
      ['O', 3],
    ]),
    class: 'oxide',
    stateAtSTP: 'solid',
    properties: { mp: 1565, density: 5.24, densityUnit: 'g/cm3' },
    structure: {
      atoms: [atom('Fe'), atom('Fe'), atom('O'), atom('O'), atom('O')],
      bonds: [
        bond(0, 2, 1, 'ionic'),
        bond(0, 3, 1, 'ionic'),
        bond(0, 4, 1, 'ionic'),
        bond(1, 2, 1, 'ionic'),
        bond(1, 3, 1, 'ionic'),
        bond(1, 4, 1, 'ionic'),
      ],
    },
  },
  // --- Дополнения v0.14: покрытие библиотеки реакций (п. 7.3) ---
  {
    id: 'caoh2',
    formula: 'Ca(OH)2',
    name: 'Гидроксид кальция',
    molarMass: mm([
      ['Ca', 1],
      ['O', 2],
      ['H', 2],
    ]),
    class: 'base',
    stateAtSTP: 'solid',
    properties: { density: 2.21, densityUnit: 'g/cm3' },
    structure: {
      atoms: [atom('Ca'), atom('O'), atom('H'), atom('O'), atom('H')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(1, 2, 1), bond(0, 3, 1, 'ionic'), bond(3, 4, 1)],
    },
  },
  {
    id: 'fecl2',
    formula: 'FeCl2',
    name: 'Хлорид железа(II)',
    molarMass: mm([
      ['Fe', 1],
      ['Cl', 2],
    ]),
    class: 'salt',
    stateAtSTP: 'solid',
    properties: { mp: 677, density: 3.16, densityUnit: 'g/cm3' },
    structure: {
      atoms: [atom('Fe'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(0, 2, 1, 'ionic')],
    },
  },
  {
    id: 'kcl',
    formula: 'KCl',
    name: 'Хлорид калия',
    molarMass: mm([
      ['K', 1],
      ['Cl', 1],
    ]),
    class: 'salt',
    stateAtSTP: 'solid',
    properties: { mp: 770, bp: 1420, density: 1.98, densityUnit: 'g/cm3' },
    structure: { atoms: [atom('K'), atom('Cl')], bonds: [bond(0, 1, 1, 'ionic')] },
  },
  {
    id: 'kbr',
    formula: 'KBr',
    name: 'Бромид калия',
    molarMass: mm([
      ['K', 1],
      ['Br', 1],
    ]),
    class: 'salt',
    stateAtSTP: 'solid',
    properties: { mp: 734, bp: 1435, density: 2.75, densityUnit: 'g/cm3' },
    structure: { atoms: [atom('K'), atom('Br')], bonds: [bond(0, 1, 1, 'ionic')] },
  },
  {
    id: 'br2',
    formula: 'Br2',
    name: 'Бром',
    molarMass: mm([['Br', 2]]),
    class: 'simple',
    stateAtSTP: 'liquid',
    properties: { mp: -7, bp: 59, density: 3.12, densityUnit: 'g/cm3' },
    structure: {
      atoms: [atom('Br', [-1.14, 0, 0]), atom('Br', [1.14, 0, 0])],
      bonds: [bond(0, 1, 1)],
    },
  },
  // Простые вещества в атомарной записи (реагенты стола, v0.14).
  {
    id: 'c',
    formula: 'C',
    name: 'Углерод',
    molarMass: mm([['C', 1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    properties: { density: 2.26, densityUnit: 'g/cm3' },
    structure: { atoms: [atom('C')], bonds: [] },
  },
  {
    id: 's',
    formula: 'S',
    name: 'Сера',
    molarMass: mm([['S', 1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    properties: { mp: 113, density: 2.07, densityUnit: 'g/cm3' },
    structure: { atoms: [atom('S')], bonds: [] },
  },
  {
    id: 'na',
    formula: 'Na',
    name: 'Натрий',
    molarMass: mm([['Na', 1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    properties: { mp: 98, density: 0.97, densityUnit: 'g/cm3' },
    structure: { atoms: [atom('Na')], bonds: [] },
  },
  {
    id: 'fe',
    formula: 'Fe',
    name: 'Железо',
    molarMass: mm([['Fe', 1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    properties: { mp: 1538, density: 7.87, densityUnit: 'g/cm3' },
    structure: { atoms: [atom('Fe')], bonds: [] },
  },
  // Дополнение v0.29 (SPEC.md 7.2): под элементы расширения v0.28;
  // справочной геометрии нет — эвристика с ярлыком «схематичная геометрия» (R2).
  // Простые вещества Zn, Pb — в атомарной записи для стола-реагентов (как v0.14).
  {
    id: 'zn',
    formula: 'Zn',
    name: 'Цинк',
    molarMass: mm([['Zn', 1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    properties: { mp: 420, density: 7.13, densityUnit: 'g/cm3' },
    structure: { atoms: [atom('Zn')], bonds: [] },
  },
  {
    id: 'pb',
    formula: 'Pb',
    name: 'Свинец',
    molarMass: mm([['Pb', 1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    properties: { mp: 327, density: 11.34, densityUnit: 'g/cm3' },
    structure: { atoms: [atom('Pb')], bonds: [] },
  },
  {
    id: 'zno',
    formula: 'ZnO',
    name: 'Оксид цинка',
    molarMass: mm([
      ['Zn', 1],
      ['O', 1],
    ]),
    class: 'oxide',
    stateAtSTP: 'solid',
    properties: { mp: 1975, density: 5.61, densityUnit: 'g/cm3' },
    structure: { atoms: [atom('Zn'), atom('O')], bonds: [bond(0, 1, 1, 'ionic')] },
  },
  {
    id: 'zncl2',
    formula: 'ZnCl2',
    name: 'Хлорид цинка',
    molarMass: mm([
      ['Zn', 1],
      ['Cl', 2],
    ]),
    class: 'salt',
    stateAtSTP: 'solid',
    properties: { mp: 292, bp: 732, density: 2.91, densityUnit: 'g/cm3' },
    structure: {
      atoms: [atom('Zn'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(0, 2, 1, 'ionic')],
    },
  },
  {
    id: 'pbo',
    formula: 'PbO',
    name: 'Оксид свинца(II)',
    molarMass: mm([
      ['Pb', 1],
      ['O', 1],
    ]),
    class: 'oxide',
    stateAtSTP: 'solid',
    properties: { mp: 886, density: 9.53, densityUnit: 'g/cm3' },
    structure: { atoms: [atom('Pb'), atom('O')], bonds: [bond(0, 1, 1, 'ionic')] },
  },
  // AgCl — без библиотечного пути получения: FR-39 честно недоступен (P1).
  {
    id: 'agcl',
    formula: 'AgCl',
    name: 'Хлорид серебра',
    molarMass: mm([
      ['Ag', 1],
      ['Cl', 1],
    ]),
    class: 'salt',
    stateAtSTP: 'solid',
    properties: { mp: 455, density: 5.56, densityUnit: 'g/cm3' },
    structure: { atoms: [atom('Ag'), atom('Cl')], bonds: [bond(0, 1, 1, 'ionic')] },
  },
  // --- Дополнение v0.40: вещества школьной программы (SPEC.md 7.2) ---
  // Свойств и справочной геометрии нет — схематичная геометрия (R2, P1).
  // Простые молекулярные.
  {
    id: 'f2',
    formula: 'F2',
    name: 'Фтор',
    molarMass: mm([['F', 2]]),
    class: 'simple',
    stateAtSTP: 'gas',
    structure: { atoms: [atom('F'), atom('F')], bonds: [bond(0, 1, 1)] },
  },
  {
    id: 'i2',
    formula: 'I2',
    name: 'Иод',
    molarMass: mm([['I', 2]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: { atoms: [atom('I'), atom('I')], bonds: [bond(0, 1, 1)] },
  },
  // Цепочная схема озона; резонанс не моделируется (P3).
  {
    id: 'o3',
    formula: 'O3',
    name: 'Озон',
    molarMass: mm([['O', 3]]),
    class: 'simple',
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('O'), atom('O'), atom('O')],
      bonds: [bond(0, 1, 1), bond(1, 2, 1)],
    },
  },
  // Простые атомарные (реагенты стола, как v0.14).
  {
    id: 'li',
    formula: 'Li',
    name: 'Литий',
    molarMass: mm([['Li', 1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: { atoms: [atom('Li')], bonds: [] },
  },
  {
    id: 'k',
    formula: 'K',
    name: 'Калий',
    molarMass: mm([['K', 1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: { atoms: [atom('K')], bonds: [] },
  },
  {
    id: 'mg',
    formula: 'Mg',
    name: 'Магний',
    molarMass: mm([['Mg', 1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: { atoms: [atom('Mg')], bonds: [] },
  },
  {
    id: 'ca',
    formula: 'Ca',
    name: 'Кальций',
    molarMass: mm([['Ca', 1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: { atoms: [atom('Ca')], bonds: [] },
  },
  {
    id: 'al',
    formula: 'Al',
    name: 'Алюминий',
    molarMass: mm([['Al', 1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: { atoms: [atom('Al')], bonds: [] },
  },
  {
    id: 'ba',
    formula: 'Ba',
    name: 'Барий',
    molarMass: mm([['Ba', 1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: { atoms: [atom('Ba')], bonds: [] },
  },
  {
    id: 'cu',
    formula: 'Cu',
    name: 'Медь',
    molarMass: mm([['Cu', 1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: { atoms: [atom('Cu')], bonds: [] },
  },
  {
    id: 'ag',
    formula: 'Ag',
    name: 'Серебро',
    molarMass: mm([['Ag', 1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: { atoms: [atom('Ag')], bonds: [] },
  },
  {
    id: 'si',
    formula: 'Si',
    name: 'Кремний',
    molarMass: mm([['Si', 1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: { atoms: [atom('Si')], bonds: [] },
  },
  // Оксиды.
  {
    id: 'na2o',
    formula: 'Na2O',
    name: 'Оксид натрия',
    molarMass: mm([
      ['Na', 2],
      ['O', 1],
    ]),
    class: 'oxide',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Na'), atom('Na'), atom('O')],
      bonds: [bond(0, 2, 1, 'ionic'), bond(1, 2, 1, 'ionic')],
    },
  },
  {
    id: 'k2o',
    formula: 'K2O',
    name: 'Оксид калия',
    molarMass: mm([
      ['K', 2],
      ['O', 1],
    ]),
    class: 'oxide',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('K'), atom('K'), atom('O')],
      bonds: [bond(0, 2, 1, 'ionic'), bond(1, 2, 1, 'ionic')],
    },
  },
  {
    id: 'mgo',
    formula: 'MgO',
    name: 'Оксид магния',
    molarMass: mm([
      ['Mg', 1],
      ['O', 1],
    ]),
    class: 'oxide',
    stateAtSTP: 'solid',
    structure: { atoms: [atom('Mg'), atom('O')], bonds: [bond(0, 1, 1, 'ionic')] },
  },
  {
    id: 'bao',
    formula: 'BaO',
    name: 'Оксид бария',
    molarMass: mm([
      ['Ba', 1],
      ['O', 1],
    ]),
    class: 'oxide',
    stateAtSTP: 'solid',
    structure: { atoms: [atom('Ba'), atom('O')], bonds: [bond(0, 1, 1, 'ionic')] },
  },
  {
    id: 'al2o3',
    formula: 'Al2O3',
    name: 'Оксид алюминия',
    molarMass: mm([
      ['Al', 2],
      ['O', 3],
    ]),
    class: 'oxide',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Al'), atom('Al'), atom('O'), atom('O'), atom('O')],
      bonds: [
        bond(0, 2, 1, 'ionic'),
        bond(0, 3, 1, 'ionic'),
        bond(0, 4, 1, 'ionic'),
        bond(1, 2, 1, 'ionic'),
        bond(1, 3, 1, 'ionic'),
        bond(1, 4, 1, 'ionic'),
      ],
    },
  },
  {
    id: 'feo',
    formula: 'FeO',
    name: 'Оксид железа(II)',
    molarMass: mm([
      ['Fe', 1],
      ['O', 1],
    ]),
    class: 'oxide',
    stateAtSTP: 'solid',
    structure: { atoms: [atom('Fe'), atom('O')], bonds: [bond(0, 1, 1, 'ionic')] },
  },
  // Молекулярная схема с мостиковыми O: каждый P — 5 связей (DR-2).
  {
    id: 'p2o5',
    formula: 'P2O5',
    name: 'Оксид фосфора(V)',
    molarMass: mm([
      ['P', 2],
      ['O', 5],
    ]),
    class: 'oxide',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('P'), atom('P'), atom('O'), atom('O'), atom('O'), atom('O'), atom('O')],
      bonds: [
        bond(0, 2, 2),
        bond(1, 3, 2),
        bond(0, 4, 1),
        bond(1, 4, 1),
        bond(0, 5, 1),
        bond(1, 5, 1),
        bond(0, 6, 1),
        bond(1, 6, 1),
      ],
    },
  },
  // Молекулярная схема O=Si=O; реальный SiO2 — ковалентная сеть (P1, ярлык).
  {
    id: 'sio2',
    formula: 'SiO2',
    name: 'Диоксид кремния',
    molarMass: mm([
      ['Si', 1],
      ['O', 2],
    ]),
    class: 'oxide',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Si'), atom('O'), atom('O')],
      bonds: [bond(0, 1, 2), bond(0, 2, 2)],
    },
  },
  {
    id: 'mno2',
    formula: 'MnO2',
    name: 'Диоксид марганца',
    molarMass: mm([
      ['Mn', 1],
      ['O', 2],
    ]),
    class: 'oxide',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Mn'), atom('O'), atom('O')],
      bonds: [bond(0, 1, 2), bond(0, 2, 2)],
    },
  },
  // Кислоты.
  {
    id: 'hf',
    formula: 'HF',
    name: 'Фтороводород',
    molarMass: mm([
      ['H', 1],
      ['F', 1],
    ]),
    class: 'acid',
    stateAtSTP: 'gas',
    structure: { atoms: [atom('H'), atom('F')], bonds: [bond(0, 1, 1)] },
  },
  {
    id: 'hbr',
    formula: 'HBr',
    name: 'Бромоводород',
    molarMass: mm([
      ['H', 1],
      ['Br', 1],
    ]),
    class: 'acid',
    stateAtSTP: 'gas',
    structure: { atoms: [atom('H'), atom('Br')], bonds: [bond(0, 1, 1)] },
  },
  {
    id: 'hi',
    formula: 'HI',
    name: 'Иодоводород',
    molarMass: mm([
      ['H', 1],
      ['I', 1],
    ]),
    class: 'acid',
    stateAtSTP: 'gas',
    structure: { atoms: [atom('H'), atom('I')], bonds: [bond(0, 1, 1)] },
  },
  {
    id: 'hno3',
    formula: 'HNO3',
    name: 'Азотная кислота',
    molarMass: mm([
      ['H', 1],
      ['N', 1],
      ['O', 3],
    ]),
    class: 'acid',
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('N'), atom('O'), atom('O'), atom('O'), atom('H')],
      bonds: [bond(0, 1, 2), bond(0, 2, 1), bond(0, 3, 1), bond(3, 4, 1)],
    },
  },
  // stateAtSTP опущено (P1): существует только в растворе.
  {
    id: 'h2so3',
    formula: 'H2SO3',
    name: 'Сернистая кислота',
    molarMass: mm([
      ['H', 2],
      ['S', 1],
      ['O', 3],
    ]),
    class: 'acid',
    structure: {
      atoms: [atom('S'), atom('O'), atom('O'), atom('O'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 2), bond(0, 2, 1), bond(0, 3, 1), bond(2, 4, 1), bond(3, 5, 1)],
    },
  },
  {
    id: 'h3po4',
    formula: 'H3PO4',
    name: 'Ортофосфорная кислота',
    molarMass: mm([
      ['H', 3],
      ['P', 1],
      ['O', 4],
    ]),
    class: 'acid',
    stateAtSTP: 'solid',
    structure: {
      atoms: [
        atom('P'),
        atom('O'),
        atom('O'),
        atom('O'),
        atom('O'),
        atom('H'),
        atom('H'),
        atom('H'),
      ],
      bonds: [
        bond(0, 1, 2),
        bond(0, 2, 1),
        bond(0, 3, 1),
        bond(0, 4, 1),
        bond(2, 5, 1),
        bond(3, 6, 1),
        bond(4, 7, 1),
      ],
    },
  },
  // stateAtSTP опущено (P1): неустойчива, распадается на CO2 и воду.
  {
    id: 'h2co3',
    formula: 'H2CO3',
    name: 'Угольная кислота',
    molarMass: mm([
      ['H', 2],
      ['C', 1],
      ['O', 3],
    ]),
    class: 'acid',
    structure: {
      atoms: [atom('C'), atom('O'), atom('O'), atom('O'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 2), bond(0, 2, 1), bond(0, 3, 1), bond(2, 4, 1), bond(3, 5, 1)],
    },
  },
  // Основания.
  {
    id: 'mgoh2',
    formula: 'Mg(OH)2',
    name: 'Гидроксид магния',
    molarMass: mm([
      ['Mg', 1],
      ['O', 2],
      ['H', 2],
    ]),
    class: 'base',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Mg'), atom('O'), atom('H'), atom('O'), atom('H')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(1, 2, 1), bond(0, 3, 1, 'ionic'), bond(3, 4, 1)],
    },
  },
  {
    id: 'baoh2',
    formula: 'Ba(OH)2',
    name: 'Гидроксид бария',
    molarMass: mm([
      ['Ba', 1],
      ['O', 2],
      ['H', 2],
    ]),
    class: 'base',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Ba'), atom('O'), atom('H'), atom('O'), atom('H')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(1, 2, 1), bond(0, 3, 1, 'ionic'), bond(3, 4, 1)],
    },
  },
  {
    id: 'aloh3',
    formula: 'Al(OH)3',
    name: 'Гидроксид алюминия',
    molarMass: mm([
      ['Al', 1],
      ['O', 3],
      ['H', 3],
    ]),
    class: 'base',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Al'), atom('O'), atom('O'), atom('O'), atom('H'), atom('H'), atom('H')],
      bonds: [
        bond(0, 1, 1, 'ionic'),
        bond(1, 4, 1),
        bond(0, 2, 1, 'ionic'),
        bond(2, 5, 1),
        bond(0, 3, 1, 'ionic'),
        bond(3, 6, 1),
      ],
    },
  },
  {
    id: 'cuoh2',
    formula: 'Cu(OH)2',
    name: 'Гидроксид меди(II)',
    molarMass: mm([
      ['Cu', 1],
      ['O', 2],
      ['H', 2],
    ]),
    class: 'base',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Cu'), atom('O'), atom('H'), atom('O'), atom('H')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(1, 2, 1), bond(0, 3, 1, 'ionic'), bond(3, 4, 1)],
    },
  },
  {
    id: 'znoh2',
    formula: 'Zn(OH)2',
    name: 'Гидроксид цинка',
    molarMass: mm([
      ['Zn', 1],
      ['O', 2],
      ['H', 2],
    ]),
    class: 'base',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Zn'), atom('O'), atom('H'), atom('O'), atom('H')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(1, 2, 1), bond(0, 3, 1, 'ionic'), bond(3, 4, 1)],
    },
  },
  {
    id: 'feoh2',
    formula: 'Fe(OH)2',
    name: 'Гидроксид железа(II)',
    molarMass: mm([
      ['Fe', 1],
      ['O', 2],
      ['H', 2],
    ]),
    class: 'base',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Fe'), atom('O'), atom('H'), atom('O'), atom('H')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(1, 2, 1), bond(0, 3, 1, 'ionic'), bond(3, 4, 1)],
    },
  },
  {
    id: 'feoh3',
    formula: 'Fe(OH)3',
    name: 'Гидроксид железа(III)',
    molarMass: mm([
      ['Fe', 1],
      ['O', 3],
      ['H', 3],
    ]),
    class: 'base',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Fe'), atom('O'), atom('O'), atom('O'), atom('H'), atom('H'), atom('H')],
      bonds: [
        bond(0, 1, 1, 'ionic'),
        bond(1, 4, 1),
        bond(0, 2, 1, 'ionic'),
        bond(2, 5, 1),
        bond(0, 3, 1, 'ionic'),
        bond(3, 6, 1),
      ],
    },
  },
  // Соли — хлориды, иодиды, сульфиды, перманганат.
  {
    id: 'cacl2',
    formula: 'CaCl2',
    name: 'Хлорид кальция',
    molarMass: mm([
      ['Ca', 1],
      ['Cl', 2],
    ]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Ca'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(0, 2, 1, 'ionic')],
    },
  },
  {
    id: 'mgcl2',
    formula: 'MgCl2',
    name: 'Хлорид магния',
    molarMass: mm([
      ['Mg', 1],
      ['Cl', 2],
    ]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Mg'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(0, 2, 1, 'ionic')],
    },
  },
  {
    id: 'bacl2',
    formula: 'BaCl2',
    name: 'Хлорид бария',
    molarMass: mm([
      ['Ba', 1],
      ['Cl', 2],
    ]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Ba'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(0, 2, 1, 'ionic')],
    },
  },
  {
    id: 'alcl3',
    formula: 'AlCl3',
    name: 'Хлорид алюминия',
    molarMass: mm([
      ['Al', 1],
      ['Cl', 3],
    ]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Al'), atom('Cl'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(0, 2, 1, 'ionic'), bond(0, 3, 1, 'ionic')],
    },
  },
  {
    id: 'fecl3',
    formula: 'FeCl3',
    name: 'Хлорид железа(III)',
    molarMass: mm([
      ['Fe', 1],
      ['Cl', 3],
    ]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Fe'), atom('Cl'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(0, 2, 1, 'ionic'), bond(0, 3, 1, 'ionic')],
    },
  },
  {
    id: 'cucl2',
    formula: 'CuCl2',
    name: 'Хлорид меди(II)',
    molarMass: mm([
      ['Cu', 1],
      ['Cl', 2],
    ]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Cu'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(0, 2, 1, 'ionic')],
    },
  },
  {
    id: 'ki',
    formula: 'KI',
    name: 'Иодид калия',
    molarMass: mm([
      ['K', 1],
      ['I', 1],
    ]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: { atoms: [atom('K'), atom('I')], bonds: [bond(0, 1, 1, 'ionic')] },
  },
  {
    id: 'fes',
    formula: 'FeS',
    name: 'Сульфид железа(II)',
    molarMass: mm([
      ['Fe', 1],
      ['S', 1],
    ]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: { atoms: [atom('Fe'), atom('S')], bonds: [bond(0, 1, 1, 'ionic')] },
  },
  // Mn — 7 связей (3 двойных + 1 одинарная, DR-2); K — ионная к одиночной O.
  {
    id: 'kmno4',
    formula: 'KMnO4',
    name: 'Перманганат калия',
    molarMass: mm([
      ['K', 1],
      ['Mn', 1],
      ['O', 4],
    ]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('K'), atom('Mn'), atom('O'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(1, 2, 2), bond(1, 3, 2), bond(1, 4, 2), bond(1, 5, 1), bond(0, 5, 1, 'ionic')],
    },
  },
  // Сульфаты: S — 6 связей (2 двойных + 2 одинарных, DR-2).
  {
    id: 'na2so4',
    formula: 'Na2SO4',
    name: 'Сульфат натрия',
    molarMass: mm([
      ['Na', 2],
      ['S', 1],
      ['O', 4],
    ]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Na'), atom('Na'), atom('S'), atom('O'), atom('O'), atom('O'), atom('O')],
      bonds: [
        bond(2, 3, 2),
        bond(2, 4, 2),
        bond(2, 5, 1),
        bond(2, 6, 1),
        bond(0, 5, 1, 'ionic'),
        bond(1, 6, 1, 'ionic'),
      ],
    },
  },
  {
    id: 'k2so4',
    formula: 'K2SO4',
    name: 'Сульфат калия',
    molarMass: mm([
      ['K', 2],
      ['S', 1],
      ['O', 4],
    ]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('K'), atom('K'), atom('S'), atom('O'), atom('O'), atom('O'), atom('O')],
      bonds: [
        bond(2, 3, 2),
        bond(2, 4, 2),
        bond(2, 5, 1),
        bond(2, 6, 1),
        bond(0, 5, 1, 'ionic'),
        bond(1, 6, 1, 'ionic'),
      ],
    },
  },
  {
    id: 'caso4',
    formula: 'CaSO4',
    name: 'Сульфат кальция',
    molarMass: mm([
      ['Ca', 1],
      ['S', 1],
      ['O', 4],
    ]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Ca'), atom('S'), atom('O'), atom('O'), atom('O'), atom('O')],
      bonds: [
        bond(1, 2, 2),
        bond(1, 3, 2),
        bond(1, 4, 1),
        bond(1, 5, 1),
        bond(0, 4, 1, 'ionic'),
        bond(0, 5, 1, 'ionic'),
      ],
    },
  },
  {
    id: 'baso4',
    formula: 'BaSO4',
    name: 'Сульфат бария',
    molarMass: mm([
      ['Ba', 1],
      ['S', 1],
      ['O', 4],
    ]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Ba'), atom('S'), atom('O'), atom('O'), atom('O'), atom('O')],
      bonds: [
        bond(1, 2, 2),
        bond(1, 3, 2),
        bond(1, 4, 1),
        bond(1, 5, 1),
        bond(0, 4, 1, 'ionic'),
        bond(0, 5, 1, 'ionic'),
      ],
    },
  },
  {
    id: 'cuso4',
    formula: 'CuSO4',
    name: 'Сульфат меди(II)',
    molarMass: mm([
      ['Cu', 1],
      ['S', 1],
      ['O', 4],
    ]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Cu'), atom('S'), atom('O'), atom('O'), atom('O'), atom('O')],
      bonds: [
        bond(1, 2, 2),
        bond(1, 3, 2),
        bond(1, 4, 1),
        bond(1, 5, 1),
        bond(0, 4, 1, 'ionic'),
        bond(0, 5, 1, 'ionic'),
      ],
    },
  },
  {
    id: 'feso4',
    formula: 'FeSO4',
    name: 'Сульфат железа(II)',
    molarMass: mm([
      ['Fe', 1],
      ['S', 1],
      ['O', 4],
    ]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Fe'), atom('S'), atom('O'), atom('O'), atom('O'), atom('O')],
      bonds: [
        bond(1, 2, 2),
        bond(1, 3, 2),
        bond(1, 4, 1),
        bond(1, 5, 1),
        bond(0, 4, 1, 'ionic'),
        bond(0, 5, 1, 'ionic'),
      ],
    },
  },
  {
    id: 'znso4',
    formula: 'ZnSO4',
    name: 'Сульфат цинка',
    molarMass: mm([
      ['Zn', 1],
      ['S', 1],
      ['O', 4],
    ]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Zn'), atom('S'), atom('O'), atom('O'), atom('O'), atom('O')],
      bonds: [
        bond(1, 2, 2),
        bond(1, 3, 2),
        bond(1, 4, 1),
        bond(1, 5, 1),
        bond(0, 4, 1, 'ionic'),
        bond(0, 5, 1, 'ionic'),
      ],
    },
  },
  {
    id: 'mgso4',
    formula: 'MgSO4',
    name: 'Сульфат магния',
    molarMass: mm([
      ['Mg', 1],
      ['S', 1],
      ['O', 4],
    ]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Mg'), atom('S'), atom('O'), atom('O'), atom('O'), atom('O')],
      bonds: [
        bond(1, 2, 2),
        bond(1, 3, 2),
        bond(1, 4, 1),
        bond(1, 5, 1),
        bond(0, 4, 1, 'ionic'),
        bond(0, 5, 1, 'ionic'),
      ],
    },
  },
  // Нитраты: N — 4 связи (двойная + 2 одинарных, DR-2).
  {
    id: 'nano3',
    formula: 'NaNO3',
    name: 'Нитрат натрия',
    molarMass: mm([
      ['Na', 1],
      ['N', 1],
      ['O', 3],
    ]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Na'), atom('N'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(1, 2, 2), bond(1, 3, 1), bond(1, 4, 1), bond(0, 3, 1, 'ionic')],
    },
  },
  {
    id: 'kno3',
    formula: 'KNO3',
    name: 'Нитрат калия',
    molarMass: mm([
      ['K', 1],
      ['N', 1],
      ['O', 3],
    ]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('K'), atom('N'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(1, 2, 2), bond(1, 3, 1), bond(1, 4, 1), bond(0, 3, 1, 'ionic')],
    },
  },
  {
    id: 'agno3',
    formula: 'AgNO3',
    name: 'Нитрат серебра',
    molarMass: mm([
      ['Ag', 1],
      ['N', 1],
      ['O', 3],
    ]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Ag'), atom('N'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(1, 2, 2), bond(1, 3, 1), bond(1, 4, 1), bond(0, 3, 1, 'ionic')],
    },
  },
  // Карбонаты.
  {
    id: 'na2co3',
    formula: 'Na2CO3',
    name: 'Карбонат натрия',
    molarMass: mm([
      ['Na', 2],
      ['C', 1],
      ['O', 3],
    ]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Na'), atom('Na'), atom('C'), atom('O'), atom('O'), atom('O')],
      bonds: [
        bond(2, 3, 2),
        bond(2, 4, 1),
        bond(2, 5, 1),
        bond(0, 4, 1, 'ionic'),
        bond(1, 5, 1, 'ionic'),
      ],
    },
  },
  {
    id: 'k2co3',
    formula: 'K2CO3',
    name: 'Карбонат калия',
    molarMass: mm([
      ['K', 2],
      ['C', 1],
      ['O', 3],
    ]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('K'), atom('K'), atom('C'), atom('O'), atom('O'), atom('O')],
      bonds: [
        bond(2, 3, 2),
        bond(2, 4, 1),
        bond(2, 5, 1),
        bond(0, 4, 1, 'ionic'),
        bond(1, 5, 1, 'ionic'),
      ],
    },
  },
  {
    id: 'nahco3',
    formula: 'NaHCO3',
    name: 'Гидрокарбонат натрия',
    molarMass: mm([
      ['Na', 1],
      ['H', 1],
      ['C', 1],
      ['O', 3],
    ]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Na'), atom('C'), atom('O'), atom('O'), atom('O'), atom('H')],
      bonds: [bond(1, 2, 2), bond(1, 3, 1), bond(1, 4, 1), bond(4, 5, 1), bond(0, 3, 1, 'ionic')],
    },
  },
  // Органика (обзорный ациклический набор, v0.40; класс не задан — P1).
  {
    id: 'c2h6',
    formula: 'C2H6',
    name: 'Этан',
    molarMass: mm([
      ['C', 2],
      ['H', 6],
    ]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [
        atom('C'),
        atom('C'),
        atom('H'),
        atom('H'),
        atom('H'),
        atom('H'),
        atom('H'),
        atom('H'),
      ],
      bonds: [
        bond(0, 1, 1),
        bond(0, 2, 1),
        bond(0, 3, 1),
        bond(0, 4, 1),
        bond(1, 5, 1),
        bond(1, 6, 1),
        bond(1, 7, 1),
      ],
    },
  },
  {
    id: 'c2h4',
    formula: 'C2H4',
    name: 'Этен',
    molarMass: mm([
      ['C', 2],
      ['H', 4],
    ]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('C'), atom('C'), atom('H'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 2), bond(0, 2, 1), bond(0, 3, 1), bond(1, 4, 1), bond(1, 5, 1)],
    },
  },
  {
    id: 'c2h2',
    formula: 'C2H2',
    name: 'Этин',
    molarMass: mm([
      ['C', 2],
      ['H', 2],
    ]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('C'), atom('C'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 3), bond(0, 2, 1), bond(1, 3, 1)],
    },
  },
  {
    id: 'ch3oh',
    formula: 'CH3OH',
    name: 'Метанол',
    molarMass: mm([
      ['C', 1],
      ['H', 4],
      ['O', 1],
    ]),
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('C'), atom('O'), atom('H'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1), bond(1, 5, 1)],
    },
  },
  {
    id: 'c2h5oh',
    formula: 'C2H5OH',
    name: 'Этанол',
    molarMass: mm([
      ['C', 2],
      ['H', 6],
      ['O', 1],
    ]),
    stateAtSTP: 'liquid',
    structure: {
      atoms: [
        atom('C'),
        atom('C'),
        atom('O'),
        atom('H'),
        atom('H'),
        atom('H'),
        atom('H'),
        atom('H'),
        atom('H'),
      ],
      bonds: [
        bond(0, 1, 1),
        bond(1, 2, 1),
        bond(0, 3, 1),
        bond(0, 4, 1),
        bond(0, 5, 1),
        bond(1, 6, 1),
        bond(1, 7, 1),
        bond(2, 8, 1),
      ],
    },
  },
  {
    id: 'ch2o',
    formula: 'CH2O',
    name: 'Формальдегид',
    molarMass: mm([
      ['C', 1],
      ['H', 2],
      ['O', 1],
    ]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('C'), atom('O'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 2), bond(0, 2, 1), bond(0, 3, 1)],
    },
  },
  {
    id: 'hcooh',
    formula: 'HCOOH',
    name: 'Муравьиная кислота',
    molarMass: mm([
      ['H', 2],
      ['C', 1],
      ['O', 2],
    ]),
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('H'), atom('C'), atom('O'), atom('O'), atom('H')],
      bonds: [bond(0, 1, 1), bond(1, 2, 2), bond(1, 3, 1), bond(3, 4, 1)],
    },
  },
  {
    id: 'ch3cooh',
    formula: 'CH3COOH',
    name: 'Уксусная кислота',
    molarMass: mm([
      ['C', 2],
      ['H', 4],
      ['O', 2],
    ]),
    stateAtSTP: 'liquid',
    structure: {
      atoms: [
        atom('C'),
        atom('C'),
        atom('O'),
        atom('O'),
        atom('H'),
        atom('H'),
        atom('H'),
        atom('H'),
      ],
      bonds: [
        bond(0, 1, 1),
        bond(1, 2, 2),
        bond(1, 3, 1),
        bond(0, 4, 1),
        bond(0, 5, 1),
        bond(0, 6, 1),
        bond(3, 7, 1),
      ],
    },
  },
];

/**
 * Каталог веществ: displayFormula заполнена канонической школьной записью (FR-6, v0.26).
 * Свойства: кураторские из SEEDS; при их отсутствии — fallback на снапшот
 * PubChem с пометкой источника (v0.41, P1; фильтры типа 2 — в генераторе).
 */
export const SUBSTANCES: Substance[] = [
  ...SEEDS.map((seed) => {
    const facts = SUBSTANCE_FACTS[seed.id];
    const properties = seed.properties ?? facts?.properties;
    return {
      ...seed,
      displayFormula: seed.displayFormula ?? seed.formula,
      ...(properties ? { properties } : {}),
      ...(properties && !seed.properties ? { propertiesSource: 'pubchem' as const } : {}),
    };
  }),
  // TR-8 (v0.66): кандидаты из заданий, свёрнутые с PubChem; unverified — «на сверке» (P1).
  ...SUBSTANCE_CANDIDATES,
];

export function getSubstance(id: string): Substance {
  const substance = SUBSTANCES.find((s) => s.id === id);
  if (!substance) throw new Error(`Неизвестное вещество: ${id}`);
  return substance;
}
