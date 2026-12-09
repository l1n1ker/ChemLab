// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest';
import { rejectionMessage } from '../i18n/rejectionMessage';
import { ELEMENTS } from './data/elements';
import { ELEMENT_FACTS } from './data/elementsFacts.generated';
import { deriveMolecules, LabStore } from './labStore';
import { freeValence } from './validation';

describe('v0.40: полная таблица — 118 активных (SPEC.md 7.1)', () => {
  it('справочник содержит все 118 элементов; валентности школьных — рукописные, остальных — из снапшота', () => {
    expect(Object.keys(ELEMENTS)).toHaveLength(118);
    expect(ELEMENTS.Li.valences).toEqual([1]);
    expect(ELEMENTS.Pb.valences).toEqual([2, 4]);
    expect(ELEMENTS.Mn.valences).toEqual([2, 4, 7]);
    expect(ELEMENTS.He.valences).toEqual([]);
    expect(ELEMENTS.Ne.valences).toEqual([]);
    // Электроотрицательность у благородных газов не выдумывается (P1).
    expect(ELEMENTS.He.electronegativity).toBeUndefined();
  });

  it('Zn (валентность II): две связи допустимы, третья отклонена', () => {
    const lab = new LabStore();
    const zn = lab.addAtom('Zn', { x: 100, y: 100 });
    const cl1 = lab.addAtom('Cl', { x: 40, y: 100 });
    const cl2 = lab.addAtom('Cl', { x: 160, y: 100 });
    const cl3 = lab.addAtom('Cl', { x: 100, y: 180 });
    expect(lab.createBond(zn, cl1, 1).ok).toBe(true);
    expect(lab.createBond(zn, cl2, 1).ok).toBe(true);
    expect(lab.createBond(zn, cl3, 1).ok).toBe(false);
  });

  it('Pb [2, 4]: автоматическая эскалация на старшую валентность (DR-2)', () => {
    const lab = new LabStore();
    const pb = lab.addAtom('Pb', { x: 100, y: 100 });
    const hs = [0, 1, 2, 3].map((i) => lab.addAtom('H', { x: 100 + i * 60, y: 200 }));
    for (const h of hs) {
      expect(lab.createBond(pb, h, 1).ok).toBe(true);
    }
    const h5 = lab.addAtom('H', { x: 100, y: 300 });
    expect(lab.createBond(pb, h5, 1).ok).toBe(false);
  });

  it('He: связь отклоняется — «благородный газ не образует соединений» (FR-5)', () => {
    const lab = new LabStore();
    const he = lab.addAtom('He', { x: 100, y: 100 });
    const h = lab.addAtom('H', { x: 160, y: 100 });
    const result = lab.createBond(he, h, 1);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.rejection.code).toBe('inert-gas');
      expect(rejectionMessage(result.rejection)).toContain('благородный газ');
    }
    expect(freeValence(lab.getSnapshot().atoms[he], lab.getSnapshot().bonds)).toBe(0);
  });
});

describe('v0.29: каталог под элементы расширения и TR-7', () => {
  it('ZnO, ZnCl₂, PbO, AgCl и простые Zn/Pb распознаются по структуре (DR-6)', () => {
    const lab = new LabStore();
    for (const id of ['zno', 'zncl2', 'pbo', 'agcl', 'zn', 'pb']) {
      lab.addSubstance(id, { x: 100, y: 100 });
    }
    const recognized = deriveMolecules(lab.getSnapshot())
      .map((m) => m.substance?.id)
      .sort();
    expect(recognized).toEqual(['agcl', 'pb', 'pbo', 'zn', 'zncl2', 'zno']);
  });

  it('Zn + Cl2 → ZnCl2 запускается из библиотеки (v0.29)', () => {
    const lab = new LabStore();
    lab.addSubstance('zn', { x: 100, y: 100 });
    lab.addSubstance('cl2', { x: 300, y: 100 });
    const molecules = deriveMolecules(lab.getSnapshot());
    const outcome = lab.runReaction(
      molecules.map((m) => m.id),
      { origin: { x: 500, y: 100 }, width: 200 },
    );
    expect(outcome.ok).toBe(true);
    const substances = deriveMolecules(lab.getSnapshot()).map((m) => m.substance?.id);
    expect(substances).toEqual(['zncl2']);
  });

  it('H₂O₂ — FR-39 честно недоступен (без пути получения; v0.69: AgCl убран из примера — теперь получается осаждением)', () => {
    const lab = new LabStore();
    lab.addSubstance('h2o2', { x: 100, y: 100 });
    const [molecule] = deriveMolecules(lab.getSnapshot());
    expect(lab.decomposeMolecule(molecule.id)).toEqual({ ok: false, reason: 'no-reaction' });
  });
});

describe('TR-7: факты элементов из снапшота (генератор tools/buildElements.mjs)', () => {
  it('118 элементов; ЭО Полинга — где справочно определена', () => {
    expect(Object.keys(ELEMENT_FACTS)).toHaveLength(118);
    expect(ELEMENT_FACTS.Zn.electronegativity).toBeCloseTo(1.65);
    expect(ELEMENT_FACTS.He.electronegativity).toBeUndefined();
    expect(ELEMENT_FACTS.O.atomicMass).toBeCloseTo(15.999, 3);
  });

  it('справочник собран из фактов и overlay: массы не изменились', () => {
    expect(ELEMENTS.H.atomicMass).toBeCloseTo(1.008, 3);
    expect(ELEMENTS.O.atomicMass).toBeCloseTo(15.999, 3);
    expect(ELEMENTS.He.atomicMass).toBeCloseTo(4.003, 3);
    expect(ELEMENTS.Pb.electronegativity).toBeCloseTo(2.33);
  });
});

describe('newId fallback: хостинг по LAN (http://<IP> — незащищённый контекст)', () => {
  it('стол работает без crypto.randomUUID: addAtom/addSubstance создают объекты', () => {
    const original = crypto.randomUUID;
    // Эмуляция незащищённого контекста: randomUUID отсутствует.
    Object.defineProperty(crypto, 'randomUUID', { value: undefined, configurable: true });
    try {
      const lab = new LabStore();
      const a = lab.addAtom('O', { x: 0, y: 0 });
      const b = lab.addAtom('H', { x: 10, y: 10 });
      expect(a).not.toBe(b);
      expect(a).toMatch(/^[0-9a-f-]{36}$/);
      expect(Object.keys(lab.getSnapshot().atoms)).toHaveLength(2);
      lab.addSubstance('h2o', { x: 100, y: 100 });
      expect(Object.keys(lab.getSnapshot().atoms)).toHaveLength(5);
    } finally {
      Object.defineProperty(crypto, 'randomUUID', { value: original, configurable: true });
    }
  });
});
