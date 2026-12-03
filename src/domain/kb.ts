// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

/**
 * FR-37: база знаний — микро-карточки content-as-code (content/kb/).
 * Карточка привязана к объекту через entityRef: «element:<символ>» — к
 * карточке атома (FR-33), «substance:<id каталога>» — к веществу (FR-34).
 * Собственные карточки — CC BY 4.0; адаптации из BY-SA источников живут
 * в content/kb-sa/ и сохраняют CC BY-SA 4.0 (SPEC.md, FR-37).
 */

export interface KbLink {
  label: string;
  url: string;
}

export interface KbCard {
  id: string;
  /** «element:H» | «substance:h2o» */
  entityRef: string;
  /** Тема школьной программы. */
  topic: string;
  /** 3–5 предложений. */
  text: string;
  source: string;
  license: string;
  links: KbLink[];
}

/** Лицензии, допустимые для включённого контента (SPEC.md, FR-37). */
export const KB_ALLOWED_LICENSES = ['CC BY 4.0', 'CC BY-SA 4.0', 'CC0 1.0'] as const;

const kbFiles = import.meta.glob('../../content/kb/*.json', {
  eager: true,
  import: 'default',
}) as Record<string, KbCard>;

const CARDS: KbCard[] = Object.values(kbFiles);
const BY_REF = new Map<string, KbCard[]>();
for (const card of CARDS) {
  const list = BY_REF.get(card.entityRef) ?? [];
  list.push(card);
  BY_REF.set(card.entityRef, list);
}

export function getKbCards(entityRef: string): KbCard[] {
  return BY_REF.get(entityRef) ?? [];
}

export function getAllKbCards(): KbCard[] {
  return CARDS;
}
