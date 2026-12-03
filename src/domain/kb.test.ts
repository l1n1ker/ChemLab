// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest';
import { getPeriodicEntry } from './data/periodicTable';
import { getSubstance } from './data/substances';
import { getAllKbCards, KB_ALLOWED_LICENSES } from './kb';

/**
 * FR-37: контрактный тест контента базы знаний (content/kb/).
 * Каждая карточка валидна по схеме, лицензия допустима, entityRef
 * указывает на существующий объект, ссылки — http(s).
 */

describe('FR-37: контент базы знаний', () => {
  const cards = getAllKbCards();

  it('в базе есть карточки', () => {
    expect(cards.length).toBeGreaterThan(0);
  });

  it('id карточек уникальны', () => {
    const ids = cards.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('каждая карточка валидна по схеме и лицензии', () => {
    for (const card of cards) {
      expect(card.id, JSON.stringify(card)).toMatch(/^[a-z0-9-]+$/);
      expect(card.entityRef).toMatch(/^(element|substance):[A-Za-z0-9]+$/);
      expect(card.topic.length).toBeGreaterThan(0);
      expect(card.text.length).toBeGreaterThan(50);
      expect(card.source.length).toBeGreaterThan(0);
      expect(KB_ALLOWED_LICENSES).toContain(card.license);
      for (const link of card.links) {
        expect(link.label.length).toBeGreaterThan(0);
        expect(link.url).toMatch(/^https?:\/\//);
      }
    }
  });

  it('entityRef указывает на существующий объект каталога', () => {
    for (const card of cards) {
      const [kind, target] = card.entityRef.split(':');
      if (kind === 'element') {
        expect(() => getPeriodicEntry(target), card.id).not.toThrow();
      } else {
        expect(() => getSubstance(target), card.id).not.toThrow();
      }
    }
  });
});
