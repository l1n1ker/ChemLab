// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { deriveMolecules, LabStore } from '../domain/labStore';
import { EventRibbon } from './EventRibbon';

/**
 * FR-49 (v0.92): лента событий — граф кружками и линиями; клик по узлу
 * центрирует объект на столе; удалённые объекты — потухшие и некликабельны;
 * одинаковые сущности слиты в один узел с бейджем «×N».
 */

function makeStore() {
  const store = new LabStore();
  store.addSubstance('h2o', { x: 300, y: 300 });
  return store;
}

describe('FR-49: панель «Лента»', () => {
  it('этапы журнала показаны с подсказками и чипами', () => {
    const store = makeStore();
    render(
      <EventRibbon
        store={store}
        state={store.getSnapshot()}
        onLocate={() => {}}
        onClose={() => {}}
      />,
    );
    expect(screen.getByTestId('event-ribbon')).toBeInTheDocument();
    expect(screen.getByText('из Реактивов')).toBeInTheDocument();
    const nodes = screen.getAllByTestId('ribbon-node');
    expect(nodes).toHaveLength(1);
    expect(nodes[0]).toHaveTextContent('H2O');
  });

  it('пустой журнал — честная подпись', () => {
    const store = new LabStore();
    render(
      <EventRibbon
        store={store}
        state={store.getSnapshot()}
        onLocate={() => {}}
        onClose={() => {}}
      />,
    );
    expect(screen.getByText(/Событий пока нет/)).toBeInTheDocument();
  });

  it('Given чип за пределами области, When клик, Then onLocate с координатами объекта', () => {
    const store = makeStore();
    const located: { x: number; y: number }[] = [];
    render(
      <EventRibbon
        store={store}
        state={store.getSnapshot()}
        onLocate={(point) => located.push(point)}
        onClose={() => {}}
      />,
    );
    fireEvent.click(screen.getAllByTestId('ribbon-node')[0]);
    expect(located).toHaveLength(1);
    // Координаты — точка атома молекулы (узел группирует атомы компоненты).
    const atoms = Object.values(store.getSnapshot().atoms);
    const found = atoms.some((a) => a.position.x === located[0].x && a.position.y === located[0].y);
    expect(found).toBe(true);
  });

  it('удалённый объект — потухший узел без клика', () => {
    const store = makeStore();
    const moleculeId = deriveMolecules(store.getSnapshot())[0].id;
    // Удаляем молекулу целиком — атомов не остаётся, узел некликабелен.
    store.removeMolecule(moleculeId);
    render(
      <EventRibbon
        store={store}
        state={store.getSnapshot()}
        onLocate={() => {}}
        onClose={() => {}}
      />,
    );
    // Узел молекулы погашен (атом удалён — молекула распалась) и некликабелен.
    const node = screen.getAllByTestId('ribbon-node')[0] as HTMLButtonElement;
    expect(node).toHaveTextContent('H2O');
    expect(node.disabled).toBe(true);
    expect(node.className).toContain('opacity-60');
  });

  it('одинаковые сущности слиты: две H₂ из Реактивов — один узел с бейджем ×2', () => {
    const store = new LabStore();
    store.addSubstance('h2', { x: 100, y: 100 });
    store.addSubstance('h2', { x: 200, y: 100 });
    render(
      <EventRibbon
        store={store}
        state={store.getSnapshot()}
        onLocate={() => {}}
        onClose={() => {}}
      />,
    );
    expect(screen.getAllByTestId('ribbon-node')).toHaveLength(1);
    expect(screen.getByTestId('ribbon-badge')).toHaveTextContent('×2');
  });
});
