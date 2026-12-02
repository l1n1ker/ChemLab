// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

/**
 * Редакторская надстройка элементов (TR-7, SPEC.md 15.5): активный набор,
 * школьные валентности (DR-2) и цвета CPK — рукописные данные, не затираются
 * генератором tools/buildElements.mjs. У благородных газов список пуст —
 * соединений нет (v0.28). Факты (№, масса, ЭО) приходят из снапшота.
 */
export const ELEMENT_OVERLAY: Record<string, { valences: number[]; cpkColor: string }> = {
  H: { valences: [1], cpkColor: '#FFFFFF' },
  He: { valences: [], cpkColor: '#D9FFFF' },
  Li: { valences: [1], cpkColor: '#CC80FF' },
  Be: { valences: [2], cpkColor: '#C5A400' },
  B: { valences: [3], cpkColor: '#FFB5B5' },
  C: { valences: [4], cpkColor: '#909090' },
  N: { valences: [2, 3, 4], cpkColor: '#3050F8' },
  O: { valences: [2], cpkColor: '#FF0D0D' },
  F: { valences: [1], cpkColor: '#90E050' },
  Ne: { valences: [], cpkColor: '#B3E3F5' },
  Na: { valences: [1], cpkColor: '#AB5CF2' },
  Mg: { valences: [2], cpkColor: '#8AFF00' },
  Al: { valences: [3], cpkColor: '#BFA6A6' },
  Si: { valences: [4], cpkColor: '#F0C8A0' },
  P: { valences: [3, 5], cpkColor: '#FF8000' },
  S: { valences: [2, 4, 6], cpkColor: '#FFFF30' },
  Cl: { valences: [1], cpkColor: '#1FF01F' },
  K: { valences: [1], cpkColor: '#8F40D4' },
  Ca: { valences: [2], cpkColor: '#3DFF00' },
  Mn: { valences: [2, 4, 7], cpkColor: '#9C7AC7' },
  Cr: { valences: [2, 3, 6], cpkColor: '#8A99C7' },
  Fe: { valences: [2, 3], cpkColor: '#E06633' },
  Ni: { valences: [2], cpkColor: '#50D050' },
  Cu: { valences: [1, 2], cpkColor: '#C88033' },
  Zn: { valences: [2], cpkColor: '#7D80B0' },
  Br: { valences: [1], cpkColor: '#A62929' },
  Ag: { valences: [1], cpkColor: '#C0C0C0' },
  Sn: { valences: [2, 4], cpkColor: '#668080' },
  I: { valences: [1], cpkColor: '#940094' },
  Ba: { valences: [2], cpkColor: '#00C900' },
  Pb: { valences: [2, 4], cpkColor: '#323961' },
};
