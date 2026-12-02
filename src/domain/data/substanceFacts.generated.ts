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
}

export const SUBSTANCE_FACTS: Record<string, SubstanceFacts> = {
  h2: { cid: 783, topologyMatch: true },
  o2: { cid: 977, topologyMatch: true, coords: [[-0.616,0,0],[0.616,0,0]] },
  n2: { cid: 947, topologyMatch: true, coords: [[-0.556,0,0],[0.556,0,0]] },
  cl2: { cid: 24526, topologyMatch: true, coords: [[-1.0061,0,0],[1.0061,0,0]] },
  br2: { cid: 24408, topologyMatch: true, coords: [[-1.146,0,0],[1.146,0,0]] },
  h2o: { cid: 962, topologyMatch: true, coords: [[0,0,0],[0.2774,0.8929,0.2544],[0.6068,-0.2383,-0.7169]] },
  h2o2: { cid: 784, topologyMatch: true, coords: [[0.8233,-0.7,-0.6676],[0.7247,0,0],[-0.7247,0,0],[-0.8233,-0.6175,0.7446]] },
  co: { cid: 281, topologyMatch: true, coords: [[-0.5285,0,0],[0.5285,0,0]] },
  co2: { cid: 280, topologyMatch: true, coords: [[0,0,0],[-1.197,0,0],[1.197,0,0]] },
  ch4: { cid: 297, topologyMatch: true, coords: [[0,0,0],[0.5541,0.7996,0.4965],[0.6833,-0.8134,-0.2536],[-0.7782,-0.3735,0.6692],[-0.4593,0.3874,-0.9121]] },
  nh3: { cid: 222, topologyMatch: true, coords: [[0,0,0],[-0.4417,0.2906,0.8711],[0.7256,0.6896,-0.1907],[0.4875,-0.8701,0.2089]] },
  hcl: { cid: 313, topologyMatch: true, coords: [[0.6058,-0.2053,-1.1384],[0,0,0]] },
  h2s: { cid: 402, topologyMatch: true, coords: [[0,0,0],[0.4855,1.2232,0.2576],[0.8868,-0.2325,-0.9787]] },
  so2: { cid: 1119, topologyMatch: true, coords: [[0,-0.5774,0],[1.3091,0.2887,0],[-1.3091,0.2887,0]] },
  so3: { cid: 24682, topologyMatch: true, coords: [[0,0,-0.0003],[-0.6552,-1.2949,0.0001],[-0.7939,1.2148,0.0001],[1.4491,0.0801,0.0001]] },
  h2so4: { cid: 1118, topologyMatch: true, coords: [[0.0002,-0.0002,-0.1181],[1.2744,0.0355,0.8975],[-1.2765,-0.0326,0.8949],[-0.0336,1.2577,-0.8391],[0.0354,-1.2604,-0.8351],[1.2111,0.6912,1.6312],[-1.2148,-0.6859,1.6307]] },
  no: { cid: 145068, topologyMatch: true },
  no2: { cid: 3032552, topologyMatch: true },
  nacl: { cid: 5234, topologyMatch: true },
  naoh: { cid: 14798, topologyMatch: true },
  koh: { cid: 14797, topologyMatch: true },
  cao: { cid: 14778, topologyMatch: true },
  caco3: { cid: 10112, topologyMatch: true },
  cuo: { cid: 164827, topologyMatch: false },
  fe2o3: { cid: 14833, topologyMatch: true },
  caoh2: { cid: 6093208, topologyMatch: true },
  fecl2: { cid: 24458, topologyMatch: true },
  kcl: { cid: 4873, topologyMatch: true },
  kbr: { cid: 253877, topologyMatch: true },
  c: { cid: 5462310, topologyMatch: true },
  s: { cid: 5362487, topologyMatch: true },
  na: { cid: 5360545, topologyMatch: true },
  fe: { cid: 23925, topologyMatch: true },
  zn: { cid: 23994, topologyMatch: true },
  pb: { cid: 5352425, topologyMatch: true },
  zno: { cid: 3007857, topologyMatch: false },
  zncl2: { cid: 5727, topologyMatch: true },
  pbo: { cid: 14827, topologyMatch: true },
  agcl: { cid: 24561, topologyMatch: true },
};
