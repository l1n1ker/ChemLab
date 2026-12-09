// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

/**
 * Библиотека реакций M2 (SPEC.md 7.3, ≥15; v0.14).
 * Реагенты/продукты — id веществ каталога (идентификация структурная, DR-6).
 * type — школьный класс реакции (п. 14.5, v0.14).
 * info — справочная карточка реакции (FR-45, v0.69): опциональный блок,
 * заполняется только из зафиксированных источников (P1).
 */

export type ReactionType =
  | 'combination'
  | 'decomposition'
  | 'substitution'
  | 'exchange'
  | 'combustion';

/** FR-45: справочная карточка реакции. Все поля опциональны. */
export interface ReactionInfo {
  /** Тепловой эффект, кДж/моль: минус — экзотермическая, плюс — эндотермическая. */
  enthalpyKjPerMol?: number;
  /** Условия: температура, давление, среда. */
  conditions?: string;
  catalyst?: string;
  /** Краткий механизм (1–2 фразы). */
  mechanism?: string;
  /** Обратимая реакция (⇌); в M3 только отображается, поведение не меняет. */
  reversible?: boolean;
  sideProducts?: string;
}

export interface Reaction {
  id: string;
  equation: string;
  type: ReactionType;
  /** id вещества → стехиометрический коэффициент. */
  reactants: Record<string, number>;
  products: Record<string, number>;
  info?: ReactionInfo;
}

function reaction(
  id: string,
  equation: string,
  type: ReactionType,
  reactants: Record<string, number>,
  products: Record<string, number>,
  info?: ReactionInfo,
): Reaction {
  return { id, equation, type, reactants, products, info };
}

export const REACTIONS: Reaction[] = [
  reaction('h2-o2', '2H2 + O2 → 2H2O', 'combination', { h2: 2, o2: 1 }, { h2o: 2 }),
  reaction('c-o2', 'C + O2 → CO2', 'combustion', { c: 1, o2: 1 }, { co2: 1 }),
  reaction('co-o2', '2CO + O2 → 2CO2', 'combustion', { co: 2, o2: 1 }, { co2: 2 }),
  // FR-45, первая партия (v0.69): справочный текст пользователя.
  reaction(
    'ch4-o2',
    'CH4 + 2O2 → CO2 + 2H2O',
    'combustion',
    { ch4: 1, o2: 2 },
    { co2: 1, h2o: 2 },
    {
      enthalpyKjPerMol: -890,
      conditions: 'T > 600 °C или искра; катализатор не требуется',
      mechanism: 'радикально-цепной: инициирование (CH₄ + O₂ → CH₃• + HO₂•), развитие и обрыв цепи',
      sideProducts: 'при недостатке O₂ — CO и сажа; при высокой температуре — NOx',
    },
  ),
  reaction(
    'n2-h2',
    'N2 + 3H2 ⇌ 2NH3',
    'combination',
    { n2: 1, h2: 3 },
    { nh3: 2 },
    {
      enthalpyKjPerMol: -92,
      conditions: '400–500 °C, 200–300 бар',
      catalyst: 'Fe с промоторами (K₂O, Al₂O₃)',
      mechanism:
        'адсорбция N₂ на катализаторе и последовательное гидрирование (N → NH → NH₂ → NH₃)',
      reversible: true,
      sideProducts: 'практически нет, селективность высокая',
    },
  ),
  reaction('na-cl2', '2Na + Cl2 → 2NaCl', 'combination', { na: 2, cl2: 1 }, { nacl: 2 }),
  reaction(
    'hcl-naoh',
    'HCl + NaOH → NaCl + H2O',
    'exchange',
    { hcl: 1, naoh: 1 },
    { nacl: 1, h2o: 1 },
    {
      enthalpyKjPerMol: -57,
      conditions: 'водный раствор, комнатная температура',
      mechanism: 'H₃O⁺ + OH⁻ → 2 H₂O; диффузионно-контролируемая, барьер ≈ 0',
    },
  ),
  reaction('cao-h2o', 'CaO + H2O → Ca(OH)2', 'combination', { cao: 1, h2o: 1 }, { caoh2: 1 }),
  reaction(
    'co2-caoh2',
    'CO2 + Ca(OH)2 → CaCO3 + H2O',
    'exchange',
    { co2: 1, caoh2: 1 },
    { caco3: 1, h2o: 1 },
  ),
  reaction('s-o2', 'S + O2 → SO2', 'combustion', { s: 1, o2: 1 }, { so2: 1 }),
  reaction(
    'so2-o2',
    '2SO2 + O2 ⇌ 2SO3',
    'combination',
    { so2: 2, o2: 1 },
    { so3: 2 },
    {
      enthalpyKjPerMol: -198,
      conditions: '400–450 °C, 1–2 бар',
      catalyst: 'V₂O₅',
      mechanism: 'адсорбция SO₂ и O на поверхности, маршрут V⁺⁵/V⁺⁴',
      reversible: true,
      sideProducts: 'при высокой температуре — разложение SO₃',
    },
  ),
  reaction('h2o2', '2H2O2 → 2H2O + O2', 'decomposition', { h2o2: 2 }, { h2o: 2, o2: 1 }),
  reaction('h2-cl2', 'H2 + Cl2 → 2HCl', 'combination', { h2: 1, cl2: 1 }, { hcl: 2 }),
  reaction('no-o2', '2NO + O2 → 2NO2', 'combination', { no: 2, o2: 1 }, { no2: 2 }),
  reaction('n2-o2', 'N2 + O2 → 2NO', 'combination', { n2: 1, o2: 1 }, { no: 2 }),
  reaction(
    'fe-hcl',
    'Fe + 2HCl → FeCl2 + H2',
    'substitution',
    { fe: 1, hcl: 2 },
    { fecl2: 1, h2: 1 },
  ),
  reaction(
    'cl2-kbr',
    'Cl2 + 2KBr → 2KCl + Br2',
    'substitution',
    { cl2: 1, kbr: 2 },
    { kcl: 2, br2: 1 },
  ),
  // Дополнение v0.29 (SPEC.md 7.3): под элементы расширения v0.28.
  reaction('zn-cl2', 'Zn + Cl2 → ZnCl2', 'combination', { zn: 1, cl2: 1 }, { zncl2: 1 }),
  reaction('zn-o2', '2Zn + O2 → 2ZnO', 'combination', { zn: 2, o2: 1 }, { zno: 2 }),
  reaction('pb-o2', '2Pb + O2 → 2PbO', 'combination', { pb: 2, o2: 1 }, { pbo: 2 }),
  // Дополнение v0.69 (SPEC.md 7.3): этерификация и осаждение AgCl.
  reaction(
    'esterification',
    'CH3COOH + C2H5OH ⇌ CH3COOC2H5 + H2O',
    'substitution',
    { ch3cooh: 1, c2h5oh: 1 },
    { nameethylacetate: 1, h2o: 1 },
    {
      enthalpyKjPerMol: -5,
      conditions: '60–80 °C; избыток спирта и отгонка воды сдвигают равновесие',
      catalyst: 'H₂SO₄ (H⁺)',
      mechanism:
        'протонирование C=O → атака спирта → тетраэдрический интермедиат → отщепление воды',
      reversible: true,
      sideProducts: 'при высокой температуре — диэтиловый эфир; возможен обратный гидролиз',
    },
  ),
  reaction(
    'agno3-nacl',
    'AgNO3 + NaCl → AgCl + NaNO3',
    'exchange',
    { agno3: 1, nacl: 1 },
    { agcl: 1, nano3: 1 },
    {
      enthalpyKjPerMol: -65,
      conditions: 'водный раствор, комнатная температура',
      mechanism: 'нуклеация и рост кристаллов AgCl (Ksp ≈ 1.8·10⁻¹⁰)',
      sideProducts: 'соосаждение примесей; избыток Cl⁻ растворяет осадок через комплекс [AgCl₂]⁻',
    },
  ),
];

export function getReaction(id: string): Reaction {
  const found = REACTIONS.find((r) => r.id === id);
  if (!found) throw new Error(`Неизвестная реакция: ${id}`);
  return found;
}
