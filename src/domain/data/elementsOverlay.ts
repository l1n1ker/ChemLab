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
  // v0.68: высшие валентности галогенов (каталог TR-8: ClF3, Cl2O7, BrF3,
  // HBrO3, H5IO6, IOF5, йодаты) — степени окисления до +7 справочны (P1).
  Cl: { valences: [1, 3, 5, 7], cpkColor: '#1FF01F' },
  K: { valences: [1], cpkColor: '#8F40D4' },
  Ca: { valences: [2], cpkColor: '#3DFF00' },
  Mn: { valences: [2, 4, 7], cpkColor: '#9C7AC7' },
  Cr: { valences: [2, 3, 6], cpkColor: '#8A99C7' },
  Fe: { valences: [2, 3], cpkColor: '#E06633' },
  Ni: { valences: [2], cpkColor: '#50D050' },
  Cu: { valences: [1, 2], cpkColor: '#C88033' },
  Zn: { valences: [2], cpkColor: '#7D80B0' },
  Br: { valences: [1, 3, 5], cpkColor: '#A62929' },
  Ag: { valences: [1], cpkColor: '#C0C0C0' },
  Sn: { valences: [2, 4], cpkColor: '#668080' },
  I: { valences: [1, 3, 5, 7], cpkColor: '#940094' },
  Ba: { valences: [2], cpkColor: '#00C900' },
  Pb: { valences: [2, 4], cpkColor: '#323961' },
  // v0.67: у Xe и Kr есть устойчивые соединения (XeF4, XeO4, KrF2…) — вошли
  // в каталог по TR-8; допущение «благородные газы без соединений» снято.
  Kr: { valences: [2], cpkColor: '#5CB8D1' },
  Xe: { valences: [2, 4, 6, 8], cpkColor: '#429EB0' },
};

/**
 * Полная палитра CPK (Jmol) для всех 118 элементов (v0.40): справочные
 * данные, не охраняются копирайтом. Для 31 школьного элемента цвет берётся
 * из ELEMENT_OVERLAY (приоритет рукописной надстройки).
 */
export const CPK_COLORS: Record<string, string> = {
  H: '#FFFFFF', He: '#D9FFFF',
  Li: '#CC80FF', Be: '#C2FF00', B: '#FFB5B5', C: '#909090', N: '#3050F8',
  O: '#FF0D0D', F: '#90E050', Ne: '#B3E3F5',
  Na: '#AB5CF2', Mg: '#8AFF00', Al: '#BFA6A6', Si: '#F0C8A0', P: '#FF8000',
  S: '#FFFF30', Cl: '#1FF01F', Ar: '#80D1E3',
  K: '#8F40D4', Ca: '#3DFF00', Sc: '#E6E6E6', Ti: '#BFC2C7', V: '#A6A6AB',
  Cr: '#8A99C7', Mn: '#9C7AC7', Fe: '#E06633', Co: '#F090A0', Ni: '#50D050',
  Cu: '#C88033', Zn: '#7D80B0', Ga: '#C28F8F', Ge: '#668F8F', As: '#BD80E1',
  Se: '#FFA100', Br: '#A62929', Kr: '#5CB8D1',  Rb: '#702EB0', Sr: '#00FF00', Y: '#94FFFF', Zr: '#94E0E0', Nb: '#73C2C9',
  Mo: '#54B5B5', Tc: '#59C6C6', Ru: '#8F8FE7', Rh: '#0A7D8C', Pd: '#006985',
  Ag: '#C0C0C0', Cd: '#FFD98F', In: '#A67573', Sn: '#668080', Sb: '#9E63B5',
  Te: '#D47A00', I: '#940094', Xe: '#429EB0',
  Cs: '#57178F', Ba: '#00C900', La: '#70D4FF', Ce: '#FFFFC7', Pr: '#D9FFC7',
  Nd: '#C7FFC7', Pm: '#A3FFC7', Sm: '#8FFFC7', Eu: '#61FFC7', Gd: '#45FFC7',
  Tb: '#30FFC7', Dy: '#1FFFC7', Ho: '#00FF9C', Er: '#00E675', Tm: '#00D352',
  Yb: '#00BF38', Lu: '#00AB24',
  Hf: '#4DC2FF', Ta: '#4DA6FF', W: '#2194D6', Re: '#267DAB', Os: '#266696',
  Ir: '#175487', Pt: '#D0D0E0', Au: '#FFD123', Hg: '#B8B8D0', Tl: '#A6544D',
  Pb: '#575961', Bi: '#9E4FB5', Po: '#AB5C00', At: '#754F45', Rn: '#428296',
  Fr: '#420066', Ra: '#007D00', Ac: '#70ABFA', Th: '#00BAFF', Pa: '#00A1FF',
  U: '#0091FF', Np: '#0080FF', Pu: '#00AB24', Am: '#545CF2', Cm: '#785CE3',
  Bk: '#8A4FE3', Cf: '#A136D4', Es: '#B31FD4', Fm: '#B31FBA', Md: '#B30DA6',
  No: '#BD0D87', Lr: '#C70066', Rf: '#CC0059', Db: '#D1004F', Sg: '#D90045',
  Bh: '#E00038', Hs: '#E6002E',
  // Сверхтяжёлые (Ds…Og) — данных CPK нет, нейтральный fallback (P1).
  Mt: '#D9D9D9', Ds: '#D9D9D9', Rg: '#D9D9D9', Cn: '#D9D9D9', Nh: '#D9D9D9',
  Fl: '#D9D9D9', Mc: '#D9D9D9', Lv: '#D9D9D9', Ts: '#D9D9D9', Og: '#D9D9D9',
};
