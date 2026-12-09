// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { fireEvent, screen, within } from '@testing-library/react';
import type userEvent from '@testing-library/user-event';

/** Общие хелперы UI-приёмочных тестов стола (App.*.test.tsx). */

export type User = ReturnType<typeof userEvent.setup>;

export function atomNodes(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>('[data-atom-id]')];
}

export function atomByElement(container: HTMLElement, element: string): HTMLElement {
  const node = atomNodes(container).find((n) => n.dataset.element === element);
  if (!node) throw new Error(`Атом ${element} не найден на столе`);
  return node;
}

export function atomsByElement(container: HTMLElement, element: string): HTMLElement[] {
  return atomNodes(container).filter((n) => n.dataset.element === element);
}

export function bondHandle(atomNode: HTMLElement): HTMLElement {
  // FR-3/FR-4 (v0.86): ручка связи — бейдж свободной валентности.
  return within(atomNode).getByLabelText(/^Свободная валентность/);
}

export function createBond(from: HTMLElement, to: HTMLElement) {
  fireEvent.pointerDown(bondHandle(from), { clientX: 0, clientY: 0 });
  fireEvent.pointerUp(to, { clientX: 0, clientY: 0 });
  fireEvent.pointerUp(window, { clientX: 0, clientY: 0 });
}

export async function openShop(user: User) {
  await user.click(screen.getByRole('button', { name: 'Реактивы' }));
  return screen.getByRole('dialog');
}

export function cell(symbol: string): HTMLElement {
  const dialog = screen.getByRole('dialog');
  const el = dialog.querySelector<HTMLElement>(`[data-element-cell="${symbol}"]`);
  if (!el) throw new Error(`Ячейка ${symbol} не найдена`);
  return el;
}

export function card(substanceId: string): HTMLElement {
  const dialog = screen.getByRole('dialog');
  const el = dialog.querySelector<HTMLElement>(`[data-substance-card="${substanceId}"]`);
  if (!el) throw new Error(`Карточка ${substanceId} не найдена`);
  return el;
}

export async function takeAtoms(user: User, symbols: string[]) {
  await openShop(user);
  for (const symbol of symbols) {
    await user.dblClick(cell(symbol));
  }
  await user.click(screen.getByRole('button', { name: 'Готово' }));
}

export async function buildWater(container: HTMLElement, user: User) {
  await takeAtoms(user, ['O', 'H', 'H']);
  const oxygen = atomByElement(container, 'O');
  const hydrogens = atomsByElement(container, 'H');
  createBond(oxygen, hydrogens[0]);
  createBond(oxygen, hydrogens[1]);
  return oxygen;
}

export function inspect(atomNode: HTMLElement) {
  fireEvent.doubleClick(atomNode);
}
