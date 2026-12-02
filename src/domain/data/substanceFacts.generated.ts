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
  h2: { cid: 783, topologyMatch: true, properties: {"mp":-252.762,"bp":-259.16,"density":0.082,"densityUnit":"g/L"} },
  o2: { cid: 977, topologyMatch: true, coords: [[-0.616,0,0],[0.616,0,0]], properties: {"mp":-218.4,"bp":-182.96,"density":1.429,"densityUnit":"g/L"} },
  n2: { cid: 947, topologyMatch: true, coords: [[-0.556,0,0],[0.556,0,0]], properties: {"mp":-210.01,"bp":-195.79,"density":1.251,"densityUnit":"g/L"} },
  cl2: { cid: 24526, topologyMatch: true, coords: [[-1.0061,0,0],[1.0061,0,0]], properties: {"mp":-101.5,"bp":-34.04,"density":2.898,"densityUnit":"g/L"} },
  br2: { cid: 24408, topologyMatch: true, coords: [[-1.146,0,0],[1.146,0,0]], properties: {"mp":-7.2,"bp":58.8} },
  h2o: { cid: 962, topologyMatch: true, coords: [[0,0,0],[0.2774,0.8929,0.2544],[0.6068,-0.2383,-0.7169]], properties: {"mp":0,"bp":99.974,"density":0.995,"densityUnit":"g/cm3"} },
  h2o2: { cid: 784, topologyMatch: true, coords: [[0.8233,-0.7,-0.6676],[0.7247,0,0],[-0.7247,0,0],[-0.8233,-0.6175,0.7446]], properties: {"mp":-0.43,"bp":150.2,"density":1.44,"densityUnit":"g/cm3"} },
  co: { cid: 281, topologyMatch: true, coords: [[-0.5285,0,0],[0.5285,0,0]], properties: {"mp":-205.02,"bp":-191.5,"density":1.25,"densityUnit":"g/L"} },
  co2: { cid: 280, topologyMatch: true, coords: [[0,0,0],[-1.197,0,0],[1.197,0,0]], properties: {"mp":-56.558,"bp":-78.464,"density":1.976,"densityUnit":"g/L"} },
  ch4: { cid: 297, topologyMatch: true, coords: [[0,0,0],[0.5541,0.7996,0.4965],[0.6833,-0.8134,-0.2536],[-0.7782,-0.3735,0.6692],[-0.4593,0.3874,-0.9121]], properties: {"mp":-182.566,"bp":-161.5} },
  nh3: { cid: 222, topologyMatch: true, coords: [[0,0,0],[-0.4417,0.2906,0.8711],[0.7256,0.6896,-0.1907],[0.4875,-0.8701,0.2089]], properties: {"mp":-77.7,"bp":-33.35,"density":0.696,"densityUnit":"g/L"} },
  hcl: { cid: 313, topologyMatch: true, coords: [[0.6058,-0.2053,-1.1384],[0,0,0]], properties: {"mp":-114.22,"bp":-85.05,"density":1.639,"densityUnit":"g/L"} },
  h2s: { cid: 402, topologyMatch: true, coords: [[0,0,0],[0.4855,1.2232,0.2576],[0.8868,-0.2325,-0.9787]], properties: {"mp":-85.49,"bp":-60.33,"density":1.5392,"densityUnit":"g/L"} },
  so2: { cid: 1119, topologyMatch: true, coords: [[0,-0.5774,0],[1.3091,0.2887,0],[-1.3091,0.2887,0]], properties: {"mp":-75.5,"bp":-10,"density":2.619,"densityUnit":"g/L"} },
  so3: { cid: 24682, topologyMatch: true, coords: [[0,0,-0.0003],[-0.6552,-1.2949,0.0001],[-0.7939,1.2148,0.0001],[1.4491,0.0801,0.0001]], properties: {"mp":62.2,"bp":44.8,"density":0.63,"densityUnit":"g/cm3"} },
  h2so4: { cid: 1118, topologyMatch: true, coords: [[0.0002,-0.0002,-0.1181],[1.2744,0.0355,0.8975],[-1.2765,-0.0326,0.8949],[-0.0336,1.2577,-0.8391],[0.0354,-1.2604,-0.8351],[1.2111,0.6912,1.6312],[-1.2148,-0.6859,1.6307]], properties: {"mp":10.31,"bp":337,"density":1.8302,"densityUnit":"g/cm3"} },
  no: { cid: 145068, topologyMatch: true, properties: {"mp":-163.6,"bp":-151.74} },
  no2: { cid: 3032552, topologyMatch: true, properties: {"mp":-9.3,"bp":21.15,"density":3.3,"densityUnit":"g/L"} },
  nacl: { cid: 5234, topologyMatch: true, properties: {"mp":800.7,"bp":1465,"density":1.549,"densityUnit":"g/cm3"} },
  naoh: { cid: 14798, topologyMatch: true, properties: {"mp":323,"bp":1388,"density":2.13,"densityUnit":"g/cm3"} },
  koh: { cid: 14797, topologyMatch: true, properties: {"mp":360,"bp":1327,"density":2.044,"densityUnit":"g/cm3"} },
  cao: { cid: 14778, topologyMatch: true, properties: {"mp":2613,"bp":2850,"density":3.34,"densityUnit":"g/cm3"} },
  caco3: { cid: 10112, topologyMatch: true },
  cuo: { cid: 164827, topologyMatch: false, properties: {"mp":1326,"bp":1026} },
  fe2o3: { cid: 14833, topologyMatch: true, properties: {"mp":1565} },
  caoh2: { cid: 6093208, topologyMatch: true, properties: {"density":2.2,"densityUnit":"g/cm3"} },
  fecl2: { cid: 24458, topologyMatch: true, properties: {"mp":674,"bp":1023} },
  kcl: { cid: 4873, topologyMatch: true, properties: {"mp":771,"bp":1500,"density":1.988,"densityUnit":"g/cm3"} },
  kbr: { cid: 253877, topologyMatch: true, properties: {"mp":730,"bp":1435,"density":2.74,"densityUnit":"g/cm3"} },
  c: { cid: 5462310, topologyMatch: true, properties: {"mp":3500,"bp":3642,"density":0.45,"densityUnit":"g/cm3"} },
  s: { cid: 5362487, topologyMatch: true, properties: {"mp":95.3,"bp":444.61,"density":2.07,"densityUnit":"g/cm3"} },
  na: { cid: 5360545, topologyMatch: true, properties: {"mp":97.82,"bp":881.4,"density":0.968,"densityUnit":"g/cm3"} },
  fe: { cid: 23925, topologyMatch: true, properties: {"mp":1538,"bp":2861,"density":7.87,"densityUnit":"g/cm3"} },
  zn: { cid: 23994, topologyMatch: true, properties: {"mp":419.53,"bp":907,"density":7.133,"densityUnit":"g/cm3"} },
  pb: { cid: 5352425, topologyMatch: true, properties: {"mp":327.5,"bp":1740} },
  zno: { cid: 3007857, topologyMatch: false, properties: {"mp":1974,"density":5.6,"densityUnit":"g/cm3"} },
  zncl2: { cid: 5727, topologyMatch: true, properties: {"mp":290,"bp":732} },
  pbo: { cid: 14827, topologyMatch: true, properties: {"mp":887,"bp":1472,"density":9.64,"densityUnit":"g/cm3"} },
  agcl: { cid: 24561, topologyMatch: true, properties: {"mp":455,"bp":1547} },
};
