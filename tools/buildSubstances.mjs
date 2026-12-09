// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

/**
 * Dev-time инструмент (TR-7, SPEC.md 15.5): генерирует
 * src/domain/data/substanceFacts.generated.ts из снапшотов PubChem
 * (content/sources/pubchem/) и структур каталога src/domain/data/substances.ts.
 *
 * Что делает:
 * — сверяет состав атомов снапшота с нашей структурой (несовпадение = ошибка,
 *   значит снят не тот CID);
 * — выравнивает 3D-координаты конформера на порядок атомов нашей структуры
 *   (изоморфизм графов; при ионных записях — выравнивание по элементам,
 *   флаг topologyMatch=false, это не ошибка: PubChem хранит соли как ионы);
 * — эмитит только факты: cid, топология, 3D-координаты. Школьная структура,
 *   названия, классы и свойства остаются в substances.ts (надстройка).
 *
 * Запуск: node tools/buildSubstances.mjs (после node tools/fetchPubChem.mjs)
 */

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const MAP_FILE = 'tools/substances.map.json';
const SNAPSHOT_DIR = 'content/sources/pubchem';
const VIEW_DIR = 'content/sources/pubchem-view';
const SUBSTANCES_TS = 'src/domain/data/substances.ts';
const TARGET = 'src/domain/data/substanceFacts.generated.ts';

const ELEMENT_SYMBOLS = [
  '',
  'H',
  'He',
  'Li',
  'Be',
  'B',
  'C',
  'N',
  'O',
  'F',
  'Ne',
  'Na',
  'Mg',
  'Al',
  'Si',
  'P',
  'S',
  'Cl',
  'Ar',
  'K',
  'Ca',
  'Sc',
  'Ti',
  'V',
  'Cr',
  'Mn',
  'Fe',
  'Co',
  'Ni',
  'Cu',
  'Zn',
  'Ga',
  'Ge',
  'As',
  'Se',
  'Br',
  'Kr',
  'Rb',
  'Sr',
  'Y',
  'Zr',
  'Nb',
  'Mo',
  'Tc',
  'Ru',
  'Rh',
  'Pd',
  'Ag',
  'Cd',
  'In',
  'Sn',
  'Sb',
  'Te',
  'I',
  'Xe',
  'Cs',
  'Ba',
  'La',
  'Ce',
  'Pr',
  'Nd',
  'Pm',
  'Sm',
  'Eu',
  'Gd',
  'Tb',
  'Dy',
  'Ho',
  'Er',
  'Tm',
  'Yb',
  'Lu',
  'Hf',
  'Ta',
  'W',
  'Re',
  'Os',
  'Ir',
  'Pt',
  'Au',
  'Hg',
  'Tl',
  'Pb',
  'Bi',
  'Po',
  'At',
  'Rn',
  'Fr',
  'Ra',
  'Ac',
  'Th',
  'Pa',
  'U',
  'Np',
  'Pu',
  'Am',
  'Cm',
  'Bk',
  'Cf',
  'Es',
  'Fm',
  'Md',
  'No',
  'Lr',
  'Rf',
  'Db',
  'Sg',
  'Bh',
  'Hs',
  'Mt',
  'Ds',
  'Rg',
  'Cn',
  'Nh',
  'Fl',
  'Mc',
  'Lv',
  'Ts',
  'Og',
];

// --- Наши структуры из substances.ts (единственный источник школьной модели) ---

function parseOurStructures() {
  const source = readFileSync(SUBSTANCES_TS, 'utf-8');
  const structures = {};
  const idRe = /id: '([a-z0-9]+)',[\s\S]*?structure: \{[\s\S]*?\},?\s*\},/g;
  for (const blockMatch of source.matchAll(idRe)) {
    const id = blockMatch[1];
    const block = blockMatch[0];
    // Список атомов — всё до поля bonds; внутри могут быть вложенные массивы координат.
    const atomsMatch = block.match(/atoms:\s*\[([\s\S]*?)\](?=,\s*bonds)/);
    const bondsMatch = block.match(/bonds:\s*\[([\s\S]*?)\](?=\s*\})/);
    if (!atomsMatch) throw new Error(`Не разобран блок атомов: ${id}`);
    const atoms = [...atomsMatch[1].matchAll(/atom\('([A-Za-z]+)'/g)].map((m) => m[1]);
    const bonds = bondsMatch
      ? [...bondsMatch[1].matchAll(/bond\((\d+),\s*(\d+),\s*(\d)/g)].map((m) => [
          Number(m[1]),
          Number(m[2]),
          Number(m[3]),
        ])
      : [];
    structures[id] = { atoms, bonds };
  }
  return structures;
}

/** Агрегатное состояние при н.у. из substances.ts — для санитарных фильтров. */
function parseStates() {
  const source = readFileSync(SUBSTANCES_TS, 'utf-8');
  const states = {};
  const idRe = /id: '([a-z0-9]+)'/g;
  let m;
  while ((m = idRe.exec(source))) {
    const nextId = source.indexOf("id: '", m.index + 1);
    const rest = source.slice(m.index, nextId === -1 ? undefined : nextId);
    const st = rest.match(/stateAtSTP: '(gas|liquid|solid)'/);
    states[m[1]] = st ? st[1] : undefined;
  }
  return states;
}

/** Кураторские свойства из substances.ts — для сверки со снапшотом. */
function parseCuratedProperties() {
  const source = readFileSync(SUBSTANCES_TS, 'utf-8');
  const props = {};
  const idRe = /id: '([a-z0-9]+)',[\s\S]*?properties: \{([\s\S]*?)\}/g;
  for (const m of source.matchAll(idRe)) {
    const body = m[2];
    const num = (key) => {
      const match = body.match(new RegExp(`${key}: (-?[\\d.]+)`));
      return match ? Number(match[1]) : undefined;
    };
    const unit = body.match(/densityUnit: '(g\/cm3|g\/L)'/);
    props[m[1]] = {
      ...(num('mp') !== undefined ? { mp: num('mp') } : {}),
      ...(num('bp') !== undefined ? { bp: num('bp') } : {}),
      ...(num('density') !== undefined ? { density: num('density') } : {}),
      ...(unit ? { densityUnit: unit[1] } : {}),
    };
  }
  return props;
}

// --- Свойства из PUG View ---

function walkSections(sections, heading, values) {
  for (const section of sections ?? []) {
    if (section.TOCHeading === heading) {
      for (const info of section.Information ?? []) {
        if (info.Value) values.push(info.Value);
      }
    }
    walkSections(section.Section, heading, values);
  }
}

function numberOrCelsius(values) {
  // Приоритет — строкам с явным °C: голые Number могут быть в других условиях/единицах.
  for (const value of values) {
    for (const item of value.StringWithMarkup ?? []) {
      const match = item.String.match(/(-?[\d,]+(?:\.\d+)?)\s*°C/);
      if (match) return Number(match[1].replace(/,/g, ''));
    }
  }
  for (const value of values) {
    if (Array.isArray(value.Number)) return value.Number[0];
  }
  return undefined;
}

function extractDensity(values) {
  for (const value of values) {
    for (const item of value.StringWithMarkup ?? []) {
      const match = item.String.match(/(\d+(?:\.\d+)?)\s*g\/(cm3|cu cm|mL|cc)/);
      if (match) return { density: Number(match[1]), densityUnit: 'g/cm3' };
      const matchL = item.String.match(/(\d+(?:\.\d+)?)\s*g\/L/);
      if (matchL) return { density: Number(matchL[1]), densityUnit: 'g/L' };
    }
  }
  return undefined;
}

function extractViewProperties(cid) {
  let view;
  try {
    view = JSON.parse(readFileSync(`${VIEW_DIR}/${cid}.json`, 'utf-8'));
  } catch {
    return {};
  }
  const sections = view.Record?.Section ?? [];
  const collect = (heading) => {
    const values = [];
    walkSections(sections, heading, values);
    return values;
  };
  const mp = numberOrCelsius(collect('Melting Point'));
  const bp = numberOrCelsius(collect('Boiling Point'));
  const density = extractDensity(collect('Density'));
  const props = {};
  if (mp !== undefined) props.mp = mp;
  if (bp !== undefined) props.bp = bp;
  if (density) Object.assign(props, density);
  return props;
}

// --- Снапшот PubChem ---

function parseSnapshot(cid) {
  const record = JSON.parse(readFileSync(join(SNAPSHOT_DIR, `${cid}.json`), 'utf-8'));
  const compound = record.PC_Compounds[0];
  const aids = compound.atoms.aid;
  const elements = compound.atoms.element.map((n) => ELEMENT_SYMBOLS[n]);
  const byAid = new Map(aids.map((aid, i) => [aid, i]));
  const bonds = (compound.bonds?.aid1 ?? []).map((a1, i) => [
    byAid.get(a1),
    byAid.get(compound.bonds.aid2[i]),
  ]);
  // 3D-конформер (есть не у всех: у ионных твёрдых — только 2D).
  let coords3d = null;
  for (const coord of compound.coords ?? []) {
    const conformer = coord.conformers?.[0];
    if (conformer && Array.isArray(conformer.z)) {
      coords3d = aids.map((_, i) => [conformer.x[i], conformer.y[i], conformer.z[i]]);
      break;
    }
  }
  return { elements, bonds, coords3d };
}

// --- Выравнивание ---

function countMap(list) {
  const counts = new Map();
  for (const item of list) counts.set(item, (counts.get(item) ?? 0) + 1);
  return counts;
}

function edgeKey(a, b) {
  return a < b ? `${a}-${b}` : `${b}-${a}`;
}

/** Изоморфизм наших и снапшотовских графов (без учёта кратности/типа). */
function alignByIsomorphism(our, snap) {
  const snapAdj = new Map(snap.elements.map((_, i) => [i, new Set()]));
  for (const [a, b] of snap.bonds) {
    snapAdj.get(a).add(b);
    snapAdj.get(b).add(a);
  }
  const order = our.atoms.map((_, i) => i);
  const used = new Array(snap.elements.length).fill(false);
  const mapping = new Array(our.atoms.length).fill(-1);

  function fits(ourIndex, snapIndex) {
    for (const [oa, ob] of our.bonds) {
      if (oa === ourIndex && mapping[ob] !== -1 && !snapAdj.get(snapIndex).has(mapping[ob]))
        return false;
      if (ob === ourIndex && mapping[oa] !== -1 && !snapAdj.get(snapIndex).has(mapping[oa]))
        return false;
    }
    return true;
  }

  function step(pos) {
    if (pos === order.length) return true;
    const ourIndex = order[pos];
    for (let s = 0; s < snap.elements.length; s++) {
      if (used[s] || snap.elements[s] !== our.atoms[ourIndex]) continue;
      if (!fits(ourIndex, s)) continue;
      used[s] = true;
      mapping[ourIndex] = s;
      if (step(pos + 1)) return true;
      mapping[ourIndex] = -1;
      used[s] = false;
    }
    return false;
  }

  return step(0) ? mapping : null;
}

/** Запасное выравнивание по элементам (ионные записи PubChem — ионы разрознены). */
function alignByElementOrder(our, snap) {
  const byElement = new Map();
  snap.elements.forEach((el, i) => {
    if (!byElement.has(el)) byElement.set(el, []);
    byElement.get(el).push(i);
  });
  const cursors = new Map();
  return our.atoms.map((el) => {
    const list = byElement.get(el) ?? [];
    const k = cursors.get(el) ?? 0;
    cursors.set(el, k + 1);
    return list[k] ?? 0;
  });
}

// --- Генерация ---

const map = JSON.parse(readFileSync(MAP_FILE, 'utf-8'));
const structures = parseOurStructures();
const curated = parseCuratedProperties();
const states = parseStates();
const facts = {};
let warnings = 0;

function diff(field, ours, theirs, tolerance) {
  if (ours === undefined || theirs === undefined) return null;
  const delta = Math.abs(ours - theirs);
  if (delta <= tolerance) return null;
  return `${field}: каталог ${ours} vs PubChem ${theirs}`;
}

for (const entry of map) {
  if (!entry.cid) {
    console.log(`SKIP: ${entry.id} — нет CID (снимите снапшот)`);
    continue;
  }
  const our = structures[entry.id];
  if (!our) throw new Error(`Нет структуры в substances.ts для ${entry.id}`);
  const snap = parseSnapshot(entry.cid);

  // Состав атомов обязан совпасть — иначе снят не тот CID.
  const ourCounts = JSON.stringify([...countMap(our.atoms)].sort());
  const snapCounts = JSON.stringify([...countMap(snap.elements)].sort());
  if (ourCounts !== snapCounts) {
    throw new Error(
      `Состав не совпал для ${entry.id} (CID ${entry.cid}): наши ${ourCounts}, снапшот ${snapCounts}`,
    );
  }

  let topologyMatch = true;
  let mapping = alignByIsomorphism(our, snap);
  if (!mapping) {
    topologyMatch = false;
    mapping = alignByElementOrder(our, snap);
    console.log(
      `WARN: ${entry.id} — топология снапшота иная (ионная запись?), координаты выровнены по элементам`,
    );
    warnings += 1;
  }

  const coords = snap.coords3d ? mapping.map((snapIndex) => snap.coords3d[snapIndex]) : null;
  const viewProps = extractViewProperties(entry.cid);
  // Санитарные фильтры извлекателя PUG View (TR-7, тип 2, v0.41):
  // mp > bp — физически невозможно, экстрактор взял не ту строку → mp отбрасываем;
  // плотность газа в г/см³ — не та единица → отбрасываем.
  if (viewProps.mp !== undefined && viewProps.bp !== undefined && viewProps.mp > viewProps.bp) {
    delete viewProps.mp;
    console.log(`WARN: ${entry.id} — mp > bp в снапшоте, mp отброшена (тип 2)`);
    warnings += 1;
  }
  if (states[entry.id] === 'gas' && viewProps.densityUnit === 'g/cm3') {
    delete viewProps.density;
    delete viewProps.densityUnit;
    console.log(`WARN: ${entry.id} — плотность газа в г/см³, отброшена (тип 2)`);
    warnings += 1;
  }
  const ourProps = curated[entry.id] ?? {};
  for (const note of [
    diff('mp', ourProps.mp, viewProps.mp, 2),
    diff('bp', ourProps.bp, viewProps.bp, 2),
    diff('density', ourProps.density, viewProps.density, 0.05 * Math.max(ourProps.density ?? 1, 1)),
  ]) {
    if (note) {
      console.log(`WARN: ${entry.id} — ${note}`);
      warnings += 1;
    }
  }
  facts[entry.id] = {
    cid: entry.cid,
    topologyMatch,
    ...(coords ? { coords } : {}),
    ...(Object.keys(viewProps).length > 0 ? { properties: viewProps } : {}),
  };
}

const body = Object.entries(facts)
  .map(([id, f]) => {
    const coords = f.coords ? `, coords: ${JSON.stringify(f.coords)}` : '';
    const properties = f.properties ? `, properties: ${JSON.stringify(f.properties)}` : '';
    return `  ${id}: { cid: ${f.cid}, topologyMatch: ${f.topologyMatch}${coords}${properties} },`;
  })
  .join('\n');

const out = `// ChemLab — interactive chemistry lab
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
${body}
};
`;

writeFileSync(TARGET, out);
console.log(`OK: ${TARGET} — ${Object.keys(facts).length} веществ, предупреждений: ${warnings}`);
void readdirSync;
