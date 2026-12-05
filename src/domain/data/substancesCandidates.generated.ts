// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

/**
 * СГЕНЕРИРОВАНО tools/buildCandidates.mjs — не редактировать вручную (TR-8, v0.66).
 * Кандидаты из задач (TR-8): verified — свёрнуты с PubChem-снапшотом;
 * unverified: true — CID не найден, запись «на сверке» (P1).
 * Обновление: повторный запуск генератора после сверки.
 */

import type { Substance } from '../types';
import { ELEMENTS } from './elements';

type Vec3 = [number, number, number];

function atom(element: string, position?: Vec3) {
  return { element, position };
}

function bond(a: number, b: number, order: 1 | 2 | 3, kind: 'covalent' | 'ionic' = 'covalent') {
  return { atoms: [a, b] as [number, number], order, kind };
}

function mm(counts: [string, number][]): number {
  return counts.reduce((sum, [symbol, n]) => sum + ELEMENTS[symbol].atomicMass * n, 0);
}

export const SUBSTANCE_CANDIDATES: Substance[] = [
  {
    id: 'hg', formula: 'Hg', displayFormula: 'Hg',
    name: 'ртуть', molarMass: mm([["Hg",1]]),
    class: 'simple',
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('Hg')],
      bonds: [],
    },
  },
  {
    id: 'au', formula: 'Au', displayFormula: 'Au',
    name: 'золото', molarMass: mm([["Au",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Au')],
      bonds: [],
    },
  },
  {
    id: 'cs2', formula: 'CS2', displayFormula: 'CS₂',
    name: 'сероуглерод', molarMass: mm([["C",1],["S",2]]),
    class: 'simple',
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('C'), atom('S'), atom('S')],
      bonds: [bond(0, 1, 2), bond(0, 2, 2)],
    },
  },
  {
    id: 'ccl4', formula: 'CCl4', displayFormula: 'CCl₄',
    name: 'тетрахлорид углерода', molarMass: mm([["C",1],["Cl",4]]),
    class: 'simple',
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('C'), atom('Cl'), atom('Cl'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1)],
    },
  },
  {
    id: 'pcl3', formula: 'PCl3', displayFormula: 'PCl₃',
    name: 'трихлорид фосфора', molarMass: mm([["P",1],["Cl",3]]),
    class: 'simple',
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('P'), atom('Cl'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1)],
    },
  },
  {
    id: 'nh4cl', formula: 'NH4Cl', displayFormula: 'NH₄Cl',
    name: 'хлорид аммония', molarMass: mm([["N",1],["H",4],["Cl",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('N'), atom('H'), atom('H'), atom('H'), atom('H'), atom('Cl')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1), bond(5, 0, 1, 'ionic')],
    },
  },
  {
    id: 'p', formula: 'P', displayFormula: 'P',
    name: 'фосфор', molarMass: mm([["P",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('P')],
      bonds: [],
    },
  },
  {
    id: 'pcl5', formula: 'PCl5', displayFormula: 'PCl₅',
    name: 'хлорид фосфора(V)', molarMass: mm([["P",1],["Cl",5]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('P'), atom('Cl'), atom('Cl'), atom('Cl'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1), bond(0, 5, 1)],
    },
  },
  {
    id: 'c3h8', formula: 'C3H8', displayFormula: 'CH₃CH₂CH₃',
    name: 'пропан', molarMass: mm([["C",3],["H",8]]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('C'), atom('C'), atom('C'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 1), bond(1, 2, 1), bond(0, 3, 1), bond(0, 4, 1), bond(0, 5, 1), bond(1, 6, 1), bond(1, 7, 1), bond(2, 8, 1), bond(2, 9, 1), bond(2, 10, 1)],
    },
  },
  {
    id: 'ni', formula: 'Ni', displayFormula: 'Ni',
    name: 'никель', molarMass: mm([["Ni",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Ni')],
      bonds: [],
    },
  },
  {
    id: 'sn', formula: 'Sn', displayFormula: 'Sn',
    name: 'олово', molarMass: mm([["Sn",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Sn')],
      bonds: [],
    },
  },
  {
    id: 'b', formula: 'B', displayFormula: 'B',
    name: 'бор', molarMass: mm([["B",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('B')],
      bonds: [],
    },
  },
  {
    id: 'cr', formula: 'Cr', displayFormula: 'Cr',
    name: 'хром', molarMass: mm([["Cr",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Cr')],
      bonds: [],
    },
  },
  {
    id: 'mn', formula: 'Mn', displayFormula: 'Mn',
    name: 'марганец', molarMass: mm([["Mn",1]]),
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Mn')],
      bonds: [],
    },
  },
  {
    id: 'ph3', formula: 'PH3', displayFormula: 'PH₃',
    name: 'фосфин', molarMass: mm([["P",1],["H",3]]),
    class: 'simple',
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('P'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1)],
    },
  },
  {
    id: 'sr', formula: 'Sr', displayFormula: 'Sr',
    name: 'стронций', molarMass: mm([["Sr",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Sr')],
      bonds: [],
    },
  },
  {
    id: 'ccl2f2', formula: 'CCl2F2', displayFormula: 'CCl₂F₂',
    name: 'дихлордифторметан', molarMass: mm([["C",1],["Cl",2],["F",2]]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('C'), atom('Cl'), atom('Cl'), atom('F'), atom('F')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1)],
    },
  },
  {
    id: 'agbr', formula: 'AgBr', displayFormula: 'AgBr',
    name: 'бромид серебра', molarMass: mm([["Ag",1],["Br",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Ag'), atom('Br')],
      bonds: [bond(0, 1, 1, 'ionic')],
    },
  },
  {
    id: 'se', formula: 'Se', displayFormula: 'Se',
    name: 'селен', molarMass: mm([["Se",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Se')],
      bonds: [],
    },
  },
  {
    id: 'cd', formula: 'Cd', displayFormula: 'Cd',
    name: 'кадмий', molarMass: mm([["Cd",1]]),
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Cd')],
      bonds: [],
    },
  },
  {
    id: 'co-2', formula: 'Co', displayFormula: 'Co',
    name: 'кобальт', molarMass: mm([["Co",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Co')],
      bonds: [],
    },
  },
  {
    id: 'ticl4', formula: 'TiCl4', displayFormula: 'TiCl₄',
    name: 'хлорид титана(IV)', molarMass: mm([["Ti",1],["Cl",4]]),
    class: 'salt',
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('Ti'), atom('Cl'), atom('Cl'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1)],
    },
  },
  {
    id: 'c3h6', formula: 'C3H6', displayFormula: 'CH₂=CH-CH₃',
    name: 'пропилен', molarMass: mm([["C",3],["H",6]]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('C'), atom('C'), atom('C'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 2), bond(1, 2, 1), bond(0, 3, 1), bond(0, 4, 1), bond(1, 5, 1), bond(2, 6, 1), bond(2, 7, 1), bond(2, 8, 1)],
    },
  },
  {
    id: 'caf2', formula: 'CaF2', displayFormula: 'CaF₂',
    name: 'фторид кальция', molarMass: mm([["Ca",1],["F",2]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Ca'), atom('F'), atom('F')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(0, 2, 1, 'ionic')],
    },
  },
  {
    id: 'rb', formula: 'Rb', displayFormula: 'Rb',
    name: 'рубидий', molarMass: mm([["Rb",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Rb')],
      bonds: [],
    },
  },
  {
    id: 'he', formula: 'He', displayFormula: 'He',
    name: 'гелий', molarMass: mm([["He",1]]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('He')],
      bonds: [],
    },
  },
  {
    id: 'kf', formula: 'KF', displayFormula: 'KF',
    name: 'фторид калия', molarMass: mm([["K",1],["F",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('K'), atom('F')],
      bonds: [bond(0, 1, 1, 'ionic')],
    },
  },
  {
    id: 'pbcl2', formula: 'PbCl2', displayFormula: 'PbCl₂',
    name: 'хлорид свинца(II)', molarMass: mm([["Pb",1],["Cl",2]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Pb'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(0, 2, 1, 'ionic')],
    },
  },
  {
    id: 'tio2', formula: 'TiO2', displayFormula: 'TiO₂',
    name: 'диоксид титана', molarMass: mm([["Ti",1],["O",2]]),
    class: 'oxide',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Ti'), atom('O'), atom('O')],
      bonds: [bond(0, 1, 2), bond(0, 2, 2)],
    },
  },
  {
    id: 'ti', formula: 'Ti', displayFormula: 'Ti',
    name: 'титан', molarMass: mm([["Ti",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Ti')],
      bonds: [],
    },
  },
  {
    id: 'ag2s', formula: 'Ag2S', displayFormula: 'Ag₂S',
    name: 'сульфид серебра', molarMass: mm([["Ag",2],["S",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Ag'), atom('Ag'), atom('S')],
      bonds: [bond(0, 2, 1, 'ionic'), bond(1, 2, 1, 'ionic')],
    },
  },
  {
    id: 'naf', formula: 'NaF', displayFormula: 'NaF',
    name: 'фторид натрия', molarMass: mm([["Na",1],["F",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Na'), atom('F')],
      bonds: [bond(0, 1, 1, 'ionic')],
    },
  },
  {
    id: 'chcl3', formula: 'CHCl3', displayFormula: 'CHCl₃',
    name: 'трихлорметан', molarMass: mm([["C",1],["H",1],["Cl",3]]),
    class: 'simple',
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('C'), atom('H'), atom('Cl'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1)],
    },
  },
  {
    id: 'xef4', formula: 'XeF4', displayFormula: 'XeF₄',
    name: 'тетрафторид ксенона', molarMass: mm([["Xe",1],["F",4]]),
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Xe'), atom('F'), atom('F'), atom('F'), atom('F')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1)],
    },
  },
  {
    id: 'agi', formula: 'AgI', displayFormula: 'AgI',
    name: 'йодид серебра(I)', molarMass: mm([["Ag",1],["I",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Ag'), atom('I')],
      bonds: [bond(0, 1, 1, 'ionic')],
    },
  },
  {
    id: 'pbi2', formula: 'PbI2', displayFormula: 'PbI₂',
    name: 'йодид свинца(II)', molarMass: mm([["Pb",1],["I",2]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Pb'), atom('I'), atom('I')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(0, 2, 1, 'ionic')],
    },
  },
  {
    id: 'hgo', formula: 'HgO', displayFormula: 'HgO',
    name: 'оксид ртути(II)', molarMass: mm([["Hg",1],["O",1]]),
    class: 'oxide',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Hg'), atom('O')],
      bonds: [bond(0, 1, 2)],
    },
  },
  {
    id: 'cscl', formula: 'CsCl', displayFormula: 'CsCl',
    name: 'хлорид цезия', molarMass: mm([["Cs",1],["Cl",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Cs'), atom('Cl')],
      bonds: [bond(0, 1, 1, 'ionic')],
    },
  },
  {
    id: 'cus', formula: 'CuS', displayFormula: 'CuS',
    name: 'сульфид меди(II)', molarMass: mm([["Cu",1],["S",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Cu'), atom('S')],
      bonds: [bond(0, 1, 2, 'ionic')],
    },
  },
  {
    id: 'zns', formula: 'ZnS', displayFormula: 'ZnS',
    name: 'сульфид цинка', molarMass: mm([["Zn",1],["S",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Zn'), atom('S')],
      bonds: [bond(0, 1, 1, 'ionic')],
    },
  },
  {
    id: 'hgcl2', formula: 'HgCl2', displayFormula: 'HgCl₂',
    name: 'хлорид ртути(II)', molarMass: mm([["Hg",1],["Cl",2]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Hg'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1)],
    },
  },
  {
    id: 'cs', formula: 'Cs', displayFormula: 'Cs',
    name: 'цезий', molarMass: mm([["Cs",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Cs')],
      bonds: [],
    },
  },
  {
    id: 'clf3', formula: 'ClF3', displayFormula: 'ClF₃',
    name: 'трифторид хлора', molarMass: mm([["Cl",1],["F",3]]),
    class: 'simple',
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('Cl'), atom('F'), atom('F'), atom('F')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1)],
    },
  },
  {
    id: 'xef2', formula: 'XeF2', displayFormula: 'XeF₂',
    name: 'фторид ксенона(II)', molarMass: mm([["Xe",1],["F",2]]),
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Xe'), atom('F'), atom('F')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1)],
    },
  },
  {
    id: 'cl2co', formula: 'Cl2CO', displayFormula: 'COCl₂',
    name: 'фосген', molarMass: mm([["C",1],["O",1],["Cl",2]]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('C'), atom('O'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 1, 2), bond(0, 2, 1), bond(0, 3, 1)],
    },
  },
  {
    id: 'sf6', formula: 'SF6', displayFormula: 'SF₆',
    name: 'фторид серы(VI)', molarMass: mm([["S",1],["F",6]]),
    class: 'simple',
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('S'), atom('F'), atom('F'), atom('F'), atom('F'), atom('F'), atom('F')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1), bond(0, 5, 1), bond(0, 6, 1)],
    },
  },
  {
    id: 'xe', formula: 'Xe', displayFormula: 'Xe',
    name: 'ксенон', molarMass: mm([["Xe",1]]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('Xe')],
      bonds: [],
    },
  },
  {
    id: 'hocl', formula: 'HOCl', displayFormula: 'HOCl',
    name: 'хлорноватистая кислота', molarMass: mm([["O",1],["H",1],["Cl",1]]),
    class: 'acid',
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('O'), atom('H'), atom('Cl')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1)],
    },
  },
  {
    id: 'k2s', formula: 'K2S', displayFormula: 'K₂S',
    name: 'сульфид калия', molarMass: mm([["K",2],["S",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('K'), atom('K'), atom('S')],
      bonds: [bond(0, 2, 1, 'ionic'), bond(1, 2, 1, 'ionic')],
    },
  },
  {
    id: 'icl3', formula: 'ICl3', displayFormula: 'ICl₃',
    name: 'трихлорид иода', molarMass: mm([["I",1],["Cl",3]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('I'), atom('Cl'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1)],
    },
  },
  {
    id: 'conh22', formula: 'CH4N2O', displayFormula: 'CO(NH₂)₂',
    name: 'мочевина', molarMass: mm([["C",1],["O",1],["N",2],["H",4]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('C'), atom('O'), atom('N'), atom('N'), atom('H'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 2), bond(0, 2, 1), bond(0, 3, 1), bond(2, 4, 1), bond(2, 5, 1), bond(3, 6, 1), bond(3, 7, 1)],
    },
  },
  {
    id: 'cui', formula: 'CuI', displayFormula: 'CuI',
    name: 'йодид меди(I)', molarMass: mm([["Cu",1],["I",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Cu'), atom('I')],
      bonds: [bond(0, 1, 1, 'ionic')],
    },
  },
  {
    id: 'pt', formula: 'Pt', displayFormula: 'Pt',
    name: 'платина', molarMass: mm([["Pt",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Pt')],
      bonds: [],
    },
  },
  {
    id: 'broh', formula: 'BrOH', displayFormula: 'HBrO',
    name: 'гипобромистая кислота', molarMass: mm([["Br",1],["O",1],["H",1]]),
    class: 'acid',
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('Br'), atom('O'), atom('H')],
      bonds: [bond(0, 1, 1), bond(1, 2, 1)],
    },
  },
  {
    id: 'baf2', formula: 'BaF2', displayFormula: 'BaF₂',
    name: 'фторид бария', molarMass: mm([["Ba",1],["F",2]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Ba'), atom('F'), atom('F')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(0, 2, 1, 'ionic')],
    },
  },
  {
    id: 'ag2o', formula: 'Ag2O', displayFormula: 'Ag₂O',
    name: 'оксид серебра(I)', molarMass: mm([["Ag",2],["O",1]]),
    class: 'oxide',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Ag'), atom('Ag'), atom('O')],
      bonds: [bond(0, 2, 1, 'ionic'), bond(1, 2, 1, 'ionic')],
    },
  },
  {
    id: 'coo', formula: 'CoO', displayFormula: 'CoO',
    name: 'оксид кобальта(II)', molarMass: mm([["Co",1],["O",1]]),
    class: 'oxide',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Co'), atom('O')],
      bonds: [bond(0, 1, 2, 'ionic')],
    },
  },
  {
    id: 'hcn', formula: 'HCN', displayFormula: 'HCN',
    name: 'цианид водорода', molarMass: mm([["H",1],["C",1],["N",1]]),
    class: 'simple',
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('H'), atom('C'), atom('N')],
      bonds: [bond(0, 1, 1), bond(1, 2, 3)],
    },
  },
  {
    id: 'be', formula: 'Be', displayFormula: 'Be',
    name: 'бериллий', molarMass: mm([["Be",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Be')],
      bonds: [],
    },
  },
  {
    id: 'sih4', formula: 'SiH4', displayFormula: 'SiH₄',
    name: 'кремний(IV)гидрид', molarMass: mm([["Si",1],["H",4]]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('Si'), atom('H'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1)],
    },
  },
  {
    id: 'c2h5cl', formula: 'C2H5Cl', displayFormula: 'CH₃CH₂Cl',
    name: 'хлорэтан', molarMass: mm([["C",2],["Cl",1],["H",5]]),
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('C'), atom('C'), atom('Cl'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 1), bond(1, 2, 1), bond(0, 3, 1), bond(0, 4, 1), bond(0, 5, 1), bond(1, 6, 1), bond(1, 7, 1)],
    },
  },
  {
    id: 'ch3nh2', formula: 'CH5N', displayFormula: 'CH₃NH₂',
    name: 'метиламин', molarMass: mm([["C",1],["H",5],["N",1]]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('C'), atom('H'), atom('H'), atom('H'), atom('N'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1), bond(4, 5, 1), bond(4, 6, 1)],
    },
  },
  {
    id: 'tlcl', formula: 'TlCl', displayFormula: 'TlCl',
    name: 'хлорид таллия(I)', molarMass: mm([["Tl",1],["Cl",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Tl'), atom('Cl')],
      bonds: [bond(0, 1, 1, 'ionic')],
    },
  },
  {
    id: 'sncl4', formula: 'SnCl4', displayFormula: 'SnCl₄',
    name: 'тетрахлорид олова', molarMass: mm([["Sn",1],["Cl",4]]),
    class: 'salt',
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('Sn'), atom('Cl'), atom('Cl'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1)],
    },
  },
  {
    id: 'xeo4', formula: 'XeO4', displayFormula: 'XeO₄',
    name: 'тетроксид ксенона', molarMass: mm([["Xe",1],["O",4]]),
    class: 'oxide',
    stateAtSTP: 'solid',
    unverified: true,
    structure: {
      atoms: [atom('Xe'), atom('O'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(0, 1, 2), bond(0, 2, 2), bond(0, 3, 2), bond(0, 4, 2)],
    },
  },
  {
    id: 'te', formula: 'Te', displayFormula: 'Te',
    name: 'теллур', molarMass: mm([["Te",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Te')],
      bonds: [],
    },
  },
  {
    id: 'ne', formula: 'Ne', displayFormula: 'Ne',
    name: 'неон', molarMass: mm([["Ne",1]]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('Ne')],
      bonds: [],
    },
  },
  {
    id: 'in', formula: 'In', displayFormula: 'In',
    name: 'индий', molarMass: mm([["In",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('In')],
      bonds: [],
    },
  },
  {
    id: 'ge', formula: 'Ge', displayFormula: 'Ge',
    name: 'германий', molarMass: mm([["Ge",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Ge')],
      bonds: [],
    },
  },
  {
    id: 'ncl3', formula: 'NCl3', displayFormula: 'NCl₃',
    name: 'хлорид азота(III)', molarMass: mm([["N",1],["Cl",3]]),
    class: 'simple',
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('N'), atom('Cl'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1)],
    },
  },
  {
    id: 'icl', formula: 'ICl', displayFormula: 'ICl',
    name: 'хлорид иода', molarMass: mm([["I",1],["Cl",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('I'), atom('Cl')],
      bonds: [bond(0, 1, 1)],
    },
  },
  {
    id: 'sicl4', formula: 'SiCl4', displayFormula: 'SiCl₄',
    name: 'тетрахлорид кремния', molarMass: mm([["Si",1],["Cl",4]]),
    class: 'simple',
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('Si'), atom('Cl'), atom('Cl'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1)],
    },
  },
  {
    id: 'nf3', formula: 'NF3', displayFormula: 'NF₃',
    name: 'трифторид азота', molarMass: mm([["N",1],["F",3]]),
    class: 'simple',
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('N'), atom('F'), atom('F'), atom('F')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1)],
    },
  },
  {
    id: 'ibr', formula: 'IBr', displayFormula: 'IBr',
    name: 'иодистый бром', molarMass: mm([["I",1],["Br",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('I'), atom('Br')],
      bonds: [bond(0, 1, 1)],
    },
  },
  {
    id: 'cro3', formula: 'CrO3', displayFormula: 'CrO₃',
    name: 'хромовый ангидрид', molarMass: mm([["Cr",1],["O",3]]),
    class: 'oxide',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Cr'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(0, 1, 2), bond(0, 2, 2), bond(0, 3, 2)],
    },
  },
  {
    id: 'ch3coch3', formula: 'C3H6O', displayFormula: 'CH₃COCH₃',
    name: 'ацетон', molarMass: mm([["C",3],["H",6],["O",1]]),
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('C'), atom('H'), atom('H'), atom('H'), atom('C'), atom('O'), atom('C'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1), bond(4, 5, 2), bond(4, 6, 1), bond(6, 7, 1), bond(6, 8, 1), bond(6, 9, 1)],
    },
  },
  {
    id: 'licl', formula: 'LiCl', displayFormula: 'LiCl',
    name: 'хлорид лития', molarMass: mm([["Li",1],["Cl",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Li'), atom('Cl')],
      bonds: [bond(0, 1, 1, 'ionic')],
    },
  },
  {
    id: 'zr', formula: 'Zr', displayFormula: 'Zr',
    name: 'цирконий', molarMass: mm([["Zr",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Zr')],
      bonds: [],
    },
  },
  {
    id: 'nacn', formula: 'NaCN', displayFormula: 'NaCN',
    name: 'цианид натрия', molarMass: mm([["Na",1],["C",1],["N",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Na'), atom('C'), atom('N')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(1, 2, 3)],
    },
  },
  {
    id: 'pocl3', formula: 'POCl3', displayFormula: 'POCl₃',
    name: 'оксихлорид фосфора(V)', molarMass: mm([["P",1],["O",1],["Cl",3]]),
    class: 'acid',
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('P'), atom('O'), atom('Cl'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 1, 2), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1)],
    },
  },
  {
    id: 'sif4', formula: 'SiF4', displayFormula: 'SiF₄',
    name: 'тетрафторид кремния', molarMass: mm([["Si",1],["F",4]]),
    class: 'simple',
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('Si'), atom('F'), atom('F'), atom('F'), atom('F')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1)],
    },
  },
  {
    id: 'sro', formula: 'SrO', displayFormula: 'SrO',
    name: 'оксид стронция', molarMass: mm([["Sr",1],["O",1]]),
    class: 'oxide',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Sr'), atom('O')],
      bonds: [bond(0, 1, 2, 'ionic')],
    },
  },
  {
    id: 'sb', formula: 'Sb', displayFormula: 'Sb',
    name: 'антимон', molarMass: mm([["Sb",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Sb')],
      bonds: [],
    },
  },
  {
    id: 'sbcl3', formula: 'SbCl3', displayFormula: 'SbCl₃',
    name: 'хлорид антимоноватый (III)', molarMass: mm([["Sb",1],["Cl",3]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Sb'), atom('Cl'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1)],
    },
  },
  {
    id: 'tl', formula: 'Tl', displayFormula: 'Tl',
    name: 'таллий', molarMass: mm([["Tl",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Tl')],
      bonds: [],
    },
  },
  {
    id: 'as', formula: 'As', displayFormula: 'As',
    name: 'арсен', molarMass: mm([["As",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('As')],
      bonds: [],
    },
  },
  {
    id: 'sf2', formula: 'SF2', displayFormula: 'SF₂',
    name: 'дисульфид фтора', molarMass: mm([["S",1],["F",2]]),
    class: 'simple',
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('S'), atom('F'), atom('F')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1)],
    },
  },
  {
    id: 'lif', formula: 'LiF', displayFormula: 'LiF',
    name: 'фторид лития', molarMass: mm([["Li",1],["F",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Li'), atom('F')],
      bonds: [bond(0, 1, 1, 'ionic')],
    },
  },
  {
    id: 'mgf2', formula: 'MgF2', displayFormula: 'MgF₂',
    name: 'дифторид магния', molarMass: mm([["Mg",1],["F",2]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Mg'), atom('F'), atom('F')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(0, 2, 1, 'ionic')],
    },
  },
  {
    id: 'sef4', formula: 'SeF4', displayFormula: 'SeF₄',
    name: 'тетрафторид селена(IV)', molarMass: mm([["Se",1],["F",4]]),
    class: 'simple',
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('Se'), atom('F'), atom('F'), atom('F'), atom('F')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1)],
    },
  },
  {
    id: 'mns', formula: 'MnS', displayFormula: 'MnS',
    name: 'сульфид марганца(II)', molarMass: mm([["Mn",1],["S",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Mn'), atom('S')],
      bonds: [bond(0, 1, 1, 'ionic')],
    },
  },
  {
    id: 'so2cl2', formula: 'SO2Cl2', displayFormula: 'SO₂Cl₂',
    name: 'хлорид сульфурил', molarMass: mm([["S",1],["O",2],["Cl",2]]),
    class: 'salt',
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('S'), atom('O'), atom('O'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 1, 2), bond(0, 2, 2), bond(0, 3, 1), bond(0, 4, 1)],
    },
  },
  {
    id: 'brcl', formula: 'BrCl', displayFormula: 'BrCl',
    name: 'бромистый хлор', molarMass: mm([["Br",1],["Cl",1]]),
    class: 'simple',
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('Br'), atom('Cl')],
      bonds: [bond(0, 1, 1)],
    },
  },
  {
    id: 'ch33n', formula: '(CH3)3N', displayFormula: '(CH₃)₃N',
    name: 'триметиламин', molarMass: mm([["C",3],["H",9],["N",1]]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('C'), atom('H'), atom('H'), atom('H'), atom('C'), atom('H'), atom('H'), atom('H'), atom('C'), atom('H'), atom('H'), atom('H'), atom('N')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(4, 5, 1), bond(4, 6, 1), bond(4, 7, 1), bond(8, 9, 1), bond(8, 10, 1), bond(8, 11, 1), bond(0, 12, 1), bond(4, 12, 1), bond(8, 12, 1)],
    },
  },
  {
    id: 'mnoh2', formula: 'Mn(OH)2', displayFormula: 'Mn(OH)₂',
    name: 'гидроксид марганца(II)', molarMass: mm([["Mn",1],["O",2],["H",2]]),
    class: 'base',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Mn'), atom('O'), atom('H'), atom('O'), atom('H')],
      bonds: [bond(0, 1, 2, 'ionic'), bond(0, 3, 2, 'ionic'), bond(1, 2, 1), bond(3, 4, 1)],
    },
  },
  {
    id: 'cu2s', formula: 'Cu2S', displayFormula: 'Cu₂S',
    name: 'сульфид меди(I)', molarMass: mm([["Cu",2],["S",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Cu'), atom('Cu'), atom('S')],
      bonds: [bond(0, 2, 1, 'ionic'), bond(1, 2, 1, 'ionic')],
    },
  },
  {
    id: 'of2', formula: 'OF2', displayFormula: 'OF₂',
    name: 'фторид кислорода(II)', molarMass: mm([["O",1],["F",2]]),
    class: 'oxide',
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('O'), atom('F'), atom('F')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1)],
    },
  },
  {
    id: 'p2h4', formula: 'P2H4', displayFormula: 'P₂H₄',
    name: 'дифосфан', molarMass: mm([["P",2],["H",4]]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('P'), atom('P'), atom('H'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 1), bond(2, 0, 1), bond(3, 1, 1), bond(4, 1, 1), bond(5, 0, 1)],
    },
  },
  {
    id: 'xeof4', formula: 'XeOF4', displayFormula: 'XeOF₄',
    name: 'оксофторид ксенона(V)', molarMass: mm([["Xe",1],["O",1],["F",4]]),
    class: 'oxide',
    stateAtSTP: 'solid',
    unverified: true,
    structure: {
      atoms: [atom('Xe'), atom('O'), atom('F'), atom('F'), atom('F'), atom('F')],
      bonds: [bond(0, 1, 2), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1), bond(0, 5, 1)],
    },
  },
  {
    id: 'os', formula: 'Os', displayFormula: 'Os',
    name: 'осмий', molarMass: mm([["Os",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Os')],
      bonds: [],
    },
  },
  {
    id: 'h2se', formula: 'H2Se', displayFormula: 'H₂Se',
    name: 'селеноводород', molarMass: mm([["H",2],["Se",1]]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('H'), atom('H'), atom('Se')],
      bonds: [bond(0, 2, 1), bond(1, 2, 1)],
    },
  },
  {
    id: 'mgse', formula: 'MgSe', displayFormula: 'MgSe',
    name: 'селенид магния', molarMass: mm([["Mg",1],["Se",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Mg'), atom('Se')],
      bonds: [bond(0, 1, 1, 'ionic')],
    },
  },
  {
    id: 'k3p', formula: 'K3P', displayFormula: 'K₃P',
    name: 'фосфид калия', molarMass: mm([["K",3],["P",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('K'), atom('K'), atom('K'), atom('P')],
      bonds: [bond(0, 3, 1, 'ionic'), bond(1, 3, 1, 'ionic'), bond(2, 3, 1, 'ionic')],
    },
  },
  {
    id: 'cubr2', formula: 'CuBr2', displayFormula: 'CuBr₂',
    name: 'бромид меди(II)', molarMass: mm([["Cu",1],["Br",2]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Cu'), atom('Br'), atom('Br')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(0, 2, 1, 'ionic')],
    },
  },
  {
    id: 'c2h4cl2', formula: 'C2H4Cl2', displayFormula: 'C₂H₄Cl₂',
    name: 'дихлорэтан', molarMass: mm([["C",2],["H",4],["Cl",2]]),
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('C'), atom('C'), atom('H'), atom('H'), atom('H'), atom('H'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1), bond(1, 5, 1), bond(1, 6, 1), bond(1, 7, 1)],
    },
  },
  {
    id: 'cocl2', formula: 'CoCl2', displayFormula: 'CoCl₂',
    name: 'хлорид кобальта(II)', molarMass: mm([["Co",1],["Cl",2]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Co'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(0, 2, 1, 'ionic')],
    },
  },
  {
    id: 'sc2o3', formula: 'Sc2O3', displayFormula: 'Sc₂O₃',
    name: 'оксид скандия(III)', molarMass: mm([["Sc",2],["O",3]]),
    class: 'oxide',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Sc'), atom('Sc'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(0, 2, 1, 'ionic'), bond(0, 3, 1, 'ionic'), bond(0, 4, 1, 'ionic'), bond(1, 2, 1, 'ionic'), bond(1, 3, 1, 'ionic')],
    },
  },
  {
    id: 'cabr2', formula: 'CaBr2', displayFormula: 'CaBr₂',
    name: 'бромид кальция', molarMass: mm([["Ca",1],["Br",2]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Ca'), atom('Br'), atom('Br')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(0, 2, 1, 'ionic')],
    },
  },
  {
    id: 'seo2', formula: 'SeO2', displayFormula: 'SeO₂',
    name: 'оксид селена(IV)', molarMass: mm([["Se",1],["O",2]]),
    class: 'oxide',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Se'), atom('O'), atom('O')],
      bonds: [bond(0, 1, 2), bond(0, 2, 2)],
    },
  },
  {
    id: 'nah', formula: 'NaH', displayFormula: 'NaH',
    name: 'гидрид натрия', molarMass: mm([["Na",1],["H",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Na'), atom('H')],
      bonds: [bond(0, 1, 1, 'ionic')],
    },
  },
  {
    id: 'nicl2', formula: 'NiCl2', displayFormula: 'NiCl₂',
    name: 'хлорид никеля(II)', molarMass: mm([["Ni",1],["Cl",2]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Ni'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(0, 2, 1, 'ionic')],
    },
  },
  {
    id: 'nabr', formula: 'NaBr', displayFormula: 'NaBr',
    name: 'бромид натрия', molarMass: mm([["Na",1],["Br",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Na'), atom('Br')],
      bonds: [bond(0, 1, 1, 'ionic')],
    },
  },
  {
    id: 'ga', formula: 'Ga', displayFormula: 'Ga',
    name: 'галлий', molarMass: mm([["Ga",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Ga')],
      bonds: [],
    },
  },
  {
    id: 'namehydrochloricacid', formula: 'HCl', displayFormula: 'HCl',
    name: 'соляная кислота', molarMass: mm([["H",1],["Cl",1]]),
    class: 'acid',
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('H'), atom('Cl')],
      bonds: [bond(0, 1, 1)],
    },
  },
  {
    id: 'cac2', formula: 'CaC2', displayFormula: 'CaC₂',
    name: 'карбид кальция', molarMass: mm([["Ca",1],["C",2]]),
    class: 'salt',
    stateAtSTP: 'solid',
    unverified: true,
    structure: {
      atoms: [atom('Ca'), atom('C'), atom('C')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(1, 2, 3)],
    },
  },
  {
    id: 'ar', formula: 'Ar', displayFormula: 'Ar',
    name: 'аргон', molarMass: mm([["Ar",1]]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('Ar')],
      bonds: [],
    },
  },
  {
    id: 'sef6', formula: 'SeF6', displayFormula: 'SeF₆',
    name: 'гексафторид селена', molarMass: mm([["Se",1],["F",6]]),
    class: 'simple',
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('Se'), atom('F'), atom('F'), atom('F'), atom('F'), atom('F'), atom('F')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1), bond(0, 5, 1), bond(0, 6, 1)],
    },
  },
  {
    id: 'h3ccch', formula: 'C3H4', displayFormula: 'HC≡C-CH₃',
    name: 'пропин', molarMass: mm([["C",3],["H",4]]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('C'), atom('C'), atom('C'), atom('H'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 3), bond(1, 2, 1), bond(0, 3, 1), bond(2, 4, 1), bond(2, 5, 1), bond(2, 6, 1)],
    },
  },
  {
    id: 'cf4', formula: 'CF4', displayFormula: 'CF₄',
    name: 'тетрафторид углерода', molarMass: mm([["C",1],["F",4]]),
    class: 'simple',
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('C'), atom('F'), atom('F'), atom('F'), atom('F')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1)],
    },
  },
  {
    id: 'sf4', formula: 'SF4', displayFormula: 'SF₄',
    name: 'фторид серы (IV)', molarMass: mm([["S",1],["F",4]]),
    class: 'simple',
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('S'), atom('F'), atom('F'), atom('F'), atom('F')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1)],
    },
  },
  {
    id: 'csf', formula: 'CsF', displayFormula: 'CsF',
    name: 'фторид цезия', molarMass: mm([["Cs",1],["F",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Cs'), atom('F')],
      bonds: [bond(0, 1, 1, 'ionic')],
    },
  },
  {
    id: 'cds', formula: 'CdS', displayFormula: 'CdS',
    name: 'сульфид кадмия', molarMass: mm([["Cd",1],["S",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Cd'), atom('S')],
      bonds: [bond(0, 1, 1, 'ionic')],
    },
  },
  {
    id: 'tli', formula: 'TlI', displayFormula: 'TlI',
    name: 'йодид таллия(I)', molarMass: mm([["Tl",1],["I",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Tl'), atom('I')],
      bonds: [bond(0, 1, 1, 'ionic')],
    },
  },
  {
    id: 'rbi', formula: 'RbI', displayFormula: 'RbI',
    name: 'йодид рубидия', molarMass: mm([["Rb",1],["I",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Rb'), atom('I')],
      bonds: [bond(0, 1, 1, 'ionic')],
    },
  },
  {
    id: 'ch2cl2', formula: 'CH2Cl2', displayFormula: 'CH₂Cl₂',
    name: 'дихлорметан', molarMass: mm([["C",1],["H",2],["Cl",2]]),
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('C'), atom('H'), atom('H'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1)],
    },
  },
  {
    id: 'cucl', formula: 'CuCl', displayFormula: 'CuCl',
    name: 'хлорид меди(I)', molarMass: mm([["Cu",1],["Cl",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Cu'), atom('Cl')],
      bonds: [bond(0, 1, 1, 'ionic')],
    },
  },
  {
    id: 'ch3cl', formula: 'CH3Cl', displayFormula: 'CH₃Cl',
    name: 'хлорметан', molarMass: mm([["C",1],["H",3],["Cl",1]]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('C'), atom('H'), atom('H'), atom('H'), atom('Cl')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1)],
    },
  },
  {
    id: 'pbbr2', formula: 'PbBr2', displayFormula: 'PbBr₂',
    name: 'бромид свинца(II)', molarMass: mm([["Pb",1],["Br",2]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Pb'), atom('Br'), atom('Br')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(0, 2, 1, 'ionic')],
    },
  },
  {
    id: 'cdoh2', formula: 'Cd(OH)2', displayFormula: 'Cd(OH)₂',
    name: 'гидроксид кадмия', molarMass: mm([["Cd",1],["O",2],["H",2]]),
    class: 'base',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Cd'), atom('O'), atom('H'), atom('O'), atom('H')],
      bonds: [bond(0, 1, 2, 'ionic'), bond(0, 3, 2, 'ionic'), bond(1, 2, 1), bond(3, 4, 1)],
    },
  },
  {
    id: 'cah2', formula: 'CaH2', displayFormula: 'CaH₂',
    name: 'гидрид кальция', molarMass: mm([["Ca",1],["H",2]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Ca'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(0, 2, 1, 'ionic')],
    },
  },
  {
    id: 'nh2nh2', formula: 'N2H4', displayFormula: 'NH₂NH₂',
    name: 'гидразин', molarMass: mm([["N",2],["H",4]]),
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('N'), atom('H'), atom('N'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 1), bond(2, 3, 1), bond(2, 4, 1), bond(2, 5, 1), bond(0, 2, 1)],
    },
  },
  {
    id: 'csoh', formula: 'CsOH', displayFormula: 'CsOH',
    name: 'гидроксид цезия', molarMass: mm([["Cs",1],["O",1],["H",1]]),
    class: 'base',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Cs'), atom('O'), atom('H')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(1, 2, 1)],
    },
  },
  {
    id: 'if3', formula: 'IF3', displayFormula: 'IF₃',
    name: 'йод трифторид', molarMass: mm([["I",1],["F",3]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('I'), atom('F'), atom('F'), atom('F')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1)],
    },
  },
  {
    id: 'la', formula: 'La', displayFormula: 'La',
    name: 'лантан', molarMass: mm([["La",1]]),
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('La')],
      bonds: [],
    },
  },
  {
    id: 'mncl64', formula: 'MnCl2', displayFormula: 'MnCl₂',
    name: 'хлорид марганца(II)', molarMass: mm([["Mn",1],["Cl",2]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Mn'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(0, 2, 1, 'ionic')],
    },
  },
  {
    id: 'nametinoxide', formula: 'SnO2', displayFormula: 'SnO₂',
    name: 'оксид олова(IV)', molarMass: mm([["Sn",1],["O",2]]),
    class: 'oxide',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Sn'), atom('O'), atom('O')],
      bonds: [bond(0, 1, 2), bond(0, 2, 2)],
    },
  },
  {
    id: 'bi', formula: 'Bi', displayFormula: 'Bi',
    name: 'висмут', molarMass: mm([["Bi",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Bi')],
      bonds: [],
    },
  },
  {
    id: 'u', formula: 'U', displayFormula: 'U',
    name: 'Уран', molarMass: mm([["U",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('U')],
      bonds: [],
    },
  },
  {
    id: 'am', formula: 'Am', displayFormula: 'Am',
    name: 'Америций', molarMass: mm([["Am",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Am')],
      bonds: [],
    },
  },
  {
    id: 'rh', formula: 'Rh', displayFormula: 'Rh',
    name: 'Родий', molarMass: mm([["Rh",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Rh')],
      bonds: [],
    },
  },
  {
    id: 'eu', formula: 'Eu', displayFormula: 'Eu',
    name: 'Европий', molarMass: mm([["Eu",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Eu')],
      bonds: [],
    },
  },
  {
    id: 'tb', formula: 'Tb', displayFormula: 'Tb',
    name: 'Тербий', molarMass: mm([["Tb",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Tb')],
      bonds: [],
    },
  },
  {
    id: 're', formula: 'Re', displayFormula: 'Re',
    name: 'Рений', molarMass: mm([["Re",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Re')],
      bonds: [],
    },
  },
  {
    id: 'crcl3', formula: 'CrCl3', displayFormula: 'CrCl₃',
    name: 'Хлорид хрома(III)', molarMass: mm([["Cr",1],["Cl",3]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Cr'), atom('Cl'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(0, 2, 1, 'ionic'), bond(0, 3, 1, 'ionic')],
    },
  },
  {
    id: 'srh2po42', formula: 'Sr(H2PO4)2', displayFormula: 'Sr(H₂PO₄)₂',
    name: 'Дигидрофосфат стронция', molarMass: mm([["Sr",1],["P",2],["O",8],["H",4]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Sr'), atom('P'), atom('O'), atom('O'), atom('O'), atom('O'), atom('H'), atom('H'), atom('P'), atom('O'), atom('O'), atom('O'), atom('O'), atom('H'), atom('H')],
      bonds: [bond(1, 2, 2), bond(1, 3, 1), bond(1, 4, 1), bond(1, 5, 1), bond(3, 6, 1), bond(4, 7, 1), bond(0, 5, 1, 'ionic'), bond(8, 9, 2), bond(8, 10, 1), bond(8, 11, 1), bond(8, 12, 1), bond(10, 13, 1), bond(11, 14, 1), bond(0, 12, 1, 'ionic')],
    },
  },
  {
    id: 'mgc2h3o22', formula: 'Mg(C2H3O2)2', displayFormula: 'Mg(C₂H₃O₂)₂',
    name: 'Ацетат магния', molarMass: mm([["Mg",1],["C",4],["O",4],["H",6]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Mg'), atom('C'), atom('C'), atom('O'), atom('O'), atom('H'), atom('H'), atom('H'), atom('C'), atom('C'), atom('O'), atom('O'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(1, 2, 1), bond(2, 3, 2), bond(2, 4, 1), bond(0, 4, 1, 'ionic'), bond(1, 5, 1), bond(1, 6, 1), bond(1, 7, 1), bond(8, 9, 1), bond(9, 10, 2), bond(9, 11, 1), bond(0, 11, 1, 'ionic'), bond(8, 12, 1), bond(8, 13, 1), bond(8, 14, 1)],
    },
  },
  {
    id: 'n2cl4', formula: 'N2Cl4', displayFormula: 'N₂Cl₄',
    name: 'Тетрахлорид азота', molarMass: mm([["N",2],["Cl",4]]),
    structure: {
      atoms: [atom('N'), atom('N'), atom('Cl'), atom('Cl'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(1, 4, 1), bond(1, 5, 1)],
    },
  },
  {
    id: 'alf3', formula: 'AlF3', displayFormula: 'AlF₃',
    name: 'Фторид алюминия', molarMass: mm([["Al",1],["F",3]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Al'), atom('F'), atom('F'), atom('F')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(0, 2, 1, 'ionic'), bond(0, 3, 1, 'ionic')],
    },
  },
  {
    id: 'rb2o', formula: 'Rb2O', displayFormula: 'Rb₂O',
    name: 'Оксид рубидия', molarMass: mm([["Rb",2],["O",1]]),
    class: 'oxide',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Rb'), atom('Rb'), atom('O')],
      bonds: [bond(0, 2, 1, 'ionic'), bond(1, 2, 1, 'ionic')],
    },
  },
  {
    id: 'bcl3', formula: 'BCl3', displayFormula: 'BCl₃',
    name: 'Хлорид бора', molarMass: mm([["B",1],["Cl",3]]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('B'), atom('Cl'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1)],
    },
  },
  {
    id: 'rbbr', formula: 'RbBr', displayFormula: 'RbBr',
    name: 'Бромид рубидия', molarMass: mm([["Rb",1],["Br",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Rb'), atom('Br')],
      bonds: [bond(0, 1, 1, 'ionic')],
    },
  },
  {
    id: 'albr3', formula: 'AlBr3', displayFormula: 'AlBr₃',
    name: 'Бромид алюминия', molarMass: mm([["Al",1],["Br",3]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Al'), atom('Br'), atom('Br'), atom('Br')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1)],
    },
  },
  {
    id: 'naclo4', formula: 'NaClO4', displayFormula: 'NaClO₄',
    name: 'Перхлорат натрия', molarMass: mm([["Na",1],["Cl",1],["O",4]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Na'), atom('Cl'), atom('O'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(1, 2, 2), bond(1, 3, 2), bond(1, 4, 2), bond(1, 5, 1), bond(0, 5, 1, 'ionic')],
    },
  },
  {
    id: 'na2so3', formula: 'Na2SO3', displayFormula: 'Na₂SO₃',
    name: 'Сульфит натрия', molarMass: mm([["Na",2],["S",1],["O",3]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Na'), atom('Na'), atom('S'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(2, 3, 2), bond(2, 4, 1), bond(2, 5, 1), bond(0, 4, 1, 'ionic'), bond(1, 5, 1, 'ionic')],
    },
  },
  {
    id: 'snf4', formula: 'SnF4', displayFormula: 'SnF₄',
    name: 'Фторид олова(IV)', molarMass: mm([["Sn",1],["F",4]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Sn'), atom('F'), atom('F'), atom('F'), atom('F')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(0, 2, 1, 'ionic'), bond(0, 3, 1, 'ionic'), bond(0, 4, 1, 'ionic')],
    },
  },
  {
    id: 'moo3', formula: 'MoO3', displayFormula: 'MoO₃',
    name: 'Оксид молибдена(VI)', molarMass: mm([["Mo",1],["O",3]]),
    class: 'oxide',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Mo'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(0, 1, 2), bond(0, 2, 2), bond(0, 3, 2)],
    },
  },
  {
    id: 'cu2oh2co3', formula: 'Cu2(OH)2CO3', displayFormula: 'Cu₂(OH)₂CO₃',
    name: 'Гидроксокарбонат меди(II) (малахит)', molarMass: mm([["Cu",2],["O",5],["H",2],["C",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Cu'), atom('Cu'), atom('O'), atom('H'), atom('O'), atom('H'), atom('C'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(2, 3, 1), bond(4, 5, 1), bond(6, 7, 2), bond(6, 8, 1), bond(6, 9, 1), bond(0, 2, 1, 'ionic'), bond(1, 4, 1, 'ionic'), bond(0, 8, 1, 'ionic'), bond(1, 9, 1, 'ionic')],
    },
  },
  {
    id: 'c2hbrclf3', formula: 'C2HBrClF3', displayFormula: 'C₂HBrClF₃',
    name: 'Галотан', molarMass: mm([["C",2],["Br",1],["Cl",1],["F",3],["H",1]]),
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('C'), atom('C'), atom('Br'), atom('Cl'), atom('F'), atom('F'), atom('F'), atom('H')],
      bonds: [bond(0, 1, 1), bond(1, 2, 1), bond(1, 3, 1), bond(0, 4, 1), bond(0, 5, 1), bond(0, 6, 1), bond(1, 7, 1)],
    },
  },
  {
    id: 'c6h13no2', formula: 'C6H13NO2', displayFormula: 'C₆H₁₃NO₂',
    name: 'Лейцин', molarMass: mm([["C",6],["O",2],["H",13],["N",1]]),
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('C'), atom('O'), atom('O'), atom('H'), atom('C'), atom('H'), atom('N'), atom('H'), atom('H'), atom('C'), atom('H'), atom('H'), atom('C'), atom('H'), atom('C'), atom('H'), atom('H'), atom('H'), atom('C'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 2), bond(0, 2, 1), bond(2, 3, 1), bond(0, 4, 1), bond(4, 5, 1), bond(4, 6, 1), bond(6, 7, 1), bond(6, 8, 1), bond(4, 9, 1), bond(9, 10, 1), bond(9, 11, 1), bond(9, 12, 1), bond(12, 13, 1), bond(12, 14, 1), bond(14, 15, 1), bond(14, 16, 1), bond(14, 17, 1), bond(12, 18, 1), bond(18, 19, 1), bond(18, 20, 1), bond(18, 21, 1)],
    },
  },
  {
    id: 'al2s3', formula: 'Al2S3', displayFormula: 'Al₂S₃',
    name: 'Сульфид алюминия', molarMass: mm([["Al",2],["S",3]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Al'), atom('Al'), atom('S'), atom('S'), atom('S')],
      bonds: [bond(0, 2, 1, 'ionic'), bond(0, 3, 1, 'ionic'), bond(0, 4, 1, 'ionic'), bond(1, 4, 1, 'ionic')],
    },
  },
  {
    id: 'na2po3f', formula: 'Na2PO3F', displayFormula: 'Na₂PO₃F',
    name: 'Монофторфосфат натрия', molarMass: mm([["Na",2],["P",1],["O",3],["F",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Na'), atom('Na'), atom('P'), atom('O'), atom('O'), atom('O'), atom('F')],
      bonds: [bond(2, 3, 2), bond(2, 4, 1), bond(2, 5, 1), bond(2, 6, 1), bond(0, 4, 1, 'ionic'), bond(1, 5, 1, 'ionic')],
    },
  },
  {
    id: 'hn3', formula: 'HN3', displayFormula: 'HN₃',
    name: 'Азотистая кислота (гидразойная)', molarMass: mm([["H",1],["N",3]]),
    class: 'acid',
    structure: {
      atoms: [atom('H'), atom('N'), atom('N'), atom('N')],
      bonds: [bond(0, 1, 1), bond(1, 2, 2), bond(2, 3, 2)],
    },
  },
  {
    id: 'nh42cr2o7', formula: '(NH4)2Cr2O7', displayFormula: '(NH₄)₂Cr₂O₇',
    name: 'Дихромат аммония', molarMass: mm([["N",2],["H",8],["Cr",2],["O",7]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('N'), atom('H'), atom('H'), atom('H'), atom('H'), atom('N'), atom('H'), atom('H'), atom('H'), atom('H'), atom('Cr'), atom('Cr'), atom('O'), atom('O'), atom('O'), atom('O'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1), bond(5, 6, 1), bond(5, 7, 1), bond(5, 8, 1), bond(5, 9, 1), bond(10, 12, 2), bond(10, 13, 2), bond(10, 14, 1), bond(10, 15, 1), bond(14, 11, 1), bond(11, 16, 2), bond(11, 17, 2), bond(11, 18, 1), bond(0, 15, 1, 'ionic'), bond(5, 18, 1, 'ionic')],
    },
  },
  {
    id: 'ptcl4', formula: 'PtCl4', displayFormula: 'PtCl₄',
    name: 'Хлорид платины(IV)', molarMass: mm([["Pt",1],["Cl",4]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Pt'), atom('Cl'), atom('Cl'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(0, 2, 1, 'ionic'), bond(0, 3, 1, 'ionic'), bond(0, 4, 1, 'ionic')],
    },
  },
  {
    id: 'nai', formula: 'NaI', displayFormula: 'NaI',
    name: 'Иодид натрия', molarMass: mm([["Na",1],["I",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Na'), atom('I')],
      bonds: [bond(0, 1, 1, 'ionic')],
    },
  },
  {
    id: 'gdcl3', formula: 'GdCl3', displayFormula: 'GdCl₃',
    name: 'Хлорид гадолиния', molarMass: mm([["Gd",1],["Cl",3]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Gd'), atom('Cl'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(0, 2, 1, 'ionic'), bond(0, 3, 1, 'ionic')],
    },
  },
  {
    id: 'in2s3', formula: 'In2S3', displayFormula: 'In₂S₃',
    name: 'Сульфид индия(III)', molarMass: mm([["In",2],["S",3]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('In'), atom('In'), atom('S'), atom('S'), atom('S')],
      bonds: [bond(0, 2, 1, 'ionic'), bond(0, 3, 1, 'ionic'), bond(0, 4, 1, 'ionic'), bond(1, 4, 1, 'ionic')],
    },
  },
  {
    id: 'clno2', formula: 'ClNO2', displayFormula: 'ClNO₂',
    name: 'Хлорид нитроила', molarMass: mm([["Cl",1],["N",1],["O",2]]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('Cl'), atom('N'), atom('O'), atom('O')],
      bonds: [bond(0, 1, 1), bond(1, 2, 2), bond(1, 3, 1)],
    },
  },
  {
    id: 'na2s', formula: 'Na2S', displayFormula: 'Na₂S',
    name: 'Сульфид натрия', molarMass: mm([["Na",2],["S",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Na'), atom('Na'), atom('S')],
      bonds: [bond(0, 2, 1, 'ionic'), bond(1, 2, 1, 'ionic')],
    },
  },
  {
    id: 'k2s4o6', formula: 'K2S4O6', displayFormula: 'K₂S₄O₆',
    name: 'Тетратионат калия', molarMass: mm([["K",2],["S",4],["O",6]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('K'), atom('K'), atom('S'), atom('S'), atom('S'), atom('S'), atom('O'), atom('O'), atom('O'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(2, 6, 2), bond(2, 7, 2), bond(2, 8, 1), bond(8, 0, 1, 'ionic'), bond(2, 3, 1), bond(3, 4, 1), bond(4, 5, 1), bond(5, 9, 2), bond(5, 10, 2), bond(5, 11, 1), bond(11, 1, 1, 'ionic')],
    },
  },
  {
    id: 'srno32', formula: 'Sr(NO3)2', displayFormula: 'Sr(NO₃)₂',
    name: 'Нитрат стронция', molarMass: mm([["Sr",1],["N",2],["O",6]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Sr'), atom('N'), atom('O'), atom('O'), atom('O'), atom('N'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(1, 2, 2), bond(1, 3, 1), bond(1, 4, 1), bond(0, 3, 1, 'ionic'), bond(5, 6, 2), bond(5, 7, 1), bond(5, 8, 1), bond(0, 7, 1, 'ionic')],
    },
  },
  {
    id: 'lihco3', formula: 'LiHCO3', displayFormula: 'LiHCO₃',
    name: 'Гидрокарбонат лития', molarMass: mm([["Li",1],["C",1],["O",3],["H",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Li'), atom('C'), atom('O'), atom('O'), atom('O'), atom('H')],
      bonds: [bond(1, 2, 2), bond(1, 3, 1), bond(1, 4, 1), bond(4, 5, 1), bond(0, 3, 1, 'ionic')],
    },
  },
  {
    id: 'cac2h5co22', formula: 'Ca(C2H5CO2)2', displayFormula: 'Ca(C₂H₅CO₂)₂',
    name: 'Пропионат кальция', molarMass: mm([["Ca",1],["C",6],["O",4],["H",10]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Ca'), atom('C'), atom('O'), atom('O'), atom('C'), atom('C'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('C'), atom('O'), atom('O'), atom('C'), atom('C'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(1, 2, 2), bond(1, 3, 1), bond(0, 3, 1, 'ionic'), bond(1, 4, 1), bond(4, 5, 1), bond(4, 6, 1), bond(4, 7, 1), bond(5, 8, 1), bond(5, 9, 1), bond(5, 10, 1), bond(11, 12, 2), bond(11, 13, 1), bond(0, 13, 1, 'ionic'), bond(11, 14, 1), bond(14, 15, 1), bond(14, 16, 1), bond(14, 17, 1), bond(15, 18, 1), bond(15, 19, 1), bond(15, 20, 1)],
    },
  },
  {
    id: 'gacl3', formula: 'GaCl3', displayFormula: 'GaCl₃',
    name: 'Хлорид галлия', molarMass: mm([["Ga",1],["Cl",3]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Ga'), atom('Cl'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1)],
    },
  },
  {
    id: 'kcn', formula: 'KCN', displayFormula: 'KCN',
    name: 'Цианид калия', molarMass: mm([["K",1],["C",1],["N",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('K'), atom('C'), atom('N')],
      bonds: [bond(1, 2, 3), bond(0, 2, 1, 'ionic')],
    },
  },
  {
    id: 'li3n', formula: 'Li3N', displayFormula: 'Li₃N',
    name: 'Нитрид лития', molarMass: mm([["Li",3],["N",1]]),
    stateAtSTP: 'solid',
    unverified: true,
    structure: {
      atoms: [atom('Li'), atom('Li'), atom('Li'), atom('N')],
      bonds: [bond(0, 3, 1, 'ionic'), bond(1, 3, 1, 'ionic'), bond(2, 3, 1, 'ionic')],
    },
  },
  {
    id: 'uo2no32', formula: 'UO2(NO3)2', displayFormula: 'UO₂(NO₃)₂',
    name: 'Нитрат уранила', molarMass: mm([["U",1],["O",8],["N",2]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('U'), atom('O'), atom('O'), atom('N'), atom('O'), atom('O'), atom('O'), atom('N'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(0, 1, 2), bond(0, 2, 2), bond(3, 4, 2), bond(3, 5, 1), bond(3, 6, 1), bond(7, 8, 2), bond(7, 9, 1), bond(7, 10, 1), bond(0, 5, 1, 'ionic'), bond(0, 9, 1, 'ionic')],
    },
  },
  {
    id: 'alpo4', formula: 'AlPO4', displayFormula: 'AlPO₄',
    name: 'Фосфат алюминия', molarMass: mm([["Al",1],["P",1],["O",4]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Al'), atom('P'), atom('O'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(1, 2, 2), bond(1, 3, 1), bond(1, 4, 1), bond(1, 5, 1), bond(0, 3, 1, 'ionic'), bond(0, 4, 1, 'ionic'), bond(0, 5, 1, 'ionic')],
    },
  },
  {
    id: 'bac2o4', formula: 'BaC2O4', displayFormula: 'BaC₂O₄',
    name: 'Оксалат бария', molarMass: mm([["Ba",1],["C",2],["O",4]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Ba'), atom('C'), atom('C'), atom('O'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(1, 3, 2), bond(1, 4, 1), bond(2, 5, 2), bond(2, 6, 1), bond(1, 2, 1), bond(0, 4, 1, 'ionic'), bond(0, 6, 1, 'ionic')],
    },
  },
  {
    id: 'pb3oh2co32', formula: 'Pb3(OH)2(CO3)2', displayFormula: 'Pb₃(OH)₂(CO₃)₂',
    name: 'Белый свинец (гидроксокарбонат свинца)', molarMass: mm([["Pb",3],["O",8],["H",2],["C",2]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Pb'), atom('Pb'), atom('Pb'), atom('O'), atom('H'), atom('O'), atom('H'), atom('C'), atom('O'), atom('O'), atom('O'), atom('C'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(3, 4, 1), bond(5, 6, 1), bond(7, 8, 2), bond(7, 9, 1), bond(7, 10, 1), bond(11, 12, 2), bond(11, 13, 1), bond(11, 14, 1), bond(0, 3, 1, 'ionic'), bond(1, 5, 1, 'ionic'), bond(0, 9, 1, 'ionic'), bond(1, 10, 1, 'ionic'), bond(1, 13, 1, 'ionic'), bond(2, 14, 1, 'ionic')],
    },
  },
  {
    id: 'uo2c2o4', formula: 'UO2(C2O4)', displayFormula: 'UO₂(C₂O₄)',
    name: 'Оксалат уранила', molarMass: mm([["U",1],["O",6],["C",2]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('U'), atom('O'), atom('O'), atom('C'), atom('C'), atom('O'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(0, 1, 2), bond(0, 2, 2), bond(3, 5, 2), bond(3, 6, 1), bond(4, 7, 2), bond(4, 8, 1), bond(3, 4, 1), bond(0, 6, 1, 'ionic'), bond(0, 8, 1, 'ionic')],
    },
  },
  {
    id: 'hgno32', formula: 'Hg(NO3)2', displayFormula: 'Hg(NO₃)₂',
    name: 'Нитрат ртути(II)', molarMass: mm([["Hg",1],["N",2],["O",6]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Hg'), atom('N'), atom('O'), atom('O'), atom('O'), atom('N'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(1, 2, 2), bond(1, 3, 1), bond(1, 4, 1), bond(0, 3, 1, 'ionic'), bond(5, 6, 2), bond(5, 7, 1), bond(5, 8, 1), bond(0, 7, 1, 'ionic')],
    },
  },
  {
    id: 'gabr3', formula: 'GaBr3', displayFormula: 'GaBr₃',
    name: 'Бромид галлия', molarMass: mm([["Ga",1],["Br",3]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Ga'), atom('Br'), atom('Br'), atom('Br')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1)],
    },
  },
  {
    id: 'c2o4h2', formula: 'C2O4H2', displayFormula: 'C₂H₂O₄',
    name: 'Оксаловая (щавелевая) кислота', molarMass: mm([["C",2],["O",4],["H",2]]),
    class: 'acid',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('C'), atom('C'), atom('O'), atom('O'), atom('O'), atom('O'), atom('H'), atom('H')],
      bonds: [bond(0, 2, 2), bond(0, 3, 1), bond(1, 4, 2), bond(1, 5, 1), bond(0, 1, 1), bond(3, 6, 1), bond(5, 7, 1)],
    },
  },
  {
    id: 'wcl6', formula: 'WCl6', displayFormula: 'WCl₆',
    name: 'Хлорид вольфрама(VI)', molarMass: mm([["W",1],["Cl",6]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('W'), atom('Cl'), atom('Cl'), atom('Cl'), atom('Cl'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1), bond(0, 5, 1), bond(0, 6, 1)],
    },
  },
  {
    id: 'w', formula: 'W', displayFormula: 'W',
    name: 'Вольфрам', molarMass: mm([["W",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('W')],
      bonds: [],
    },
  },
  {
    id: 'oso4', formula: 'OsO4', displayFormula: 'OsO₄',
    name: 'Тетраоксид осмия', molarMass: mm([["Os",1],["O",4]]),
    class: 'oxide',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Os'), atom('O'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(0, 1, 2), bond(0, 2, 2), bond(0, 3, 2), bond(0, 4, 2)],
    },
  },
  {
    id: 'sno', formula: 'SnO', displayFormula: 'SnO',
    name: 'Оксид олова(II)', molarMass: mm([["Sn",1],["O",1]]),
    class: 'oxide',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Sn'), atom('O')],
      bonds: [bond(0, 1, 1, 'ionic')],
    },
  },
  {
    id: 'kr', formula: 'Kr', displayFormula: 'Kr',
    name: 'Криптон', molarMass: mm([["Kr",1]]),
    class: 'simple',
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('Kr')],
      bonds: [],
    },
  },
  {
    id: 'fe2so43', formula: 'Fe2(SO4)3', displayFormula: 'Fe₂(SO₄)₃',
    name: 'Сульфат железа(III)', molarMass: mm([["Fe",2],["S",3],["O",12]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Fe'), atom('Fe'), atom('S'), atom('O'), atom('O'), atom('O'), atom('O'), atom('S'), atom('O'), atom('O'), atom('O'), atom('O'), atom('S'), atom('O'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(2, 3, 2), bond(2, 4, 2), bond(2, 5, 1), bond(2, 6, 1), bond(7, 8, 2), bond(7, 9, 2), bond(7, 10, 1), bond(7, 11, 1), bond(12, 13, 2), bond(12, 14, 2), bond(12, 15, 1), bond(12, 16, 1), bond(0, 5, 1, 'ionic'), bond(0, 10, 1, 'ionic'), bond(0, 15, 1, 'ionic'), bond(1, 6, 1, 'ionic'), bond(1, 11, 1, 'ionic'), bond(1, 16, 1, 'ionic')],
    },
  },
  {
    id: 'nh43po4', formula: '(NH4)3PO4', displayFormula: '(NH₄)₃PO₄',
    name: 'Фосфат аммония', molarMass: mm([["N",3],["H",12],["P",1],["O",4]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('N'), atom('H'), atom('H'), atom('H'), atom('H'), atom('N'), atom('H'), atom('H'), atom('H'), atom('H'), atom('N'), atom('H'), atom('H'), atom('H'), atom('H'), atom('P'), atom('O'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1), bond(5, 6, 1), bond(5, 7, 1), bond(5, 8, 1), bond(5, 9, 1), bond(10, 11, 1), bond(10, 12, 1), bond(10, 13, 1), bond(10, 14, 1), bond(15, 16, 2), bond(15, 17, 1), bond(15, 18, 1), bond(15, 19, 1), bond(0, 17, 1, 'ionic'), bond(5, 18, 1, 'ionic'), bond(10, 19, 1, 'ionic')],
    },
  },
  {
    id: 'mgs', formula: 'MgS', displayFormula: 'MgS',
    name: 'Сульфид магния', molarMass: mm([["Mg",1],["S",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Mg'), atom('S')],
      bonds: [bond(0, 1, 1, 'ionic')],
    },
  },
  {
    id: 'p2', formula: 'P2', displayFormula: 'P₂',
    name: 'Двухатомный фосфор (P2)', molarMass: mm([["P",2]]),
    class: 'simple',
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('P'), atom('P')],
      bonds: [bond(0, 1, 3)],
    },
  },
  {
    id: 'hnnh', formula: 'HNNH', displayFormula: 'H₂N₂',
    name: 'Диазен (диимид)', molarMass: mm([["H",2],["N",2]]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('H'), atom('N'), atom('N'), atom('H')],
      bonds: [bond(0, 1, 1), bond(1, 2, 2), bond(2, 3, 1)],
    },
  },
  {
    id: 'asf3', formula: 'AsF3', displayFormula: 'AsF₃',
    name: 'Фторид мышьяка(III)', molarMass: mm([["As",1],["F",3]]),
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('As'), atom('F'), atom('F'), atom('F')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1)],
    },
  },
  {
    id: 'clcn', formula: 'ClCN', displayFormula: 'ClCN',
    name: 'Хлорциан (цианогенхлорид)', molarMass: mm([["Cl",1],["C",1],["N",1]]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('Cl'), atom('C'), atom('N')],
      bonds: [bond(0, 1, 1), bond(1, 2, 3)],
    },
  },
  {
    id: 'cl2bbcl2', formula: 'Cl2BBCl2', displayFormula: 'B₂Cl₄',
    name: 'Тетрахлорид дибора', molarMass: mm([["Cl",4],["B",2]]),
    structure: {
      atoms: [atom('Cl'), atom('Cl'), atom('B'), atom('B'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 2, 1), bond(1, 2, 1), bond(2, 3, 1), bond(3, 4, 1), bond(3, 5, 1)],
    },
  },
  {
    id: 'sbh3', formula: 'SbH3', displayFormula: 'SbH₃',
    name: 'Стибин', molarMass: mm([["Sb",1],["H",3]]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('Sb'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1)],
    },
  },
  {
    id: 'hcccch', formula: 'HCCCCH', displayFormula: 'C₄H₂',
    name: 'Диацетилен', molarMass: mm([["C",4],["H",2]]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('C'), atom('C'), atom('C'), atom('C'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 3), bond(1, 2, 1), bond(2, 3, 3), bond(0, 4, 1), bond(3, 5, 1)],
    },
  },
  {
    id: 'c3h7no3', formula: 'C3H7NO3', displayFormula: 'C₃H₇NO₃',
    name: 'Серин', molarMass: mm([["C",3],["O",3],["H",7],["N",1]]),
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('C'), atom('O'), atom('O'), atom('H'), atom('C'), atom('H'), atom('N'), atom('H'), atom('H'), atom('C'), atom('H'), atom('H'), atom('O'), atom('H')],
      bonds: [bond(0, 1, 2), bond(0, 2, 1), bond(2, 3, 1), bond(0, 4, 1), bond(4, 5, 1), bond(4, 6, 1), bond(6, 7, 1), bond(6, 8, 1), bond(4, 9, 1), bond(9, 10, 1), bond(9, 11, 1), bond(9, 12, 1), bond(12, 13, 1)],
    },
  },
  {
    id: 'c3h4o3', formula: 'C3H4O3', displayFormula: 'C₃H₄O₃',
    name: 'Пирувовая (пировиноградная) кислота', molarMass: mm([["C",3],["O",3],["H",4]]),
    class: 'acid',
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('C'), atom('C'), atom('C'), atom('O'), atom('O'), atom('O'), atom('H'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 1), bond(1, 2, 1), bond(1, 3, 2), bond(2, 4, 2), bond(2, 5, 1), bond(5, 6, 1), bond(0, 7, 1), bond(0, 8, 1), bond(0, 9, 1)],
    },
  },
  {
    id: 'ch3i', formula: 'CH3I', displayFormula: 'CH₃I',
    name: 'Иодметан', molarMass: mm([["C",1],["I",1],["H",3]]),
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('C'), atom('I'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1)],
    },
  },
  {
    id: 'li2o', formula: 'Li2O', displayFormula: 'Li₂O',
    name: 'Оксид лития', molarMass: mm([["Li",2],["O",1]]),
    class: 'oxide',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Li'), atom('Li'), atom('O')],
      bonds: [bond(0, 2, 1, 'ionic'), bond(1, 2, 1, 'ionic')],
    },
  },
  {
    id: 'li2se', formula: 'Li2Se', displayFormula: 'Li₂Se',
    name: 'Селенид лития', molarMass: mm([["Li",2],["Se",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Li'), atom('Li'), atom('Se')],
      bonds: [bond(0, 2, 1, 'ionic'), bond(1, 2, 1, 'ionic')],
    },
  },
  {
    id: 'bas', formula: 'BaS', displayFormula: 'BaS',
    name: 'Сульфид бария', molarMass: mm([["Ba",1],["S",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Ba'), atom('S')],
      bonds: [bond(0, 1, 1, 'ionic')],
    },
  },
  {
    id: 'cas', formula: 'CaS', displayFormula: 'CaS',
    name: 'Сульфид кальция', molarMass: mm([["Ca",1],["S",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Ca'), atom('S')],
      bonds: [bond(0, 1, 1, 'ionic')],
    },
  },
  {
    id: 'cs2s', formula: 'Cs2S', displayFormula: 'Cs₂S',
    name: 'Сульфид цезия', molarMass: mm([["Cs",2],["S",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Cs'), atom('Cs'), atom('S')],
      bonds: [bond(0, 2, 1, 'ionic'), bond(1, 2, 1, 'ionic')],
    },
  },
  {
    id: 'cl2so', formula: 'Cl2SO', displayFormula: 'SOCl₂',
    name: 'Хлорид тионила', molarMass: mm([["S",1],["O",1],["Cl",2]]),
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('S'), atom('O'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 1, 2), bond(0, 2, 1), bond(0, 3, 1)],
    },
  },
  {
    id: 'iof5', formula: 'IOF5', displayFormula: 'IOF₅',
    name: 'Оксопентафторид иода', molarMass: mm([["I",1],["O",1],["F",5]]),
    structure: {
      atoms: [atom('I'), atom('O'), atom('F'), atom('F'), atom('F'), atom('F'), atom('F')],
      bonds: [bond(0, 1, 2), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1), bond(0, 5, 1), bond(0, 6, 1)],
    },
  },
  {
    id: 'cl2seo', formula: 'Cl2SeO', displayFormula: 'SeOCl₂',
    name: 'Хлорид селенила', molarMass: mm([["Se",1],["O",1],["Cl",2]]),
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('Se'), atom('O'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 1, 2), bond(0, 2, 1), bond(0, 3, 1)],
    },
  },
  {
    id: 'f2so', formula: 'F2SO', displayFormula: 'SOF₂',
    name: 'Фторид тионила', molarMass: mm([["S",1],["O",1],["F",2]]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('S'), atom('O'), atom('F'), atom('F')],
      bonds: [bond(0, 1, 2), bond(0, 2, 1), bond(0, 3, 1)],
    },
  },
  {
    id: 'h3ccn', formula: 'H3CCN', displayFormula: 'C₂H₃N',
    name: 'Ацетонитрил', molarMass: mm([["C",2],["N",1],["H",3]]),
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('C'), atom('C'), atom('N'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 1), bond(1, 2, 3), bond(0, 3, 1), bond(0, 4, 1), bond(0, 5, 1)],
    },
  },
  {
    id: 'h2ccch2', formula: 'C3H4', displayFormula: 'C₃H₄',
    name: 'Аллен (пропадиен)', molarMass: mm([["C",3],["H",4]]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('C'), atom('C'), atom('C'), atom('H'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 2), bond(1, 2, 2), bond(0, 3, 1), bond(0, 4, 1), bond(2, 5, 1), bond(2, 6, 1)],
    },
  },
  {
    id: 'k4o3popo3', formula: 'K4P2O7', displayFormula: 'K₄P₂O₇',
    name: 'Пирофосфат калия', molarMass: mm([["K",4],["P",2],["O",7]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('K'), atom('K'), atom('K'), atom('K'), atom('P'), atom('P'), atom('O'), atom('O'), atom('O'), atom('O'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(4, 6, 2), bond(4, 7, 1), bond(4, 8, 1), bond(4, 9, 1), bond(5, 10, 2), bond(5, 11, 1), bond(5, 12, 1), bond(5, 9, 1), bond(0, 7, 1, 'ionic'), bond(1, 8, 1, 'ionic'), bond(2, 11, 1, 'ionic'), bond(3, 12, 1, 'ionic')],
    },
  },
  {
    id: 'li2', formula: 'Li2', displayFormula: 'Li₂',
    name: 'Двухатомный литий (Li2)', molarMass: mm([["Li",2]]),
    class: 'simple',
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('Li'), atom('Li')],
      bonds: [bond(0, 1, 1)],
    },
  },
  {
    id: 'ch3ch2f', formula: 'CH3CH2F', displayFormula: 'C₂H₅F',
    name: 'Фторэтан', molarMass: mm([["C",2],["F",1],["H",5]]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('C'), atom('C'), atom('F'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 1), bond(1, 2, 1), bond(0, 3, 1), bond(0, 4, 1), bond(0, 5, 1), bond(1, 6, 1), bond(1, 7, 1)],
    },
  },
  {
    id: 'ch2f2', formula: 'CH2F2', displayFormula: 'CH₂F₂',
    name: 'Дифторметан', molarMass: mm([["C",1],["F",2],["H",2]]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('C'), atom('F'), atom('F'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1)],
    },
  },
  {
    id: 'uf6', formula: 'UF6', displayFormula: 'UF₆',
    name: 'Фторид урана(VI)', molarMass: mm([["U",1],["F",6]]),
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('U'), atom('F'), atom('F'), atom('F'), atom('F'), atom('F'), atom('F')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1), bond(0, 5, 1), bond(0, 6, 1)],
    },
  },
  {
    id: 'nh4f', formula: 'NH4F', displayFormula: 'NH₄F',
    name: 'Фторид аммония', molarMass: mm([["N",1],["H",4],["F",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('N'), atom('H'), atom('H'), atom('H'), atom('H'), atom('F')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1), bond(0, 5, 1, 'ionic')],
    },
  },
  {
    id: 'mno', formula: 'MnO', displayFormula: 'MnO',
    name: 'Оксид марганца(II)', molarMass: mm([["Mn",1],["O",1]]),
    class: 'oxide',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Mn'), atom('O')],
      bonds: [bond(0, 1, 1, 'ionic')],
    },
  },
  {
    id: 'pd', formula: 'Pd', displayFormula: 'Pd',
    name: 'Палладий', molarMass: mm([["Pd",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Pd')],
      bonds: [],
    },
  },
  {
    id: 'c2h5sh', formula: 'C2H5SH', displayFormula: 'C₂H₆S',
    name: 'Этантиол', molarMass: mm([["C",2],["S",1],["H",6]]),
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('C'), atom('C'), atom('S'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 1), bond(1, 2, 1), bond(2, 3, 1), bond(1, 4, 1), bond(1, 5, 1), bond(0, 6, 1), bond(0, 7, 1), bond(0, 8, 1)],
    },
  },
  {
    id: 'na3po4', formula: 'Na3PO4', displayFormula: 'Na₃PO₄',
    name: 'Фосфат натрия', molarMass: mm([["Na",3],["P",1],["O",4]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Na'), atom('Na'), atom('Na'), atom('P'), atom('O'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(3, 4, 2), bond(3, 5, 1), bond(3, 6, 1), bond(3, 7, 1), bond(0, 5, 1, 'ionic'), bond(1, 6, 1, 'ionic'), bond(2, 7, 1, 'ionic')],
    },
  },
  {
    id: 'cdi2', formula: 'CdI2', displayFormula: 'CdI₂',
    name: 'Иодид кадмия', molarMass: mm([["Cd",1],["I",2]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Cd'), atom('I'), atom('I')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(0, 2, 1, 'ionic')],
    },
  },
  {
    id: 'ch3chch2', formula: 'C3H6', displayFormula: 'C₃H₆',
    name: 'Пропен (пропилен)', molarMass: mm([["C",3],["H",6]]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('C'), atom('C'), atom('C'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 2), bond(1, 2, 1), bond(0, 3, 1), bond(0, 4, 1), bond(1, 5, 1), bond(2, 6, 1), bond(2, 7, 1), bond(2, 8, 1)],
    },
  },
  {
    id: 'cf2clcfcl2', formula: 'CF2ClCFCl2', displayFormula: 'C₂Cl₃F₃',
    name: 'Трихлортрифторэтан', molarMass: mm([["C",2],["F",3],["Cl",3]]),
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('C'), atom('C'), atom('F'), atom('F'), atom('Cl'), atom('F'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1), bond(1, 5, 1), bond(1, 6, 1), bond(1, 7, 1)],
    },
  },
  {
    id: 'c3h5n3o9', formula: 'C3H5N3O9', displayFormula: 'C₃H₅N₃O₉',
    name: 'Нитроглицерин', molarMass: mm([["C",3],["H",5],["O",9],["N",3]]),
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('C'), atom('C'), atom('C'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('O'), atom('N'), atom('O'), atom('O'), atom('O'), atom('N'), atom('O'), atom('O'), atom('O'), atom('N'), atom('O'), atom('O')],
      bonds: [bond(0, 1, 1), bond(1, 2, 1), bond(0, 3, 1), bond(0, 4, 1), bond(1, 5, 1), bond(2, 6, 1), bond(2, 7, 1), bond(0, 8, 1), bond(8, 9, 1), bond(9, 10, 2), bond(9, 11, 1), bond(1, 12, 1), bond(12, 13, 1), bond(13, 14, 2), bond(13, 15, 1), bond(2, 16, 1), bond(16, 17, 1), bond(17, 18, 2), bond(17, 19, 1)],
    },
  },
  {
    id: 'ch2chchch2', formula: 'C4H6', displayFormula: 'C₄H₆',
    name: '1,3-Бутадиен', molarMass: mm([["C",4],["H",6]]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('C'), atom('C'), atom('C'), atom('C'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 2), bond(1, 2, 1), bond(2, 3, 2), bond(0, 4, 1), bond(0, 5, 1), bond(1, 6, 1), bond(2, 7, 1), bond(3, 8, 1), bond(3, 9, 1)],
    },
  },
  {
    id: 'naclo3', formula: 'NaClO3', displayFormula: 'NaClO₃',
    name: 'Хлорат натрия', molarMass: mm([["Na",1],["Cl",1],["O",3]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Na'), atom('Cl'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(1, 2, 2), bond(1, 3, 2), bond(1, 4, 1), bond(0, 4, 1, 'ionic')],
    },
  },
  {
    id: 'ch3cho', formula: 'CH3CHO', displayFormula: 'C₂H₄O',
    name: 'Ацетальдегид (этаналь)', molarMass: mm([["C",2],["O",1],["H",4]]),
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('C'), atom('C'), atom('O'), atom('H'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 1), bond(1, 2, 2), bond(0, 3, 1), bond(0, 4, 1), bond(0, 5, 1), bond(1, 6, 1)],
    },
  },
  {
    id: 'ba3po42', formula: 'Ba3(PO4)2', displayFormula: 'Ba₃(PO₄)₂',
    name: 'Фосфат бария', molarMass: mm([["Ba",3],["P",2],["O",8]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Ba'), atom('Ba'), atom('Ba'), atom('P'), atom('O'), atom('O'), atom('O'), atom('O'), atom('P'), atom('O'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(3, 4, 2), bond(3, 5, 1), bond(3, 6, 1), bond(3, 7, 1), bond(8, 9, 2), bond(8, 10, 1), bond(8, 11, 1), bond(8, 12, 1), bond(0, 5, 1, 'ionic'), bond(1, 6, 1, 'ionic'), bond(2, 7, 1, 'ionic'), bond(0, 10, 1, 'ionic'), bond(1, 11, 1, 'ionic'), bond(2, 12, 1, 'ionic')],
    },
  },
  {
    id: 'ki3', formula: 'KI3', displayFormula: 'KI₃',
    name: 'Трийодид калия', molarMass: mm([["K",1],["I",3]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('K'), atom('I'), atom('I'), atom('I')],
      bonds: [bond(1, 2, 1), bond(2, 3, 1), bond(0, 3, 1, 'ionic')],
    },
  },
  {
    id: 'baso3', formula: 'BaSO3', displayFormula: 'BaSO₃',
    name: 'Сульфит бария', molarMass: mm([["Ba",1],["S",1],["O",3]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Ba'), atom('S'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(1, 2, 2), bond(1, 3, 1), bond(1, 4, 1), bond(0, 3, 1, 'ionic'), bond(0, 4, 1, 'ionic')],
    },
  },
  {
    id: 's2', formula: 'S2', displayFormula: 'S₂',
    name: 'Двухатомная сера (S2)', molarMass: mm([["S",2]]),
    class: 'simple',
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('S'), atom('S')],
      bonds: [bond(0, 1, 2)],
    },
  },
  {
    id: 'cl2o', formula: 'Cl2O', displayFormula: 'Cl₂O',
    name: 'Оксид хлора(I)', molarMass: mm([["Cl",2],["O",1]]),
    class: 'oxide',
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('Cl'), atom('O'), atom('Cl')],
      bonds: [bond(0, 1, 1), bond(1, 2, 1)],
    },
  },
  {
    id: 'h2te', formula: 'H2Te', displayFormula: 'H₂Te',
    name: 'Теллуроводород', molarMass: mm([["Te",1],["H",2]]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('Te'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1)],
    },
  },
  {
    id: 'nahseo3', formula: 'NaHSeO3', displayFormula: 'NaHSeO₃',
    name: 'Гидроселенит натрия', molarMass: mm([["Na",1],["Se",1],["O",3],["H",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Na'), atom('Se'), atom('O'), atom('O'), atom('H'), atom('O')],
      bonds: [bond(1, 2, 2), bond(1, 3, 1), bond(3, 4, 1), bond(1, 5, 1), bond(0, 5, 1, 'ionic')],
    },
  },
  {
    id: 'hoi', formula: 'HOI', displayFormula: 'HIO',
    name: 'Йодноватистая кислота', molarMass: mm([["H",1],["O",1],["I",1]]),
    class: 'acid',
    structure: {
      atoms: [atom('H'), atom('O'), atom('I')],
      bonds: [bond(0, 1, 1), bond(1, 2, 1)],
    },
  },
  {
    id: 'ch3chohco2h', formula: 'CH3CH(OH)CO2H', displayFormula: 'C₃H₆O₃',
    name: 'Молочная кислота', molarMass: mm([["C",3],["O",3],["H",6]]),
    class: 'acid',
    structure: {
      atoms: [atom('C'), atom('O'), atom('O'), atom('H'), atom('C'), atom('H'), atom('O'), atom('H'), atom('C'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 2), bond(0, 2, 1), bond(2, 3, 1), bond(0, 4, 1), bond(4, 5, 1), bond(4, 6, 1), bond(6, 7, 1), bond(4, 8, 1), bond(8, 9, 1), bond(8, 10, 1), bond(8, 11, 1)],
    },
  },
  {
    id: 'khco2', formula: 'KHCO2', displayFormula: 'KHCO₂',
    name: 'Формиат калия', molarMass: mm([["K",1],["C",1],["O",2],["H",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('K'), atom('C'), atom('O'), atom('O'), atom('H')],
      bonds: [bond(1, 2, 2), bond(1, 3, 1), bond(1, 4, 1), bond(0, 3, 1, 'ionic')],
    },
  },
  {
    id: 'ch3nh3br', formula: 'CH3NH3Br', displayFormula: 'CH₆NBr',
    name: 'Бромид метиламмония', molarMass: mm([["C",1],["N",1],["Br",1],["H",6]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('C'), atom('N'), atom('Br'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 1), bond(0, 3, 1), bond(0, 4, 1), bond(0, 5, 1), bond(1, 6, 1), bond(1, 7, 1), bond(1, 8, 1), bond(1, 2, 1, 'ionic')],
    },
  },
  {
    id: 'nh4br', formula: 'NH4Br', displayFormula: 'NH₄Br',
    name: 'Бромид аммония', molarMass: mm([["N",1],["H",4],["Br",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('N'), atom('H'), atom('H'), atom('H'), atom('H'), atom('Br')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1), bond(0, 5, 1, 'ionic')],
    },
  },
  {
    id: 'pbohcl', formula: 'Pb(OH)Cl', displayFormula: 'Pb(OH)Cl',
    name: 'Хлорид-гидроксид свинца(II)', molarMass: mm([["Pb",1],["O",1],["H",1],["Cl",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Pb'), atom('O'), atom('H'), atom('Cl')],
      bonds: [bond(1, 2, 1), bond(0, 1, 1, 'ionic'), bond(0, 3, 1, 'ionic')],
    },
  },
  {
    id: 'ca3aso42', formula: 'Ca3(AsO4)2', displayFormula: 'Ca₃(AsO₄)₂',
    name: 'Арсенат кальция', molarMass: mm([["Ca",3],["As",2],["O",8]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Ca'), atom('Ca'), atom('Ca'), atom('As'), atom('O'), atom('O'), atom('O'), atom('O'), atom('As'), atom('O'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(3, 4, 2), bond(3, 5, 1), bond(3, 6, 1), bond(3, 7, 1), bond(8, 9, 2), bond(8, 10, 1), bond(8, 11, 1), bond(8, 12, 1), bond(0, 5, 1, 'ionic'), bond(1, 6, 1, 'ionic'), bond(2, 7, 1, 'ionic'), bond(0, 10, 1, 'ionic'), bond(1, 11, 1, 'ionic'), bond(2, 12, 1, 'ionic')],
    },
  },
  {
    id: 'pbs', formula: 'PbS', displayFormula: 'PbS',
    name: 'Сульфид свинца(II)', molarMass: mm([["Pb",1],["S",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Pb'), atom('S')],
      bonds: [bond(0, 1, 1, 'ionic')],
    },
  },
  {
    id: 'coso3', formula: 'CoSO3', displayFormula: 'CoSO₃',
    name: 'Сульфит кобальта(II)', molarMass: mm([["Co",1],["S",1],["O",3]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Co'), atom('S'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(1, 2, 2), bond(1, 3, 1), bond(1, 4, 1), bond(0, 3, 1, 'ionic'), bond(0, 4, 1, 'ionic')],
    },
  },
  {
    id: 'pbco3', formula: 'PbCO3', displayFormula: 'PbCO₃',
    name: 'Карбонат свинца(II)', molarMass: mm([["Pb",1],["C",1],["O",3]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Pb'), atom('C'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(1, 2, 2), bond(1, 3, 1), bond(1, 4, 1), bond(0, 3, 1, 'ionic'), bond(0, 4, 1, 'ionic')],
    },
  },
  {
    id: 'tl2s', formula: 'Tl2S', displayFormula: 'Tl₂S',
    name: 'Сульфид таллия(I)', molarMass: mm([["Tl",2],["S",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Tl'), atom('Tl'), atom('S')],
      bonds: [bond(0, 2, 1, 'ionic'), bond(1, 2, 1, 'ionic')],
    },
  },
  {
    id: 'sr3po42', formula: 'Sr3(PO4)2', displayFormula: 'Sr₃(PO₄)₂',
    name: 'Фосфат стронция', molarMass: mm([["Sr",3],["P",2],["O",8]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Sr'), atom('Sr'), atom('Sr'), atom('P'), atom('O'), atom('O'), atom('O'), atom('O'), atom('P'), atom('O'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(3, 4, 2), bond(3, 5, 1), bond(3, 6, 1), bond(3, 7, 1), bond(8, 9, 2), bond(8, 10, 1), bond(8, 11, 1), bond(8, 12, 1), bond(0, 5, 1, 'ionic'), bond(1, 6, 1, 'ionic'), bond(2, 7, 1, 'ionic'), bond(0, 10, 1, 'ionic'), bond(1, 11, 1, 'ionic'), bond(2, 12, 1, 'ionic')],
    },
  },
  {
    id: 'srso4', formula: 'SrSO4', displayFormula: 'SrSO₄',
    name: 'Сульфат стронция', molarMass: mm([["Sr",1],["S",1],["O",4]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Sr'), atom('S'), atom('O'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(1, 2, 2), bond(1, 3, 2), bond(1, 4, 1), bond(1, 5, 1), bond(0, 4, 1, 'ionic'), bond(0, 5, 1, 'ionic')],
    },
  },
  {
    id: 'laf3', formula: 'LaF3', displayFormula: 'LaF₃',
    name: 'Фторид лантана(III)', molarMass: mm([["La",1],["F",3]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('La'), atom('F'), atom('F'), atom('F')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(0, 2, 1, 'ionic'), bond(0, 3, 1, 'ionic')],
    },
  },
  {
    id: 'baseo4', formula: 'BaSeO4', displayFormula: 'BaSeO₄',
    name: 'Селенат бария', molarMass: mm([["Ba",1],["Se",1],["O",4]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Ba'), atom('Se'), atom('O'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(1, 2, 2), bond(1, 3, 2), bond(1, 4, 1), bond(1, 5, 1), bond(0, 4, 1, 'ionic'), bond(0, 5, 1, 'ionic')],
    },
  },
  {
    id: 'la2moo43', formula: 'La2(MoO4)3', displayFormula: 'La₂(MoO₄)₃',
    name: 'Молибдат лантана(III)', molarMass: mm([["La",2],["Mo",3],["O",12]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('La'), atom('La'), atom('Mo'), atom('O'), atom('O'), atom('O'), atom('O'), atom('Mo'), atom('O'), atom('O'), atom('O'), atom('O'), atom('Mo'), atom('O'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(2, 3, 2), bond(2, 4, 2), bond(2, 5, 1), bond(2, 6, 1), bond(7, 8, 2), bond(7, 9, 2), bond(7, 10, 1), bond(7, 11, 1), bond(12, 13, 2), bond(12, 14, 2), bond(12, 15, 1), bond(12, 16, 1), bond(0, 5, 1, 'ionic'), bond(0, 10, 1, 'ionic'), bond(0, 15, 1, 'ionic'), bond(1, 6, 1, 'ionic'), bond(1, 11, 1, 'ionic'), bond(1, 16, 1, 'ionic')],
    },
  },
  {
    id: 'khc4h4o6', formula: 'KHC4H4O6', displayFormula: 'KHC₄H₄O₆',
    name: 'Гидротартрат калия', molarMass: mm([["K",1],["C",4],["O",6],["H",5]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('K'), atom('C'), atom('O'), atom('O'), atom('H'), atom('C'), atom('O'), atom('H'), atom('H'), atom('C'), atom('O'), atom('H'), atom('H'), atom('C'), atom('O'), atom('O')],
      bonds: [bond(1, 2, 2), bond(1, 3, 1), bond(3, 4, 1), bond(1, 5, 1), bond(5, 6, 1), bond(6, 7, 1), bond(5, 8, 1), bond(5, 9, 1), bond(9, 10, 1), bond(10, 11, 1), bond(9, 12, 1), bond(9, 13, 1), bond(13, 14, 2), bond(13, 15, 1), bond(0, 15, 1, 'ionic')],
    },
  },
  {
    id: 'cai2', formula: 'CaI2', displayFormula: 'CaI₂',
    name: 'Иодид кальция', molarMass: mm([["Ca",1],["I",2]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Ca'), atom('I'), atom('I')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(0, 2, 1, 'ionic')],
    },
  },
  {
    id: 'tlno3', formula: 'TlNO3', displayFormula: 'TlNO₃',
    name: 'Нитрат таллия(I)', molarMass: mm([["Tl",1],["N",1],["O",3]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Tl'), atom('N'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(1, 2, 2), bond(1, 3, 1), bond(1, 4, 1), bond(0, 3, 1, 'ionic')],
    },
  },
  {
    id: 'mgc2o4', formula: 'MgC2O4', displayFormula: 'MgC₂O₄',
    name: 'Оксалат магния', molarMass: mm([["Mg",1],["C",2],["O",4]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Mg'), atom('C'), atom('C'), atom('O'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(1, 3, 2), bond(1, 4, 1), bond(2, 5, 2), bond(2, 6, 1), bond(1, 2, 1), bond(0, 4, 1, 'ionic'), bond(0, 6, 1, 'ionic')],
    },
  },
  {
    id: 'pbf2', formula: 'PbF2', displayFormula: 'PbF₂',
    name: 'Фторид свинца(II)', molarMass: mm([["Pb",1],["F",2]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Pb'), atom('F'), atom('F')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(0, 2, 1, 'ionic')],
    },
  },
  {
    id: 'inf3', formula: 'InF3', displayFormula: 'InF₃',
    name: 'Фторид индия(III)', molarMass: mm([["In",1],["F",3]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('In'), atom('F'), atom('F'), atom('F')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(0, 2, 1, 'ionic'), bond(0, 3, 1, 'ionic')],
    },
  },
  {
    id: 'cooh2', formula: 'Co(OH)2', displayFormula: 'Co(OH)₂',
    name: 'Гидроксид кобальта(II)', molarMass: mm([["Co",1],["O",2],["H",2]]),
    class: 'base',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Co'), atom('O'), atom('H'), atom('O'), atom('H')],
      bonds: [bond(1, 2, 1), bond(3, 4, 1), bond(0, 1, 1, 'ionic'), bond(0, 3, 1, 'ionic')],
    },
  },
  {
    id: 'pb3po42', formula: 'Pb3(PO4)2', displayFormula: 'Pb₃(PO₄)₂',
    name: 'Фосфат свинца(II)', molarMass: mm([["Pb",3],["P",2],["O",8]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Pb'), atom('Pb'), atom('Pb'), atom('P'), atom('O'), atom('O'), atom('O'), atom('O'), atom('P'), atom('O'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(3, 4, 2), bond(3, 5, 1), bond(3, 6, 1), bond(3, 7, 1), bond(8, 9, 2), bond(8, 10, 1), bond(8, 11, 1), bond(8, 12, 1), bond(0, 5, 1, 'ionic'), bond(1, 6, 1, 'ionic'), bond(2, 7, 1, 'ionic'), bond(0, 10, 1, 'ionic'), bond(1, 11, 1, 'ionic'), bond(2, 12, 1, 'ionic')],
    },
  },
  {
    id: 'srcro4', formula: 'SrCrO4', displayFormula: 'SrCrO₄',
    name: 'Хромат стронция', molarMass: mm([["Sr",1],["Cr",1],["O",4]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Sr'), atom('Cr'), atom('O'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(1, 2, 2), bond(1, 3, 2), bond(1, 4, 1), bond(1, 5, 1), bond(0, 4, 1, 'ionic'), bond(0, 5, 1, 'ionic')],
    },
  },
  {
    id: 'cac2o4', formula: 'CaC2O4', displayFormula: 'CaC₂O₄',
    name: 'Оксалат кальция', molarMass: mm([["Ca",1],["C",2],["O",4]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Ca'), atom('C'), atom('C'), atom('O'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(1, 3, 2), bond(1, 4, 1), bond(2, 5, 2), bond(2, 6, 1), bond(1, 2, 1), bond(0, 4, 1, 'ionic'), bond(0, 6, 1, 'ionic')],
    },
  },
  {
    id: 'laio33', formula: 'La(IO3)3', displayFormula: 'La(IO₃)₃',
    name: 'Иодат лантана(III)', molarMass: mm([["La",1],["I",3],["O",9]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('La'), atom('I'), atom('O'), atom('O'), atom('O'), atom('I'), atom('O'), atom('O'), atom('O'), atom('I'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(1, 2, 2), bond(1, 3, 2), bond(1, 4, 1), bond(0, 4, 1, 'ionic'), bond(5, 6, 2), bond(5, 7, 2), bond(5, 8, 1), bond(0, 8, 1, 'ionic'), bond(9, 10, 2), bond(9, 11, 2), bond(9, 12, 1), bond(0, 12, 1, 'ionic')],
    },
  },
  {
    id: 'cuio32', formula: 'Cu(IO3)2', displayFormula: 'Cu(IO₃)₂',
    name: 'Иодат меди(II)', molarMass: mm([["Cu",1],["I",2],["O",6]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Cu'), atom('I'), atom('O'), atom('O'), atom('O'), atom('I'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(1, 2, 2), bond(1, 3, 2), bond(1, 4, 1), bond(0, 4, 1, 'ionic'), bond(5, 6, 2), bond(5, 7, 2), bond(5, 8, 1), bond(0, 8, 1, 'ionic')],
    },
  },
  {
    id: 'srco3', formula: 'SrCO3', displayFormula: 'SrCO₃',
    name: 'Карбонат стронция', molarMass: mm([["Sr",1],["C",1],["O",3]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Sr'), atom('C'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(1, 2, 2), bond(1, 3, 1), bond(1, 4, 1), bond(0, 3, 1, 'ionic'), bond(0, 4, 1, 'ionic')],
    },
  },
  {
    id: 'sni2', formula: 'SnI2', displayFormula: 'SnI₂',
    name: 'Иодид олова(II)', molarMass: mm([["Sn",1],["I",2]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Sn'), atom('I'), atom('I')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(0, 2, 1, 'ionic')],
    },
  },
  {
    id: 'sbf5', formula: 'SbF5', displayFormula: 'SbF₅',
    name: 'Фторид сурьмы(V)', molarMass: mm([["Sb",1],["F",5]]),
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('Sb'), atom('F'), atom('F'), atom('F'), atom('F'), atom('F')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1), bond(0, 5, 1)],
    },
  },
  {
    id: 'tloh3', formula: 'Tl(OH)3', displayFormula: 'Tl(OH)₃',
    name: 'Гидроксид таллия(III)', molarMass: mm([["Tl",1],["O",3],["H",3]]),
    class: 'base',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Tl'), atom('O'), atom('H'), atom('O'), atom('H'), atom('O'), atom('H')],
      bonds: [bond(1, 2, 1), bond(3, 4, 1), bond(5, 6, 1), bond(0, 1, 1, 'ionic'), bond(0, 3, 1, 'ionic'), bond(0, 5, 1, 'ionic')],
    },
  },
  {
    id: 'cobr2', formula: 'CoBr2', displayFormula: 'CoBr₂',
    name: 'Бромид кобальта(II)', molarMass: mm([["Co",1],["Br",2]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Co'), atom('Br'), atom('Br')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(0, 2, 1, 'ionic')],
    },
  },
  {
    id: 'pbo2', formula: 'PbO2', displayFormula: 'PbO₂',
    name: 'Оксид свинца(IV)', molarMass: mm([["Pb",1],["O",2]]),
    class: 'oxide',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Pb'), atom('O'), atom('O')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(0, 2, 1, 'ionic')],
    },
  },
  {
    id: 'cuoh', formula: 'Cu(OH)', displayFormula: 'CuOH',
    name: 'Гидроксид меди(I)', molarMass: mm([["Cu",1],["O",1],["H",1]]),
    class: 'base',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Cu'), atom('O'), atom('H')],
      bonds: [bond(1, 2, 1), bond(0, 1, 1, 'ionic')],
    },
  },
  {
    id: 'cuno3', formula: 'CuNO3', displayFormula: 'CuNO₃',
    name: 'Нитрат меди(I)', molarMass: mm([["Cu",1],["N",1],["O",3]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Cu'), atom('N'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(1, 2, 2), bond(1, 3, 1), bond(1, 4, 1), bond(0, 3, 1, 'ionic')],
    },
  },
  {
    id: 'feno32', formula: 'Fe(NO3)2', displayFormula: 'Fe(NO₃)₂',
    name: 'Нитрат железа(II)', molarMass: mm([["Fe",1],["N",2],["O",6]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Fe'), atom('N'), atom('O'), atom('O'), atom('O'), atom('N'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(1, 2, 2), bond(1, 3, 1), bond(1, 4, 1), bond(0, 3, 1, 'ionic'), bond(5, 6, 2), bond(5, 7, 1), bond(5, 8, 1), bond(0, 7, 1, 'ionic')],
    },
  },
  {
    id: 'hgs', formula: 'HgS', displayFormula: 'HgS',
    name: 'Сульфид ртути(II)', molarMass: mm([["Hg",1],["S",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Hg'), atom('S')],
      bonds: [bond(0, 1, 1, 'ionic')],
    },
  },
  {
    id: 'nino32', formula: 'Ni(NO3)2', displayFormula: 'Ni(NO₃)₂',
    name: 'Нитрат никеля(II)', molarMass: mm([["Ni",1],["N",2],["O",6]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Ni'), atom('N'), atom('O'), atom('O'), atom('O'), atom('N'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(1, 2, 2), bond(1, 3, 1), bond(1, 4, 1), bond(0, 3, 1, 'ionic'), bond(5, 6, 2), bond(5, 7, 1), bond(5, 8, 1), bond(0, 7, 1, 'ionic')],
    },
  },
  {
    id: 'lih', formula: 'LiH', displayFormula: 'LiH',
    name: 'Гидрид лития', molarMass: mm([["Li",1],["H",1]]),
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Li'), atom('H')],
      bonds: [bond(0, 1, 1, 'ionic')],
    },
  },
  {
    id: 'crbr3', formula: 'CrBr3', displayFormula: 'CrBr₃',
    name: 'Бромид хрома(III)', molarMass: mm([["Cr",1],["Br",3]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Cr'), atom('Br'), atom('Br'), atom('Br')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(0, 2, 1, 'ionic'), bond(0, 3, 1, 'ionic')],
    },
  },
  {
    id: 'znno32', formula: 'Zn(NO3)2', displayFormula: 'Zn(NO₃)₂',
    name: 'Нитрат цинка', molarMass: mm([["Zn",1],["N",2],["O",6]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Zn'), atom('N'), atom('O'), atom('O'), atom('O'), atom('N'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(1, 2, 2), bond(1, 3, 1), bond(1, 4, 1), bond(0, 3, 1, 'ionic'), bond(5, 6, 2), bond(5, 7, 1), bond(5, 8, 1), bond(0, 7, 1, 'ionic')],
    },
  },
  {
    id: 'hg2no32', formula: 'Hg2(NO3)2', displayFormula: 'Hg₂(NO₃)₂',
    name: 'Нитрат ртути(I)', molarMass: mm([["Hg",2],["N",2],["O",6]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Hg'), atom('Hg'), atom('N'), atom('O'), atom('O'), atom('O'), atom('N'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(0, 1, 1), bond(2, 3, 2), bond(2, 4, 1), bond(2, 5, 1), bond(0, 4, 1, 'ionic'), bond(6, 7, 2), bond(6, 8, 1), bond(6, 9, 1), bond(1, 8, 1, 'ionic')],
    },
  },
  {
    id: 'sno2', formula: 'SnO2', displayFormula: 'SnO₂',
    name: 'Оксид олова(IV)', molarMass: mm([["Sn",1],["O",2]]),
    class: 'oxide',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Sn'), atom('O'), atom('O')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(0, 2, 1, 'ionic')],
    },
  },
  {
    id: 'h3b', formula: 'H3B', displayFormula: 'BH₃',
    name: 'Боран', molarMass: mm([["B",1],["H",3]]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('B'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1)],
    },
  },
  {
    id: 'bbr3', formula: 'BBr3', displayFormula: 'BBr₃',
    name: 'Бромид бора', molarMass: mm([["B",1],["Br",3]]),
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('B'), atom('Br'), atom('Br'), atom('Br')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1)],
    },
  },
  {
    id: 'sicl3h', formula: 'SiCl3H', displayFormula: 'HSiCl₃',
    name: 'Трихлорсилан', molarMass: mm([["Si",1],["Cl",3],["H",1]]),
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('Si'), atom('Cl'), atom('Cl'), atom('Cl'), atom('H')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1)],
    },
  },
  {
    id: 'sicl2f2', formula: 'SiCl2F2', displayFormula: 'SiCl₂F₂',
    name: 'Дихлордифторсилан', molarMass: mm([["Si",1],["Cl",2],["F",2]]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('Si'), atom('Cl'), atom('Cl'), atom('F'), atom('F')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1)],
    },
  },
  {
    id: 'teo2', formula: 'TeO2', displayFormula: 'TeO₂',
    name: 'Оксид теллура(IV)', molarMass: mm([["Te",1],["O",2]]),
    class: 'oxide',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Te'), atom('O'), atom('O')],
      bonds: [bond(0, 1, 2), bond(0, 2, 2)],
    },
  },
  {
    id: 'sb2s3', formula: 'Sb2S3', displayFormula: 'Sb₂S₃',
    name: 'Сульфид сурьмы(III)', molarMass: mm([["Sb",2],["S",3]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Sb'), atom('Sb'), atom('S'), atom('S'), atom('S')],
      bonds: [bond(0, 2, 1, 'ionic'), bond(0, 3, 1, 'ionic'), bond(0, 4, 1, 'ionic'), bond(1, 4, 1, 'ionic')],
    },
  },
  {
    id: 'gef4', formula: 'GeF4', displayFormula: 'GeF₄',
    name: 'Фторид германия(IV)', molarMass: mm([["Ge",1],["F",4]]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('Ge'), atom('F'), atom('F'), atom('F'), atom('F')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1)],
    },
  },
  {
    id: 'geh4', formula: 'GeH4', displayFormula: 'GeH₄',
    name: 'Герман (гидрид германия)', molarMass: mm([["Ge",1],["H",4]]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('Ge'), atom('H'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1)],
    },
  },
  {
    id: 'cl2o7', formula: 'Cl2O7', displayFormula: 'Cl₂O₇',
    name: 'Оксид хлора(VII)', molarMass: mm([["Cl",2],["O",7]]),
    class: 'oxide',
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('Cl'), atom('Cl'), atom('O'), atom('O'), atom('O'), atom('O'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(0, 2, 2), bond(0, 3, 2), bond(0, 4, 2), bond(0, 5, 1), bond(5, 1, 1), bond(1, 6, 2), bond(1, 7, 2), bond(1, 8, 2)],
    },
  },
  {
    id: 'ascl3', formula: 'AsCl3', displayFormula: 'AsCl₃',
    name: 'Хлорид мышьяка(III)', molarMass: mm([["As",1],["Cl",3]]),
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('As'), atom('Cl'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1)],
    },
  },
  {
    id: 'kh', formula: 'KH', displayFormula: 'KH',
    name: 'Гидрид калия', molarMass: mm([["K",1],["H",1]]),
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('K'), atom('H')],
      bonds: [bond(0, 1, 1, 'ionic')],
    },
  },
  {
    id: 'asf5', formula: 'AsF5', displayFormula: 'AsF₅',
    name: 'Фторид мышьяка(V)', molarMass: mm([["As",1],["F",5]]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('As'), atom('F'), atom('F'), atom('F'), atom('F'), atom('F')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1), bond(0, 5, 1)],
    },
  },
  {
    id: 'ph4i', formula: 'PH4I', displayFormula: 'PH₄I',
    name: 'Иодид фосфония', molarMass: mm([["P",1],["H",4],["I",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('P'), atom('H'), atom('H'), atom('H'), atom('H'), atom('I')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1), bond(0, 5, 1, 'ionic')],
    },
  },
  {
    id: 'pbr3', formula: 'PBr3', displayFormula: 'PBr₃',
    name: 'Бромид фосфора(III)', molarMass: mm([["P",1],["Br",3]]),
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('P'), atom('Br'), atom('Br'), atom('Br')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1)],
    },
  },
  {
    id: 'h3po2', formula: 'H3PO2', displayFormula: 'H₃PO₂',
    name: 'Фосфорноватая кислота', molarMass: mm([["P",1],["O",2],["H",3]]),
    class: 'acid',
    structure: {
      atoms: [atom('P'), atom('O'), atom('O'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 2), bond(0, 2, 1), bond(2, 3, 1), bond(0, 4, 1), bond(0, 5, 1)],
    },
  },
  {
    id: 'pof3', formula: 'POF3', displayFormula: 'POF₃',
    name: 'Оксотрифторид фосфора', molarMass: mm([["P",1],["O",1],["F",3]]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('P'), atom('O'), atom('F'), atom('F'), atom('F')],
      bonds: [bond(0, 1, 2), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1)],
    },
  },
  {
    id: 'nah2po3', formula: 'NaH2PO3', displayFormula: 'NaH₂PO₃',
    name: 'Дигидрофосфит натрия', molarMass: mm([["Na",1],["P",1],["O",3],["H",2]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Na'), atom('P'), atom('O'), atom('O'), atom('H'), atom('O'), atom('H')],
      bonds: [bond(1, 2, 2), bond(1, 3, 1), bond(3, 4, 1), bond(1, 5, 1), bond(0, 5, 1, 'ionic'), bond(1, 6, 1)],
    },
  },
  {
    id: 'na3p', formula: 'Na3P', displayFormula: 'Na₃P',
    name: 'Фосфид натрия', molarMass: mm([["Na",3],["P",1]]),
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Na'), atom('Na'), atom('Na'), atom('P')],
      bonds: [bond(0, 3, 1, 'ionic'), bond(1, 3, 1, 'ionic'), bond(2, 3, 1, 'ionic')],
    },
  },
  {
    id: 'na4p2o7', formula: 'Na4P2O7', displayFormula: 'Na₄P₂O₇',
    name: 'Пирофосфат натрия', molarMass: mm([["Na",4],["P",2],["O",7]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Na'), atom('Na'), atom('Na'), atom('Na'), atom('P'), atom('P'), atom('O'), atom('O'), atom('O'), atom('O'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(4, 6, 2), bond(4, 7, 1), bond(4, 8, 1), bond(4, 9, 1), bond(5, 10, 2), bond(5, 11, 1), bond(5, 12, 1), bond(5, 9, 1), bond(0, 7, 1, 'ionic'), bond(1, 8, 1, 'ionic'), bond(2, 11, 1, 'ionic'), bond(3, 12, 1, 'ionic')],
    },
  },
  {
    id: 'fr', formula: 'Fr', displayFormula: 'Fr',
    name: 'Франций', molarMass: mm([["Fr",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Fr')],
      bonds: [],
    },
  },
  {
    id: 'znco3', formula: 'ZnCO3', displayFormula: 'ZnCO₃',
    name: 'Карбонат цинка', molarMass: mm([["Zn",1],["C",1],["O",3]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Zn'), atom('C'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(1, 2, 2), bond(1, 3, 1), bond(1, 4, 1), bond(0, 3, 1, 'ionic'), bond(0, 4, 1, 'ionic')],
    },
  },
  {
    id: 'cs2co3', formula: 'Cs2CO3', displayFormula: 'Cs₂CO₃',
    name: 'Карбонат цезия', molarMass: mm([["Cs",2],["C",1],["O",3]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Cs'), atom('Cs'), atom('C'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(2, 3, 2), bond(2, 4, 1), bond(2, 5, 1), bond(0, 4, 1, 'ionic'), bond(1, 5, 1, 'ionic')],
    },
  },
  {
    id: 'h2seo4', formula: 'H2SeO4', displayFormula: 'H₂SeO₄',
    name: 'Селеновая кислота', molarMass: mm([["Se",1],["O",4],["H",2]]),
    class: 'acid',
    structure: {
      atoms: [atom('Se'), atom('O'), atom('O'), atom('O'), atom('O'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 2), bond(0, 2, 2), bond(0, 3, 1), bond(0, 4, 1), bond(3, 5, 1), bond(4, 6, 1)],
    },
  },
  {
    id: 'khs', formula: 'KHS', displayFormula: 'KHS',
    name: 'Гидросульфид калия', molarMass: mm([["K",1],["S",1],["H",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('K'), atom('S'), atom('H')],
      bonds: [bond(1, 2, 1), bond(0, 1, 1, 'ionic')],
    },
  },
  {
    id: 'srcl2', formula: 'SrCl2', displayFormula: 'SrCl₂',
    name: 'Хлорид стронция', molarMass: mm([["Sr",1],["Cl",2]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Sr'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 1, 1, 'ionic'), bond(0, 2, 1, 'ionic')],
    },
  },
  {
    id: 'hbro3', formula: 'HBrO3', displayFormula: 'HBrO₃',
    name: 'Бромноватая кислота', molarMass: mm([["Br",1],["O",3],["H",1]]),
    class: 'acid',
    structure: {
      atoms: [atom('Br'), atom('O'), atom('O'), atom('O'), atom('H')],
      bonds: [bond(0, 1, 2), bond(0, 2, 2), bond(0, 3, 1), bond(3, 4, 1)],
    },
  },
  {
    id: 'brf3', formula: 'BrF3', displayFormula: 'BrF₃',
    name: 'Фторид брома(III)', molarMass: mm([["Br",1],["F",3]]),
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('Br'), atom('F'), atom('F'), atom('F')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1)],
    },
  },
  {
    id: 'pbr5', formula: 'PBr5', displayFormula: 'PBr₅',
    name: 'Бромид фосфора(V)', molarMass: mm([["P",1],["Br",5]]),
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('P'), atom('Br'), atom('Br'), atom('Br'), atom('Br'), atom('Br')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1), bond(0, 5, 1)],
    },
  },
  {
    id: 'h5io6', formula: 'H5IO6', displayFormula: 'H₅IO₆',
    name: 'Ортойодная кислота', molarMass: mm([["I",1],["O",6],["H",5]]),
    class: 'acid',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('I'), atom('O'), atom('O'), atom('O'), atom('O'), atom('O'), atom('O'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 2), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1), bond(0, 5, 1), bond(0, 6, 1), bond(2, 7, 1), bond(3, 8, 1), bond(4, 9, 1), bond(5, 10, 1), bond(6, 11, 1)],
    },
  },
  {
    id: 'krf2', formula: 'KrF2', displayFormula: 'KrF₂',
    name: 'Фторид криптона', molarMass: mm([["Kr",1],["F",2]]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('Kr'), atom('F'), atom('F')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1)],
    },
  },
  {
    id: 'namno4', formula: 'NaMnO4', displayFormula: 'NaMnO₄',
    name: 'Перманганат натрия', molarMass: mm([["Na",1],["Mn",1],["O",4]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Na'), atom('Mn'), atom('O'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(1, 2, 2), bond(1, 3, 2), bond(1, 4, 2), bond(1, 5, 1), bond(0, 5, 1, 'ionic')],
    },
  },
  {
    id: 'sc', formula: 'Sc', displayFormula: 'Sc',
    name: 'Скандий', molarMass: mm([["Sc",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Sc')],
      bonds: [],
    },
  },
  {
    id: 'ru', formula: 'Ru', displayFormula: 'Ru',
    name: 'Рутений', molarMass: mm([["Ru",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Ru')],
      bonds: [],
    },
  },
  {
    id: 'sm', formula: 'Sm', displayFormula: 'Sm',
    name: 'Самарий', molarMass: mm([["Sm",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Sm')],
      bonds: [],
    },
  },
  {
    id: 'lu', formula: 'Lu', displayFormula: 'Lu',
    name: 'Лютеций', molarMass: mm([["Lu",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Lu')],
      bonds: [],
    },
  },
  {
    id: 'la2o3', formula: 'La2O3', displayFormula: 'La₂O₃',
    name: 'Оксид лантана(III)', molarMass: mm([["La",2],["O",3]]),
    class: 'oxide',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('La'), atom('La'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(0, 2, 1, 'ionic'), bond(0, 3, 1, 'ionic'), bond(0, 4, 1, 'ionic'), bond(1, 4, 1, 'ionic')],
    },
  },
  {
    id: 'nb', formula: 'Nb', displayFormula: 'Nb',
    name: 'Ниобий', molarMass: mm([["Nb",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Nb')],
      bonds: [],
    },
  },
  {
    id: 'mo', formula: 'Mo', displayFormula: 'Mo',
    name: 'Молибден', molarMass: mm([["Mo",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Mo')],
      bonds: [],
    },
  },
  {
    id: 'casio3', formula: 'CaSiO3', displayFormula: 'CaSiO₃',
    name: 'Силикат кальция', molarMass: mm([["Ca",1],["Si",1],["O",3]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Ca'), atom('Si'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(1, 2, 2), bond(1, 3, 1), bond(1, 4, 1), bond(0, 3, 1, 'ionic'), bond(0, 4, 1, 'ionic')],
    },
  },
  {
    id: 'mn2o7', formula: 'Mn2O7', displayFormula: 'Mn₂O₇',
    name: 'Оксид марганца(VII)', molarMass: mm([["Mn",2],["O",7]]),
    class: 'oxide',
    structure: {
      atoms: [atom('Mn'), atom('Mn'), atom('O'), atom('O'), atom('O'), atom('O'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(0, 2, 2), bond(0, 3, 2), bond(0, 4, 2), bond(0, 5, 1), bond(5, 1, 1), bond(1, 6, 2), bond(1, 7, 2), bond(1, 8, 2)],
    },
  },
  {
    id: 'hmno4', formula: 'HMnO4', displayFormula: 'HMnO₄',
    name: 'Пермангановая кислота', molarMass: mm([["Mn",1],["O",4],["H",1]]),
    class: 'acid',
    structure: {
      atoms: [atom('Mn'), atom('O'), atom('O'), atom('O'), atom('O'), atom('H')],
      bonds: [bond(0, 1, 2), bond(0, 2, 2), bond(0, 3, 2), bond(0, 4, 1), bond(4, 5, 1)],
    },
  },
  {
    id: 'vcl4', formula: 'VCl4', displayFormula: 'VCl₄',
    name: 'Хлорид ванадия(IV)', molarMass: mm([["V",1],["Cl",4]]),
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('V'), atom('Cl'), atom('Cl'), atom('Cl'), atom('Cl')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1)],
    },
  },
  {
    id: 'v', formula: 'V', displayFormula: 'V',
    name: 'Ванадий', molarMass: mm([["V",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('V')],
      bonds: [],
    },
  },
  {
    id: 'mn2o3', formula: 'Mn2O3', displayFormula: 'Mn₂O₃',
    name: 'Оксид марганца(III)', molarMass: mm([["Mn",2],["O",3]]),
    class: 'oxide',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Mn'), atom('Mn'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(0, 2, 1, 'ionic'), bond(0, 3, 1, 'ionic'), bond(0, 4, 1, 'ionic'), bond(1, 4, 1, 'ionic')],
    },
  },
  {
    id: 'cr2so43', formula: 'Cr2(SO4)3', displayFormula: 'Cr₂(SO₄)₃',
    name: 'Сульфат хрома(III)', molarMass: mm([["Cr",2],["S",3],["O",12]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Cr'), atom('Cr'), atom('S'), atom('O'), atom('O'), atom('O'), atom('O'), atom('S'), atom('O'), atom('O'), atom('O'), atom('O'), atom('S'), atom('O'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(2, 3, 2), bond(2, 4, 2), bond(2, 5, 1), bond(2, 6, 1), bond(7, 8, 2), bond(7, 9, 2), bond(7, 10, 1), bond(7, 11, 1), bond(12, 13, 2), bond(12, 14, 2), bond(12, 15, 1), bond(12, 16, 1), bond(0, 5, 1, 'ionic'), bond(0, 10, 1, 'ionic'), bond(0, 15, 1, 'ionic'), bond(1, 6, 1, 'ionic'), bond(1, 11, 1, 'ionic'), bond(1, 16, 1, 'ionic')],
    },
  },
  {
    id: 'cro', formula: 'CrO', displayFormula: 'CrO',
    name: 'Оксид хрома(II)', molarMass: mm([["Cr",1],["O",1]]),
    class: 'oxide',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Cr'), atom('O')],
      bonds: [bond(0, 1, 1, 'ionic')],
    },
  },
  {
    id: 'feco3', formula: 'FeCO3', displayFormula: 'FeCO₃',
    name: 'Карбонат железа(II)', molarMass: mm([["Fe",1],["C",1],["O",3]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Fe'), atom('C'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(1, 2, 2), bond(1, 3, 1), bond(1, 4, 1), bond(0, 3, 1, 'ionic'), bond(0, 4, 1, 'ionic')],
    },
  },
  {
    id: 'co2o3', formula: 'Co2O3', displayFormula: 'Co₂O₃',
    name: 'Оксид кобальта(III)', molarMass: mm([["Co",2],["O",3]]),
    class: 'oxide',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Co'), atom('Co'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(0, 2, 1, 'ionic'), bond(0, 3, 1, 'ionic'), bond(0, 4, 1, 'ionic'), bond(1, 4, 1, 'ionic')],
    },
  },
  {
    id: 'nio', formula: 'NiO', displayFormula: 'NiO',
    name: 'Оксид никеля(II)', molarMass: mm([["Ni",1],["O",1]]),
    class: 'oxide',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Ni'), atom('O')],
      bonds: [bond(0, 1, 1, 'ionic')],
    },
  },
  {
    id: 'cu2o', formula: 'Cu2O', displayFormula: 'Cu₂O',
    name: 'Оксид меди(I)', molarMass: mm([["Cu",2],["O",1]]),
    class: 'oxide',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Cu'), atom('Cu'), atom('O')],
      bonds: [bond(0, 2, 1, 'ionic'), bond(1, 2, 1, 'ionic')],
    },
  },
  {
    id: 'c2h8n2', formula: 'C2H8N2', displayFormula: 'C₂H₈N₂',
    name: 'Этилендиамин', molarMass: mm([["N",2],["C",2],["H",8]]),
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('N'), atom('C'), atom('C'), atom('N'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 1), bond(0, 4, 1), bond(0, 5, 1), bond(1, 6, 1), bond(1, 7, 1), bond(1, 2, 1), bond(2, 8, 1), bond(2, 9, 1), bond(2, 3, 1), bond(3, 10, 1), bond(3, 11, 1)],
    },
  },
  {
    id: 'pch33', formula: 'P(CH3)3', displayFormula: 'C₃H₉P',
    name: 'Триметилфосфин', molarMass: mm([["P",1],["C",3],["H",9]]),
    structure: {
      atoms: [atom('P'), atom('C'), atom('C'), atom('C'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(1, 4, 1), bond(1, 5, 1), bond(1, 6, 1), bond(2, 7, 1), bond(2, 8, 1), bond(2, 9, 1), bond(3, 10, 1), bond(3, 11, 1), bond(3, 12, 1)],
    },
  },
  {
    id: 'c6h10', formula: 'C6H10', displayFormula: 'C₆H₁₀',
    name: 'Гексин-3', molarMass: mm([["C",6],["H",10]]),
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('C'), atom('C'), atom('C'), atom('C'), atom('C'), atom('C'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 1), bond(1, 2, 1), bond(2, 3, 3), bond(3, 4, 1), bond(4, 5, 1), bond(0, 6, 1), bond(0, 7, 1), bond(0, 8, 1), bond(1, 9, 1), bond(1, 10, 1), bond(4, 11, 1), bond(4, 12, 1), bond(5, 13, 1), bond(5, 14, 1), bond(5, 15, 1)],
    },
  },
  {
    id: 'c7h12', formula: 'C7H12', displayFormula: 'C₇H₁₂',
    name: 'Гептин-2', molarMass: mm([["C",7],["H",12]]),
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('C'), atom('C'), atom('C'), atom('C'), atom('C'), atom('C'), atom('C'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 1), bond(1, 2, 3), bond(2, 3, 1), bond(3, 4, 1), bond(4, 5, 1), bond(5, 6, 1), bond(0, 7, 1), bond(0, 8, 1), bond(0, 9, 1), bond(3, 10, 1), bond(3, 11, 1), bond(4, 12, 1), bond(4, 13, 1), bond(5, 14, 1), bond(5, 15, 1), bond(6, 16, 1), bond(6, 17, 1), bond(6, 18, 1)],
    },
  },
  {
    id: 'c4h8br2', formula: 'C4H8Br2', displayFormula: 'C₄H₈Br₂',
    name: '2,2-Дибромбутан', molarMass: mm([["C",4],["Br",2],["H",8]]),
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('C'), atom('C'), atom('C'), atom('C'), atom('Br'), atom('Br'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 1), bond(1, 2, 1), bond(2, 3, 1), bond(1, 4, 1), bond(1, 5, 1), bond(0, 6, 1), bond(0, 7, 1), bond(0, 8, 1), bond(2, 9, 1), bond(2, 10, 1), bond(3, 11, 1), bond(3, 12, 1), bond(3, 13, 1)],
    },
  },
  {
    id: 'c4h8cl2', formula: 'C4H8Cl2', displayFormula: 'C₄H₈Cl₂',
    name: '2,3-Дихлорбутан', molarMass: mm([["C",4],["Cl",2],["H",8]]),
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('C'), atom('C'), atom('C'), atom('C'), atom('Cl'), atom('Cl'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 1), bond(1, 2, 1), bond(2, 3, 1), bond(1, 4, 1), bond(2, 5, 1), bond(1, 6, 1), bond(2, 7, 1), bond(0, 8, 1), bond(0, 9, 1), bond(0, 10, 1), bond(3, 11, 1), bond(3, 12, 1), bond(3, 13, 1)],
    },
  },
  {
    id: 'c9h16', formula: 'C9H16', displayFormula: 'C₉H₁₆',
    name: '5,5-Диметилгептин-2', molarMass: mm([["C",9],["H",16]]),
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('C'), atom('C'), atom('C'), atom('C'), atom('C'), atom('C'), atom('C'), atom('C'), atom('C'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 1), bond(1, 2, 3), bond(2, 3, 1), bond(3, 4, 1), bond(4, 5, 1), bond(5, 6, 1), bond(4, 7, 1), bond(4, 8, 1), bond(0, 9, 1), bond(0, 10, 1), bond(0, 11, 1), bond(3, 12, 1), bond(3, 13, 1), bond(5, 14, 1), bond(5, 15, 1), bond(6, 16, 1), bond(6, 17, 1), bond(6, 18, 1), bond(7, 19, 1), bond(7, 20, 1), bond(7, 21, 1), bond(8, 22, 1), bond(8, 23, 1), bond(8, 24, 1)],
    },
  },
  {
    id: 'c6h11cl', formula: 'C6H11Cl', displayFormula: 'C₆H₁₁Cl',
    name: '3-Хлоргексен-2 (цис)', molarMass: mm([["C",6],["Cl",1],["H",11]]),
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('C'), atom('C'), atom('C'), atom('C'), atom('C'), atom('C'), atom('Cl'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 1), bond(1, 2, 2), bond(2, 3, 1), bond(3, 4, 1), bond(4, 5, 1), bond(3, 6, 1), bond(0, 7, 1), bond(0, 8, 1), bond(0, 9, 1), bond(1, 10, 1), bond(2, 11, 1), bond(3, 12, 1), bond(4, 13, 1), bond(4, 14, 1), bond(5, 15, 1), bond(5, 16, 1), bond(5, 17, 1)],
    },
  },
  {
    id: 'c2f4', formula: 'C2F4', displayFormula: 'C₂F₄',
    name: 'Тетрафторэтилен', molarMass: mm([["C",2],["F",4]]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('C'), atom('C'), atom('F'), atom('F'), atom('F'), atom('F')],
      bonds: [bond(0, 1, 2), bond(0, 2, 1), bond(0, 3, 1), bond(1, 4, 1), bond(1, 5, 1)],
    },
  },
  {
    id: 'c3h7br', formula: 'C3H7Br', displayFormula: 'C₃H₇Br',
    name: '2-Бромпропан', molarMass: mm([["C",3],["Br",1],["H",7]]),
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('C'), atom('C'), atom('C'), atom('Br'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 1), bond(1, 2, 1), bond(1, 3, 1), bond(1, 4, 1), bond(0, 5, 1), bond(0, 6, 1), bond(0, 7, 1), bond(2, 8, 1), bond(2, 9, 1), bond(2, 10, 1)],
    },
  },
  {
    id: 'c8h18o', formula: 'C8H18O', displayFormula: 'C₈H₁₈O',
    name: '2,2-Диметилгексанол-3', molarMass: mm([["C",8],["O",1],["H",18]]),
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('C'), atom('C'), atom('C'), atom('C'), atom('C'), atom('C'), atom('C'), atom('C'), atom('O'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 1), bond(1, 2, 1), bond(2, 3, 1), bond(3, 4, 1), bond(4, 5, 1), bond(1, 6, 1), bond(1, 7, 1), bond(2, 8, 1), bond(8, 9, 1), bond(0, 10, 1), bond(0, 11, 1), bond(0, 12, 1), bond(2, 13, 1), bond(3, 14, 1), bond(3, 15, 1), bond(4, 16, 1), bond(4, 17, 1), bond(5, 18, 1), bond(5, 19, 1), bond(5, 20, 1), bond(6, 21, 1), bond(6, 22, 1), bond(6, 23, 1), bond(7, 24, 1), bond(7, 25, 1), bond(7, 26, 1)],
    },
  },
  {
    id: 'c7h16o', formula: 'C7H16O', displayFormula: 'C₇H₁₆O',
    name: '2-Этоксипентан', molarMass: mm([["C",7],["O",1],["H",16]]),
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('C'), atom('C'), atom('C'), atom('C'), atom('C'), atom('C'), atom('C'), atom('O'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 1), bond(1, 2, 1), bond(2, 3, 1), bond(3, 4, 1), bond(1, 7, 1), bond(7, 5, 1), bond(5, 6, 1), bond(0, 8, 1), bond(0, 9, 1), bond(0, 10, 1), bond(1, 11, 1), bond(2, 12, 1), bond(2, 13, 1), bond(3, 14, 1), bond(3, 15, 1), bond(4, 16, 1), bond(4, 17, 1), bond(4, 18, 1), bond(5, 19, 1), bond(5, 20, 1), bond(6, 21, 1), bond(6, 22, 1), bond(6, 23, 1)],
    },
  },
  {
    id: 'c7h13br', formula: 'C7H13Br', displayFormula: 'C₇H₁₃Br',
    name: '4-Бромгептен-2 (цис)', molarMass: mm([["C",7],["Br",1],["H",13]]),
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('C'), atom('C'), atom('C'), atom('C'), atom('C'), atom('C'), atom('C'), atom('Br'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 1), bond(1, 2, 2), bond(2, 3, 1), bond(3, 4, 1), bond(4, 5, 1), bond(5, 6, 1), bond(3, 7, 1), bond(0, 8, 1), bond(0, 9, 1), bond(0, 10, 1), bond(1, 11, 1), bond(2, 12, 1), bond(3, 13, 1), bond(4, 14, 1), bond(4, 15, 1), bond(5, 16, 1), bond(5, 17, 1), bond(6, 18, 1), bond(6, 19, 1), bond(6, 20, 1)],
    },
  },
  {
    id: 'c9h20', formula: 'C9H20', displayFormula: 'C₉H₂₀',
    name: '2,2,3-Триметилгексан', molarMass: mm([["C",9],["H",20]]),
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('C'), atom('C'), atom('C'), atom('C'), atom('C'), atom('C'), atom('C'), atom('C'), atom('C'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 1), bond(1, 2, 1), bond(2, 3, 1), bond(3, 4, 1), bond(4, 5, 1), bond(1, 6, 1), bond(1, 7, 1), bond(2, 8, 1), bond(0, 9, 1), bond(0, 10, 1), bond(0, 11, 1), bond(2, 12, 1), bond(3, 13, 1), bond(3, 14, 1), bond(4, 15, 1), bond(4, 16, 1), bond(5, 17, 1), bond(5, 18, 1), bond(5, 19, 1), bond(6, 20, 1), bond(6, 21, 1), bond(6, 22, 1), bond(7, 23, 1), bond(7, 24, 1), bond(7, 25, 1), bond(8, 26, 1), bond(8, 27, 1), bond(8, 28, 1)],
    },
  },
  {
    id: 'ch3ch2cooc2h5', formula: 'CH3CH2COOC2H5', displayFormula: 'C₅H₁₀O₂',
    name: 'Пропионат этиля (этилпропионат)', molarMass: mm([["C",5],["O",2],["H",10]]),
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('C'), atom('C'), atom('C'), atom('O'), atom('O'), atom('C'), atom('C'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 1), bond(1, 2, 1), bond(2, 3, 2), bond(2, 4, 1), bond(4, 5, 1), bond(5, 6, 1), bond(0, 7, 1), bond(0, 8, 1), bond(0, 9, 1), bond(1, 10, 1), bond(1, 11, 1), bond(5, 12, 1), bond(5, 13, 1), bond(6, 14, 1), bond(6, 15, 1), bond(6, 16, 1)],
    },
  },
  {
    id: 'ch33nh', formula: 'C3H9N', displayFormula: 'C₃H₉N',
    name: 'Триметиламин', molarMass: mm([["N",1],["C",3],["H",9]]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('N'), atom('C'), atom('C'), atom('C'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(1, 4, 1), bond(1, 5, 1), bond(1, 6, 1), bond(2, 7, 1), bond(2, 8, 1), bond(2, 9, 1), bond(3, 10, 1), bond(3, 11, 1), bond(3, 12, 1)],
    },
  },
  {
    id: 'ch3nh3cl', formula: 'CH3NH3Cl', displayFormula: 'CH₆NCl',
    name: 'Хлорид метиламмония', molarMass: mm([["C",1],["N",1],["Cl",1],["H",6]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('C'), atom('N'), atom('Cl'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 1), bond(0, 3, 1), bond(0, 4, 1), bond(0, 5, 1), bond(1, 6, 1), bond(1, 7, 1), bond(1, 8, 1), bond(1, 2, 1, 'ionic')],
    },
  },
  {
    id: 'nameradium', formula: 'Ra', displayFormula: 'Ra',
    name: 'Радий', molarMass: mm([["Ra",1]]),
    class: 'simple',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Ra')],
      bonds: [],
    },
  },
  {
    id: 'namesilicontetraiodide', formula: 'SiI4', displayFormula: 'SiI₄',
    name: 'Иодид кремния(IV)', molarMass: mm([["Si",1],["I",4]]),
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Si'), atom('I'), atom('I'), atom('I'), atom('I')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1)],
    },
  },
  {
    id: 'namesilane', formula: 'SiH4', displayFormula: 'SiH₄',
    name: 'Силан', molarMass: mm([["Si",1],["H",4]]),
    stateAtSTP: 'gas',
    structure: {
      atoms: [atom('Si'), atom('H'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 1), bond(0, 2, 1), bond(0, 3, 1), bond(0, 4, 1)],
    },
  },
  {
    id: 'namesodiumbromate', formula: 'NaBrO3', displayFormula: 'NaBrO₃',
    name: 'Бромат натрия', molarMass: mm([["Na",1],["Br",1],["O",3]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Na'), atom('Br'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(1, 2, 2), bond(1, 3, 2), bond(1, 4, 1), bond(0, 4, 1, 'ionic')],
    },
  },
  {
    id: 'namepotassiumperchlorate', formula: 'KClO4', displayFormula: 'KClO₄',
    name: 'Перхлорат калия', molarMass: mm([["K",1],["Cl",1],["O",4]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('K'), atom('Cl'), atom('O'), atom('O'), atom('O'), atom('O')],
      bonds: [bond(1, 2, 2), bond(1, 3, 2), bond(1, 4, 2), bond(1, 5, 1), bond(0, 5, 1, 'ionic')],
    },
  },
  {
    id: 'namepotassiumhypochlorite', formula: 'KClO', displayFormula: 'KClO',
    name: 'Гипохлорит калия', molarMass: mm([["K",1],["O",1],["Cl",1]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('K'), atom('O'), atom('Cl')],
      bonds: [bond(1, 2, 1), bond(0, 1, 1, 'ionic')],
    },
  },
  {
    id: 'nameethylacetate', formula: 'CH3COOC2H5', displayFormula: 'C₄H₈O₂',
    name: 'Этилацетат (ацетат этиля)', molarMass: mm([["C",4],["O",2],["H",8]]),
    stateAtSTP: 'liquid',
    structure: {
      atoms: [atom('C'), atom('C'), atom('O'), atom('O'), atom('C'), atom('C'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 1), bond(1, 2, 2), bond(1, 3, 1), bond(3, 4, 1), bond(4, 5, 1), bond(0, 6, 1), bond(0, 7, 1), bond(0, 8, 1), bond(4, 9, 1), bond(4, 10, 1), bond(5, 11, 1), bond(5, 12, 1), bond(5, 13, 1)],
    },
  },
  {
    id: 'nameethylammoniumchloride', formula: 'C2H8NCl', displayFormula: 'C₂H₈NCl',
    name: 'Хлорид этиламмония', molarMass: mm([["C",2],["N",1],["Cl",1],["H",8]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('C'), atom('C'), atom('N'), atom('Cl'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(0, 1, 1), bond(1, 2, 1), bond(0, 4, 1), bond(0, 5, 1), bond(0, 6, 1), bond(1, 7, 1), bond(1, 8, 1), bond(2, 9, 1), bond(2, 10, 1), bond(2, 11, 1), bond(2, 3, 1, 'ionic')],
    },
  },
  {
    id: 'c17h35co2na', formula: 'C17H35CO2Na', displayFormula: 'C₁₈H₃₅O₂Na',
    name: 'Стеарат натрия', molarMass: mm([["Na",1],["C",18],["O",2],["H",35]]),
    class: 'salt',
    stateAtSTP: 'solid',
    structure: {
      atoms: [atom('Na'), atom('C'), atom('O'), atom('O'), atom('C'), atom('C'), atom('C'), atom('C'), atom('C'), atom('C'), atom('C'), atom('C'), atom('C'), atom('C'), atom('C'), atom('C'), atom('C'), atom('C'), atom('C'), atom('C'), atom('C'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H'), atom('H')],
      bonds: [bond(1, 2, 2), bond(1, 3, 1), bond(0, 3, 1, 'ionic'), bond(1, 4, 1), bond(4, 5, 1), bond(5, 6, 1), bond(6, 7, 1), bond(7, 8, 1), bond(8, 9, 1), bond(9, 10, 1), bond(10, 11, 1), bond(11, 12, 1), bond(12, 13, 1), bond(13, 14, 1), bond(14, 15, 1), bond(15, 16, 1), bond(16, 17, 1), bond(17, 18, 1), bond(18, 19, 1), bond(19, 20, 1), bond(4, 21, 1), bond(4, 22, 1), bond(5, 23, 1), bond(5, 24, 1), bond(6, 25, 1), bond(6, 26, 1), bond(7, 27, 1), bond(7, 28, 1), bond(8, 29, 1), bond(8, 30, 1), bond(9, 31, 1), bond(9, 32, 1), bond(10, 33, 1), bond(10, 34, 1), bond(11, 35, 1), bond(11, 36, 1), bond(12, 37, 1), bond(12, 38, 1), bond(13, 39, 1), bond(13, 40, 1), bond(14, 41, 1), bond(14, 42, 1), bond(15, 43, 1), bond(15, 44, 1), bond(16, 45, 1), bond(16, 46, 1), bond(17, 47, 1), bond(17, 48, 1), bond(18, 49, 1), bond(18, 50, 1), bond(19, 51, 1), bond(19, 52, 1), bond(20, 53, 1), bond(20, 54, 1), bond(20, 55, 1)],
    },
  },
];
