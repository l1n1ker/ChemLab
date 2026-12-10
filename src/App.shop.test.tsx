// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from './App';
import {
  atomByElement,
  atomNodes,
  atomsByElement,
  card,
  cell,
  createBond,
  openShop,
  takeAtoms,
} from './test/appHelpers';

describe('FR-28: магазин — модалка с периодической таблицей и корзиной', () => {
  it('полная таблица активна (v0.40): все 118 элементов доступны, затемнённых нет', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openShop(user);

    expect(cell('O').dataset.dimmed).toBeUndefined();
    expect(cell('Og').dataset.dimmed).toBeUndefined(); // активен, не затемнён
    expect(cell('Og').getAttribute('aria-disabled')).toBe('false');
    expect(cell('Og').title).not.toContain('Откроется позже');
  });

  it('корзина O×1 + H×2 → «Готово» → три атома рядком от верхнего левого угла', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await openShop(user);

    await user.dblClick(cell('O'));
    await user.dblClick(cell('H'));
    await user.dblClick(cell('H'));

    // Корзина: чипы со счётчиками; модалка не закрылась при выборе.
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'H ×2' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'O' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Готово' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    const atoms = atomNodes(container);
    expect(atoms).toHaveLength(3);
    // FR-48 (v0.87): рядом по bbox атома (96 px + зазор 16), центры в середине bbox.
    expect(atoms.map((a) => a.style.top)).toEqual(['118px', '118px', '118px']);
    const xs = atoms.map((a) => parseInt(a.style.left, 10)).sort((a, b) => a - b);
    expect(xs).toEqual([108, 220, 332]);
  });

  it('Esc — отмена: корзина очищается, на столе ничего не появляется', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await openShop(user);
    await user.dblClick(cell('O'));
    fireEvent.keyDown(window, { key: 'Escape' });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(atomNodes(container)).toHaveLength(0);
  });

  it('FR-1 сохраняется: взятие неограниченно (два захода по одному O)', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await takeAtoms(user, ['O']);
    await takeAtoms(user, ['O']);
    expect(atomsByElement(container, 'O')).toHaveLength(2);
  });
});

describe('FR-3 (v0.74): бейдж свободной валентности с подсказкой', () => {
  it('у атома O бейдж «2» с подсказкой «Свободная валентность: 2 — …»', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openShop(user);
    await user.dblClick(cell('O'));
    await user.click(screen.getByRole('button', { name: 'Готово' }));
    const badge = screen.getByTitle(
      'Свободная валентность: 2 — сколько связей атом ещё может образовать. Потяните, чтобы создать связь',
    );
    expect(badge).toBeInTheDocument();
    expect(badge.textContent).toBe('2');
  });
});

describe('FR-29: фильтры и поиск таблицы', () => {
  it('фильтр «неметалл»: 17 совпадений (все 118 активны, v0.40), сетка не перестраивается, затемнённые некликабельны', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openShop(user);

    await user.selectOptions(screen.getByLabelText('Категория'), 'nonmetal');

    expect(screen.getByText('Совпадений: 17')).toBeInTheDocument();
    const na = cell('Na');
    expect(na.dataset.dimmed).toBe('true');
    // Позиция Na не изменилась (gridColumn всё ещё 2).
    expect(na.style.gridColumn).toBe('2');

    await user.click(na);
    expect(screen.getByText('Элемент не соответствует фильтру')).toBeInTheDocument();

    await user.click(
      within(screen.getByRole('status')).getByRole('button', { name: 'Сбросить фильтры' }),
    );
    expect(screen.getByText('Совпадений: 118')).toBeInTheDocument();
  });

  it('текстовый поиск по названию и символу', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openShop(user);

    await user.type(screen.getByPlaceholderText('Поиск: символ, название, формула'), 'кисл');
    expect(screen.getByText('Совпадений: 1')).toBeInTheDocument();

    await user.clear(screen.getByPlaceholderText('Поиск: символ, название, формула'));
    await user.type(screen.getByPlaceholderText('Поиск: символ, название, формула'), 'Cl');
    expect(screen.getByText('Совпадений: 1')).toBeInTheDocument();
  });

  it('фильтры не влияют на корзину', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openShop(user);
    await user.dblClick(cell('O'));
    await user.selectOptions(screen.getByLabelText('Категория'), 'metal');
    expect(screen.getByRole('button', { name: 'O' })).toBeInTheDocument();
  });
});

describe('FR-30 (v0.46): единая таблица с двойной нумерацией групп', () => {
  it('строки IUPAC (1–18) и школьная (I A…VIII B) видны одновременно; клик по IUPAC-заголовку выделяет колонку, фильтры сохраняются', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openShop(user);

    // Обе строки заголовков присутствуют одновременно, переключателя нет.
    expect(screen.getByRole('button', { name: 'VII A' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '17' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'IUPAC' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Менделеевская' })).toBeNull();

    await user.selectOptions(screen.getByLabelText('Категория'), 'nonmetal');
    // Клик по IUPAC-заголовку «17» выделяет колонку галогенов.
    await user.click(screen.getByRole('button', { name: '17' }));
    expect(cell('Cl').dataset.dimmed).toBeUndefined();
    expect(cell('O').dataset.dimmed).toBe('true');
  });
});

describe('FR-31/FR-32: вкладка «Вещества»', () => {
  it('H₂O×1 и CO₂×2 → «Готово» → три молекулы на столе', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await openShop(user);
    await user.click(screen.getByRole('tab', { name: 'Вещества' }));

    await user.dblClick(card('h2o'));
    await user.dblClick(card('co2'));
    await user.dblClick(card('co2'));
    expect(screen.getByRole('button', { name: /CO2 ×2/ })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Готово' }));

    expect(atomNodes(container)).toHaveLength(9); // 3 + 3 + 3 атома
    const labels = container.querySelectorAll('[data-molecule-label]');
    expect(labels).toHaveLength(3);
    expect(labels[0].textContent).toContain('H2O');

    // FR-34 (v0.23): молярная масса — в меню свойств по клику на формулу.
    await user.click(
      within(labels[0] as HTMLElement).getByRole('button', { name: 'Свойства вещества' }),
    );
    const menu = screen.getByRole('menu', { name: 'Свойства вещества' });
    expect(menu.textContent).toContain('Вода');
    expect(menu.textContent).toContain('18,015');
  });

  it('фильтр «кислота»: в списке только кислоты; поиск OH2 находит воду; тег применяет фильтр (v0.42)', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openShop(user);
    await user.click(screen.getByRole('tab', { name: 'Вещества' }));

    // Реальная фильтрация (v0.42): несовпадающие строки удаляются из списка.
    await user.selectOptions(screen.getByLabelText('Класс'), 'acid');
    expect(card('hcl')).toBeInTheDocument();
    expect(card('h2s')).toBeInTheDocument();
    expect(screen.getByRole('dialog').querySelector('[data-substance-card="h2o"]')).toBeNull();

    await user.selectOptions(screen.getByLabelText('Класс'), 'any');
    await user.type(screen.getByPlaceholderText('Поиск: символ, название, формула'), 'OH2');
    expect(card('h2o')).toBeInTheDocument();
    expect(screen.getByRole('dialog').querySelector('[data-substance-card="h2o2"]')).toBeNull();

    // Кликабельный тег (v0.42): нажатие тега состояния применяет фильтр.
    await user.clear(screen.getByPlaceholderText('Поиск: символ, название, формула'));
    await user.click(within(card('h2o')).getByRole('button', { name: 'жидкость' }));
    expect(screen.getByLabelText('Состояние при н.у.')).toHaveValue('liquid');
    expect(screen.getByRole('dialog').querySelector('[data-substance-card="h2"]')).toBeNull();
  });

  it('issue #2: панель фильтров закреплена — не входит в скроллящийся список', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openShop(user);
    await user.click(screen.getByRole('tab', { name: 'Вещества' }));

    const list = screen.getByTestId('substances-list');
    // Список скроллится, строки веществ — внутри него…
    expect(list.querySelector('[data-substance-card="h2o"]')).not.toBeNull();
    // …а панель фильтров — снаружи и потому остаётся на месте при прокрутке.
    expect(list.contains(screen.getByLabelText('Класс'))).toBe(false);
    expect(list.contains(screen.getByPlaceholderText('Поиск: символ, название, формула'))).toBe(
      false,
    );
  });
});

describe('v0.28: расширенная таблица элементов (31 активный)', () => {
  it('Zn активен в таблице: берётся в корзину, на столе карточка «Цинк»', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await takeAtoms(user, ['Zn']);
    const zinc = atomByElement(container, 'Zn');
    expect(zinc).toBeDefined();

    // FR-33: карточка атома.
    fireEvent.pointerDown(zinc, { clientX: 0, clientY: 0 });
    fireEvent.pointerUp(window, { clientX: 0, clientY: 0 });
    const card = container.querySelector('[data-atom-card]') as HTMLElement;
    expect(card.textContent).toContain('Цинк');
  });

  it('He: бейдж валентности 0; связь отклонена с объяснением «благородный газ»', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await takeAtoms(user, ['He', 'H']);
    const helium = atomByElement(container, 'He');
    const hydrogen = atomByElement(container, 'H');

    // FR-3: свободных валентностей нет — бейдж 0.
    expect(helium.textContent).toContain('0');

    createBond(helium, hydrogen);
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain('благородный газ и не образует соединений');
    // Связь не создана — молекула не появилась.
    expect(container.querySelector('[data-molecule-label]')).toBeNull();
  });
});
