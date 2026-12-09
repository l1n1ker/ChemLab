// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

/**
 * СГЕНЕРИРОВАНО tools/buildSubstances.mjs — не редактировать вручную (TR-7).
 * Факты веществ из снапшотов PubChem (public domain): CID, совпадение
 * топологии, 3D-координаты конформера в порядке атомов структуры каталога.
 */
export interface SubstanceFacts {
  cid: number;
  topologyMatch: boolean;
  /** 3D-конформер PubChem в порядке атомов structure каталога (только если есть 3D-запись). */
  coords?: [number, number, number][];
  /** Свойства из PUG View (mp/bp — °C); не подменяют кураторские значения каталога. */
  properties?: { mp?: number; bp?: number; density?: number; densityUnit?: 'g/cm3' | 'g/L' };
}

export const SUBSTANCE_FACTS: Record<string, SubstanceFacts> = {
  h2: {
    cid: 783,
    topologyMatch: true,
    properties: { bp: -259.16, density: 0.082, densityUnit: 'g/L' },
  },
  o2: {
    cid: 977,
    topologyMatch: true,
    coords: [
      [-0.616, 0, 0],
      [0.616, 0, 0],
    ],
    properties: { mp: -218.4, bp: -182.96, density: 1.429, densityUnit: 'g/L' },
  },
  n2: {
    cid: 947,
    topologyMatch: true,
    coords: [
      [-0.556, 0, 0],
      [0.556, 0, 0],
    ],
    properties: { mp: -210.01, bp: -195.79, density: 1.251, densityUnit: 'g/L' },
  },
  cl2: {
    cid: 24526,
    topologyMatch: true,
    coords: [
      [-1.0061, 0, 0],
      [1.0061, 0, 0],
    ],
    properties: { mp: -101.5, bp: -34.04, density: 2.898, densityUnit: 'g/L' },
  },
  br2: {
    cid: 24408,
    topologyMatch: true,
    coords: [
      [-1.146, 0, 0],
      [1.146, 0, 0],
    ],
    properties: { mp: -7.2, bp: 58.8 },
  },
  h2o: {
    cid: 962,
    topologyMatch: true,
    coords: [
      [0, 0, 0],
      [0.2774, 0.8929, 0.2544],
      [0.6068, -0.2383, -0.7169],
    ],
    properties: { mp: 0, bp: 99.974, density: 0.995, densityUnit: 'g/cm3' },
  },
  h2o2: {
    cid: 784,
    topologyMatch: true,
    coords: [
      [0.8233, -0.7, -0.6676],
      [0.7247, 0, 0],
      [-0.7247, 0, 0],
      [-0.8233, -0.6175, 0.7446],
    ],
    properties: { mp: -0.43, bp: 150.2, density: 1.44, densityUnit: 'g/cm3' },
  },
  co: {
    cid: 281,
    topologyMatch: true,
    coords: [
      [-0.5285, 0, 0],
      [0.5285, 0, 0],
    ],
    properties: { mp: -205.02, bp: -191.5, density: 1.25, densityUnit: 'g/L' },
  },
  co2: {
    cid: 280,
    topologyMatch: true,
    coords: [
      [0, 0, 0],
      [-1.197, 0, 0],
      [1.197, 0, 0],
    ],
    properties: { bp: -78.464, density: 1.976, densityUnit: 'g/L' },
  },
  ch4: {
    cid: 297,
    topologyMatch: true,
    coords: [
      [0, 0, 0],
      [0.5541, 0.7996, 0.4965],
      [0.6833, -0.8134, -0.2536],
      [-0.7782, -0.3735, 0.6692],
      [-0.4593, 0.3874, -0.9121],
    ],
    properties: { mp: -182.566, bp: -161.5 },
  },
  nh3: {
    cid: 222,
    topologyMatch: true,
    coords: [
      [0, 0, 0],
      [-0.4417, 0.2906, 0.8711],
      [0.7256, 0.6896, -0.1907],
      [0.4875, -0.8701, 0.2089],
    ],
    properties: { mp: -77.7, bp: -33.35, density: 0.696, densityUnit: 'g/L' },
  },
  hcl: {
    cid: 313,
    topologyMatch: true,
    coords: [
      [0.6058, -0.2053, -1.1384],
      [0, 0, 0],
    ],
    properties: { mp: -114.22, bp: -85.05, density: 1.639, densityUnit: 'g/L' },
  },
  h2s: {
    cid: 402,
    topologyMatch: true,
    coords: [
      [0, 0, 0],
      [0.4855, 1.2232, 0.2576],
      [0.8868, -0.2325, -0.9787],
    ],
    properties: { mp: -85.49, bp: -60.33, density: 1.5392, densityUnit: 'g/L' },
  },
  so2: {
    cid: 1119,
    topologyMatch: true,
    coords: [
      [0, -0.5774, 0],
      [1.3091, 0.2887, 0],
      [-1.3091, 0.2887, 0],
    ],
    properties: { mp: -75.5, bp: -10, density: 2.619, densityUnit: 'g/L' },
  },
  so3: {
    cid: 24682,
    topologyMatch: true,
    coords: [
      [0, 0, -0.0003],
      [-0.6552, -1.2949, 0.0001],
      [-0.7939, 1.2148, 0.0001],
      [1.4491, 0.0801, 0.0001],
    ],
    properties: { bp: 44.8, density: 0.63, densityUnit: 'g/cm3' },
  },
  h2so4: {
    cid: 1118,
    topologyMatch: true,
    coords: [
      [0.0002, -0.0002, -0.1181],
      [1.2744, 0.0355, 0.8975],
      [-1.2765, -0.0326, 0.8949],
      [-0.0336, 1.2577, -0.8391],
      [0.0354, -1.2604, -0.8351],
      [1.2111, 0.6912, 1.6312],
      [-1.2148, -0.6859, 1.6307],
    ],
    properties: { mp: 10.31, bp: 337, density: 1.8302, densityUnit: 'g/cm3' },
  },
  no: { cid: 145068, topologyMatch: true, properties: { mp: -163.6, bp: -151.74 } },
  no2: {
    cid: 3032552,
    topologyMatch: true,
    properties: { mp: -9.3, bp: 21.15, density: 3.3, densityUnit: 'g/L' },
  },
  nacl: {
    cid: 5234,
    topologyMatch: true,
    properties: { mp: 800.7, bp: 1465, density: 1.549, densityUnit: 'g/cm3' },
  },
  naoh: {
    cid: 14798,
    topologyMatch: true,
    properties: { mp: 323, bp: 1388, density: 2.13, densityUnit: 'g/cm3' },
  },
  koh: {
    cid: 14797,
    topologyMatch: true,
    properties: { mp: 360, bp: 1327, density: 2.044, densityUnit: 'g/cm3' },
  },
  cao: {
    cid: 14778,
    topologyMatch: true,
    properties: { mp: 2613, bp: 2850, density: 3.34, densityUnit: 'g/cm3' },
  },
  caco3: { cid: 10112, topologyMatch: true },
  cuo: { cid: 164827, topologyMatch: false, properties: { bp: 1026 } },
  fe2o3: { cid: 14833, topologyMatch: true, properties: { mp: 1565 } },
  caoh2: { cid: 6093208, topologyMatch: true, properties: { density: 2.2, densityUnit: 'g/cm3' } },
  fecl2: { cid: 24458, topologyMatch: true, properties: { mp: 674, bp: 1023 } },
  kcl: {
    cid: 4873,
    topologyMatch: true,
    properties: { mp: 771, bp: 1500, density: 1.988, densityUnit: 'g/cm3' },
  },
  kbr: {
    cid: 253877,
    topologyMatch: true,
    properties: { mp: 730, bp: 1435, density: 2.74, densityUnit: 'g/cm3' },
  },
  c: {
    cid: 5462310,
    topologyMatch: true,
    properties: { mp: 3500, bp: 3642, density: 0.45, densityUnit: 'g/cm3' },
  },
  s: {
    cid: 5362487,
    topologyMatch: true,
    properties: { mp: 95.3, bp: 444.61, density: 2.07, densityUnit: 'g/cm3' },
  },
  na: {
    cid: 5360545,
    topologyMatch: true,
    properties: { mp: 97.82, bp: 881.4, density: 0.968, densityUnit: 'g/cm3' },
  },
  fe: {
    cid: 23925,
    topologyMatch: true,
    properties: { mp: 1538, bp: 2861, density: 7.87, densityUnit: 'g/cm3' },
  },
  zn: {
    cid: 23994,
    topologyMatch: true,
    properties: { mp: 419.53, bp: 907, density: 7.133, densityUnit: 'g/cm3' },
  },
  pb: { cid: 5352425, topologyMatch: true, properties: { mp: 327.5, bp: 1740 } },
  zno: {
    cid: 3007857,
    topologyMatch: false,
    properties: { mp: 1974, density: 5.6, densityUnit: 'g/cm3' },
  },
  zncl2: { cid: 5727, topologyMatch: true, properties: { mp: 290, bp: 732 } },
  pbo: {
    cid: 14827,
    topologyMatch: true,
    properties: { mp: 887, bp: 1472, density: 9.64, densityUnit: 'g/cm3' },
  },
  agcl: { cid: 24561, topologyMatch: true, properties: { mp: 455, bp: 1547 } },
  f2: {
    cid: 24524,
    topologyMatch: true,
    properties: { mp: -219.67, bp: -188.13, density: 1.667, densityUnit: 'g/L' },
  },
  i2: {
    cid: 807,
    topologyMatch: true,
    coords: [
      [-1.326, 0, 0],
      [1.326, 0, 0],
    ],
    properties: { mp: 113.7, bp: 184.4, density: 11.27, densityUnit: 'g/L' },
  },
  o3: {
    cid: 24823,
    topologyMatch: true,
    coords: [
      [-0.095, -0.4943, 0],
      [1.1489, 0.2152, 0],
      [-1.054, 0.2791, 0],
    ],
    properties: { bp: -111.9 },
  },
  li: {
    cid: 3028194,
    topologyMatch: true,
    properties: { mp: 180.5, bp: 1336, density: 0.534, densityUnit: 'g/cm3' },
  },
  k: { cid: 5462222, topologyMatch: true, properties: { mp: 63.5, bp: 759 } },
  mg: { cid: 5462224, topologyMatch: true, properties: { mp: 651, bp: 1100 } },
  ca: { cid: 5460341, topologyMatch: true, properties: { mp: 839, bp: 1484 } },
  al: { cid: 5359268, topologyMatch: true, properties: { mp: 660, bp: 2327 } },
  ba: {
    cid: 5355457,
    topologyMatch: true,
    properties: { mp: 727, bp: 1897, density: 3.62, densityUnit: 'g/cm3' },
  },
  cu: { cid: 23978, topologyMatch: true, properties: { mp: 1083, bp: 2595 } },
  ag: { cid: 23954, topologyMatch: true, properties: { mp: 960.5, bp: 2000 } },
  si: {
    cid: 5461123,
    topologyMatch: true,
    properties: { mp: 1410, bp: 2355, density: 2.33, densityUnit: 'g/cm3' },
  },
  na2o: { cid: 73971, topologyMatch: true, properties: { mp: 1275 } },
  k2o: { cid: 9989219, topologyMatch: true },
  mgo: {
    cid: 14792,
    topologyMatch: true,
    properties: { mp: 2825, bp: 3600, density: 3.6, densityUnit: 'g/cm3' },
  },
  bao: { cid: 62392, topologyMatch: true, properties: { mp: 1923, bp: 2000 } },
  al2o3: {
    cid: 9989226,
    topologyMatch: true,
    properties: { mp: 2030, bp: 2977, density: 3.97, densityUnit: 'g/cm3' },
  },
  feo: {
    cid: 449809,
    topologyMatch: false,
    properties: { mp: 1377, density: 6, densityUnit: 'g/cm3' },
  },
  sio2: {
    cid: 24261,
    topologyMatch: true,
    coords: [
      [0, -0.5548, 0],
      [1.2172, 0.2774, 0],
      [-1.2171, 0.2774, 0],
    ],
    properties: { mp: 1710, bp: 2230 },
  },
  mno2: { cid: 14801, topologyMatch: true },
  hf: {
    cid: 14917,
    topologyMatch: true,
    coords: [
      [0.4358, -0.1477, -0.8188],
      [0, 0, 0],
    ],
    properties: { mp: -83.57, bp: 19.51 },
  },
  hbr: {
    cid: 260,
    topologyMatch: true,
    coords: [
      [0.6731, -0.2281, -1.2649],
      [0, 0, 0],
    ],
    properties: { mp: -86.8, bp: -66.38, density: 3.307, densityUnit: 'g/L' },
  },
  hi: {
    cid: 24841,
    topologyMatch: true,
    coords: [
      [0.7665, -0.2597, -1.4401],
      [0, 0, 0],
    ],
    properties: { mp: -50.8, bp: -35.1, density: 5.66, densityUnit: 'g/L' },
  },
  hno3: {
    cid: 944,
    topologyMatch: true,
    coords: [
      [0.0034, 0.0956, -0.0004],
      [-0.0416, -1.3017, 0.0001],
      [-1.1005, 0.6377, 0.0001],
      [1.1387, 0.5685, 0.0001],
      [0.9095, -1.5016, 0.0002],
    ],
    properties: { mp: -41.6, bp: 83, density: 1.5129, densityUnit: 'g/cm3' },
  },
  h2so3: {
    cid: 1100,
    topologyMatch: true,
    coords: [
      [-0.0897, -0.0002, 0.4756],
      [0.7641, -1.2121, -0.1456],
      [0.7618, 1.2135, -0.1456],
      [-1.4361, -0.0012, -0.1844],
      [0.1747, -1.9724, -0.3619],
      [0.1709, 1.9727, -0.3616],
    ],
  },
  h3po4: {
    cid: 1004,
    topologyMatch: true,
    coords: [
      [0.0936, -0.0002, -0.0071],
      [-0.6464, -0.865, -1.1531],
      [-0.5406, -0.5569, 1.3712],
      [-0.4998, 1.4936, -0.159],
      [1.5932, -0.0714, -0.052],
      [-1.6269, -0.8815, -1.1776],
      [-1.5153, -0.5509, 1.482],
      [-0.1382, 2.0806, -0.8567],
    ],
    properties: { mp: 42.4, bp: 407 },
  },
  h2co3: {
    cid: 767,
    topologyMatch: true,
    coords: [
      [0.0847, 0, -0.0001],
      [-0.6954, -1.1061, 0],
      [-0.6949, 1.1064, 0],
      [1.3055, -0.0003, 0.0001],
      [-0.1635, -1.9304, 0.0001],
      [-0.1627, 1.9305, 0.0001],
    ],
    properties: { mp: 720 },
  },
  mgoh2: {
    cid: 73981,
    topologyMatch: true,
    properties: { mp: 350, density: 2.36, densityUnit: 'g/cm3' },
  },
  baoh2: { cid: 6093286, topologyMatch: true, properties: { mp: 408 } },
  aloh3: {
    cid: 10176082,
    topologyMatch: true,
    properties: { mp: 300, density: 2.42, densityUnit: 'g/cm3' },
  },
  cuoh2: { cid: 164826, topologyMatch: true },
  znoh2: { cid: 9812759, topologyMatch: true },
  feoh2: { cid: 10129897, topologyMatch: true },
  feoh3: { cid: 73964, topologyMatch: true, properties: { mp: 500 } },
  cacl2: {
    cid: 5284359,
    topologyMatch: true,
    properties: { mp: 775, bp: 1935, density: 2.15, densityUnit: 'g/cm3' },
  },
  mgcl2: { cid: 5360315, topologyMatch: true, properties: { mp: 712, bp: 1412 } },
  bacl2: {
    cid: 25204,
    topologyMatch: true,
    properties: { mp: 961, bp: 1560, density: 3.9, densityUnit: 'g/cm3' },
  },
  alcl3: { cid: 24012, topologyMatch: true, properties: { bp: 182.7 } },
  fecl3: { cid: 24380, topologyMatch: true, properties: { mp: 300, bp: 316 } },
  cucl2: { cid: 24014, topologyMatch: true, properties: { mp: 630, bp: 993 } },
  ki: {
    cid: 4875,
    topologyMatch: true,
    properties: { mp: 681, bp: 1323, density: 3.12, densityUnit: 'g/cm3' },
  },
  fes: { cid: 14828, topologyMatch: true, properties: { mp: 1194 } },
  kmno4: { cid: 516875, topologyMatch: true, properties: { density: 2.7, densityUnit: 'g/cm3' } },
  na2so4: { cid: 24436, topologyMatch: true, properties: { mp: 884 } },
  k2so4: { cid: 24507, topologyMatch: true, properties: { mp: 1067, bp: 1689 } },
  caso4: { cid: 24497, topologyMatch: true, properties: { mp: 1450 } },
  baso4: {
    cid: 24414,
    topologyMatch: true,
    properties: { mp: 1580, density: 4.49, densityUnit: 'g/cm3' },
  },
  cuso4: { cid: 24462, topologyMatch: true, properties: { mp: 590, bp: 650 } },
  feso4: {
    cid: 24393,
    topologyMatch: true,
    properties: { mp: 64, bp: 300, density: 3.56, densityUnit: 'g/cm3' },
  },
  znso4: {
    cid: 24424,
    topologyMatch: true,
    properties: { mp: 680, density: 3.8, densityUnit: 'g/cm3' },
  },
  mgso4: {
    cid: 24083,
    topologyMatch: true,
    properties: { mp: 1124, density: 2.66, densityUnit: 'g/cm3' },
  },
  nano3: { cid: 24268, topologyMatch: true, properties: { mp: 308, bp: 380 } },
  kno3: { cid: 24434, topologyMatch: true, properties: { mp: 337, bp: 400 } },
  agno3: { cid: 24470, topologyMatch: true, properties: { mp: 212, bp: 440 } },
  na2co3: {
    cid: 10340,
    topologyMatch: true,
    properties: { mp: 856, density: 2.54, densityUnit: 'g/cm3' },
  },
  k2co3: {
    cid: 11430,
    topologyMatch: true,
    properties: { mp: 899, density: 2.29, densityUnit: 'g/cm3' },
  },
  nahco3: {
    cid: 516892,
    topologyMatch: true,
    properties: { mp: 50, density: 2.2, densityUnit: 'g/cm3' },
  },
  c2h6: {
    cid: 6324,
    topologyMatch: true,
    coords: [
      [-0.756, 0, 0],
      [0.756, 0, 0],
      [-1.1404, 0.6586, 0.7845],
      [-1.1404, 0.3501, -0.9626],
      [-1.1405, -1.0087, 0.1781],
      [1.1404, -0.3501, 0.9626],
      [1.1405, 1.0087, -0.1781],
      [1.1404, -0.6586, -0.7845],
    ],
    properties: { mp: -182.794, bp: -88.6, density: 1.3562, densityUnit: 'g/L' },
  },
  c2h4: {
    cid: 6325,
    topologyMatch: true,
    coords: [
      [-0.6672, 0, 0],
      [0.6672, 0, 0],
      [-1.2213, -0.929, 0.0708],
      [-1.2212, 0.929, -0.0708],
      [1.2213, 0.929, -0.0708],
      [1.2213, -0.929, 0.0708],
    ],
    properties: { mp: -169.18, bp: -103.8 },
  },
  c2h2: {
    cid: 6326,
    topologyMatch: true,
    coords: [
      [-0.6, 0, 0],
      [0.6, 0, 0],
      [-1.665, 0, -0.0001],
      [1.665, 0, 0.0001],
    ],
    properties: { bp: -84.7 },
  },
  ch3oh: {
    cid: 887,
    topologyMatch: true,
    coords: [
      [-0.7079, 0, 0],
      [0.7079, 0, 0],
      [-1.0732, -0.769, 0.6852],
      [-1.0731, -0.1947, -1.0113],
      [-1.0632, 0.9786, 0.3312],
      [0.9936, -0.8804, -0.298],
    ],
    properties: { mp: -97.8, bp: 64.7 },
  },
  c2h5oh: {
    cid: 702,
    topologyMatch: true,
    coords: [
      [-0.0463, -0.5665, 0],
      [1.2175, 0.2668, 0],
      [-1.1712, 0.2997, 0],
      [-0.0958, -1.212, 0.8819],
      [-0.0952, -1.1938, -0.8946],
      [2.105, -0.372, -0.0177],
      [1.2426, 0.9307, -0.8704],
      [1.2616, 0.9052, 0.8886],
      [-1.1291, 0.8364, 0.8099],
    ],
    properties: { mp: -114.14, bp: 78.24, density: 0.7893, densityUnit: 'g/cm3' },
  },
  ch2o: {
    cid: 712,
    topologyMatch: true,
    coords: [
      [-0.6123, 0, 0],
      [0.6123, 0, 0],
      [-1.2, 0.2426, -0.8998],
      [-1.2, -0.2424, 0.8998],
    ],
    properties: { mp: -92, bp: -19.5 },
  },
  hcooh: {
    cid: 284,
    topologyMatch: true,
    coords: [
      [-0.0511, -1.4875, 0.0002],
      [0.0538, -0.3927, 0],
      [-1.1685, 0.1825, 0],
      [1.1146, 0.2103, 0],
      [-1.1142, 1.162, 0],
    ],
    properties: { mp: 8.3, bp: 101 },
  },
  ch3cooh: {
    cid: 176,
    topologyMatch: true,
    coords: [
      [1.3743, -0.3516, -0.0002],
      [-0.0907, -0.0496, 0.0006],
      [-0.3035, 1.289, -0.0002],
      [-0.98, -0.8878, -0.0002],
      [1.8368, 0.057, -0.9021],
      [1.84, 0.0676, 0.8952],
      [1.5207, -1.4356, 0.0064],
      [-1.2598, 1.5081, -0.0008],
    ],
    properties: { mp: 16.635, bp: 117.9, density: 1.0446, densityUnit: 'g/cm3' },
  },
};
