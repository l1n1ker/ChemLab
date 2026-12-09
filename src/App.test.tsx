// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from './App';
import { resetVisualSettings } from './visualSettings';

/** Критерии приёмки FR-1…FR-8 и FR-28…FR-34 (SPEC.md, раздел 5) как тест-кейсы. */

function atomNodes(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>('[data-atom-id]')];
}

function atomByElement(container: HTMLElement, element: string): HTMLElement {
  const node = atomNodes(container).find((n) => n.dataset.element === element);
  if (!node) throw new Error(`Атом ${element} не найден на столе`);
  return node;
}

function atomsByElement(container: HTMLElement, element: string): HTMLElement[] {
  return atomNodes(container).filter((n) => n.dataset.element === element);
}

function bondHandle(atomNode: HTMLElement): HTMLElement {
  return within(atomNode).getByLabelText('Ручка связи');
}

function createBond(from: HTMLElement, to: HTMLElement) {
  fireEvent.pointerDown(bondHandle(from), { clientX: 0, clientY: 0 });
  fireEvent.pointerUp(to, { clientX: 0, clientY: 0 });
  fireEvent.pointerUp(window, { clientX: 0, clientY: 0 });
}

async function openShop(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Реактивы' }));
  return screen.getByRole('dialog');
}

function cell(symbol: string): HTMLElement {
  const dialog = screen.getByRole('dialog');
  const el = dialog.querySelector<HTMLElement>(`[data-element-cell="${symbol}"]`);
  if (!el) throw new Error(`Ячейка ${symbol} не найдена`);
  return el;
}

function card(substanceId: string): HTMLElement {
  const dialog = screen.getByRole('dialog');
  const el = dialog.querySelector<HTMLElement>(`[data-substance-card="${substanceId}"]`);
  if (!el) throw new Error(`Карточка ${substanceId} не найдена`);
  return el;
}

async function takeAtoms(user: ReturnType<typeof userEvent.setup>, symbols: string[]) {
  await openShop(user);
  for (const symbol of symbols) {
    await user.dblClick(cell(symbol));
  }
  await user.click(screen.getByRole('button', { name: 'Готово' }));
}

async function buildWater(container: HTMLElement, user: ReturnType<typeof userEvent.setup>) {
  await takeAtoms(user, ['O', 'H', 'H']);
  const oxygen = atomByElement(container, 'O');
  const hydrogens = atomsByElement(container, 'H');
  createBond(oxygen, hydrogens[0]);
  createBond(oxygen, hydrogens[1]);
  return oxygen;
}

function inspect(atomNode: HTMLElement) {
  fireEvent.doubleClick(atomNode);
}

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
    expect(atoms.map((a) => a.style.top)).toEqual(['70px', '70px', '70px']);
    const xs = atoms.map((a) => parseInt(a.style.left, 10)).sort((a, b) => a - b);
    expect(xs).toEqual([60, 140, 220]);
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
      'Свободная валентность: 2 — сколько связей атом ещё может образовать',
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

describe('FR-4/FR-5: связи на столе', () => {
  it('US-1 через корзину: O + 2H → подпись «H₂O», вода распознана (масса — в меню свойств)', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await buildWater(container, user);

    const label = container.querySelector('[data-molecule-label]')!;
    expect(label.textContent).toContain('H2O');

    // FR-34 (v0.23): свойства — по клику на формулу.
    await user.click(
      within(label as HTMLElement).getByRole('button', { name: 'Свойства вещества' }),
    );
    const menu = screen.getByRole('menu', { name: 'Свойства вещества' });
    expect(menu.textContent).toContain('Вода');
    expect(menu.textContent).toContain('18,015');
    expect(menu.textContent).toContain('88,8'); // массовая доля O
  });

  it('FR-5: вторая связь к H отклоняется — «Водород одновалентен»', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await takeAtoms(user, ['H', 'H', 'O']);

    const [h1, h2] = atomsByElement(container, 'H');
    const oxygen = atomByElement(container, 'O');
    createBond(h1, h2);
    createBond(h1, oxygen);

    expect(screen.getByRole('alert').textContent).toContain('Водород одновалентен');
    expect(screen.getAllByLabelText('Связь (клик — меню)')).toHaveLength(1);
  });

  it('третий H к кислороду воды отклоняется с объяснением', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    const oxygen = await buildWater(container, user);
    await takeAtoms(user, ['H']);

    const hydrogen = atomsByElement(container, 'H')[2];
    createBond(oxygen, hydrogen);

    expect(screen.getByRole('alert').textContent).toContain(
      'У атома O уже заняты все валентности (2 из 2)',
    );
  });
});

describe('FR-7: контекстное меню связи (v0.11)', () => {
  it('клик по связи открывает меню; «Удалить связь» разрывает её, подписи пересчитываются', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await buildWater(container, user);

    await user.click(screen.getAllByLabelText('Связь (клик — меню)')[0]);
    expect(screen.getByRole('menu', { name: 'Связь' })).toBeInTheDocument();

    await user.click(screen.getByRole('menuitem', { name: 'Удалить связь' }));

    expect(screen.getAllByLabelText('Связь (клик — меню)')).toHaveLength(1);
    // Осталась молекула HO — одна подпись вместо H₂O.
    const labels = container.querySelectorAll('[data-molecule-label]');
    expect(labels).toHaveLength(1);
    expect(labels[0].textContent).toContain('HO');
  });

  it('смена кратности через меню: O–O → O=O распознаётся как кислород', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await takeAtoms(user, ['O', 'O']);
    const oxygens = atomsByElement(container, 'O');
    createBond(oxygens[0], oxygens[1]);

    // Свежая связь — одинарная: подпись «O2» есть, вещество ещё не распознано.
    await user.click(screen.getByLabelText('Связь (клик — меню)'));
    await user.click(screen.getByRole('menuitem', { name: 'Двойная' }));

    inspect(oxygens[0]);
    const modal = screen.getByRole('dialog', { name: 'Просмотр результата' });
    expect(modal.textContent).toContain('Кислород');
  });

  it('смена кратности валидируется: O–H в воде нельзя сделать двойной', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await buildWater(container, user);

    await user.click(screen.getAllByLabelText('Связь (клик — меню)')[0]);
    await user.click(screen.getByRole('menuitem', { name: 'Двойная' }));

    expect(screen.getByRole('alert').textContent).toContain(
      'У атома O уже заняты все валентности (2 из 2)',
    );
    // Связь осталась одинарной.
    expect(container.querySelector('[data-molecule-label]')!.textContent).toContain('H2O');
  });
});

describe('FR-33: карточка атома', () => {
  it('клик по O с одной связью → поповер с данными элемента и свободной валентностью 1', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await takeAtoms(user, ['O', 'H']);
    createBond(atomByElement(container, 'O'), atomByElement(container, 'H'));

    const oxygen = atomByElement(container, 'O');
    fireEvent.pointerDown(oxygen, { clientX: 0, clientY: 0 });
    fireEvent.pointerUp(window, { clientX: 0, clientY: 0 });

    const card = container.querySelector('[data-atom-card]')!;
    expect(card.textContent).toContain('Кислород');
    expect(card.textContent).toContain('8');
    expect(card.textContent).toContain('15,999');
    expect(card.textContent).toContain('неметалл');
    expect(card.textContent).toContain('VI A');
    expect(card.textContent).toContain('Свободных валентностей');
    expect(card.textContent).toContain('1');
  });

  it('клик выбирает и показывает карточку (v0.64), двойной клик — на поднос; область липкая (v0.63)', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openShop(user);

    const info = () => screen.getByRole('dialog').querySelector('[data-shop-info="element"]');
    expect(info()).toBeNull();

    // Одинарный клик — выбор и карточка, на подносе пусто.
    await user.click(cell('Na'));
    expect(info()!.textContent).toContain('Натрий');
    expect(info()!.textContent).toContain('металл');
    expect(cell('Na').className).toContain('ring-sky-600');
    expect(screen.queryByRole('button', { name: 'Na' })).not.toBeInTheDocument();

    // Клик по другой ячейке переключает карточку и подсветку.
    await user.click(cell('Cl'));
    expect(info()!.textContent).toContain('Хлор');
    expect(cell('Cl').className).toContain('ring-sky-600');
    expect(cell('Na').className).not.toContain('ring-sky-600');

    // Двойной клик — на поднос.
    await user.dblClick(cell('Cl'));
    expect(screen.getByRole('button', { name: 'Cl' })).toBeInTheDocument();
  });
});

describe('FR-34: модалка «Просмотр результата»', () => {
  it('двойной клик по воде → модалка с описанием, конвертером и 3D; стол не изменился', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    const oxygen = await buildWater(container, user);

    inspect(oxygen);

    const modal = screen.getByRole('dialog', { name: 'Просмотр результата' });
    expect(modal.textContent).toContain('Вода');
    expect(modal.textContent).toContain('H2O');
    expect(modal.textContent).toContain('18,015');
    expect(modal.textContent).toContain('11,2');
    expect(modal.textContent).toContain('88,8');
    // 3D-инспектор внутри модалки (в jsdom — fallback WebGL).
    expect(within(modal).getByLabelText('3D-инспектор')).toBeInTheDocument();
    // Стол под модалкой не изменился.
    expect(atomNodes(container)).toHaveLength(3);
  });

  it('«Разобрать на атомы» (приём FR-27): связи исчезают, модалка закрывается', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    const oxygen = await buildWater(container, user);
    inspect(oxygen);

    await user.click(screen.getByRole('button', { name: 'Разобрать на атомы' }));

    expect(screen.queryByRole('dialog', { name: 'Просмотр результата' })).not.toBeInTheDocument();
    expect(atomNodes(container)).toHaveLength(3);
    expect(screen.queryAllByLabelText('Связь (клик — меню)')).toHaveLength(0);
    expect(container.querySelectorAll('[data-molecule-label]')).toHaveLength(0);
  });
});

describe('DR-4: ионная связь (UI, v0.11 — через меню связи)', () => {
  it('Na–Cl, смена типа на «Ионная» в меню → «Хлорид натрия», соль, степени окисления', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await takeAtoms(user, ['Na', 'Cl']);
    createBond(atomByElement(container, 'Na'), atomByElement(container, 'Cl'));

    await user.click(screen.getByLabelText('Связь (клик — меню)'));
    await user.click(screen.getByRole('menuitem', { name: 'Ионная' }));

    inspect(atomByElement(container, 'Na'));

    const modal = screen.getByRole('dialog', { name: 'Просмотр результата' });
    expect(modal.textContent).toContain('Хлорид натрия');
    expect(modal.textContent).toContain('соль');
    expect(modal.textContent).toContain('Na: +1');
    expect(modal.textContent).toContain('Cl: −1');
  });
});

describe('v0.12: быстрое клонирование без магазина', () => {
  it('пустой стол подсказывает маршрут первого успеха (v0.84)', () => {
    render(<App />);
    expect(screen.getByText(/Откройте «Реактивы»/)).toBeInTheDocument();
  });

  it('FR-1: кнопка «+» на атоме добавляет его копию', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await takeAtoms(user, ['O']);

    await user.click(within(atomByElement(container, 'O')).getByLabelText('Добавить копию атома'));

    expect(atomsByElement(container, 'O')).toHaveLength(2);
  });

  it('FR-34: кнопка «+» в подписи молекулы клонирует молекулу целиком', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await buildWater(container, user);

    const label = container.querySelector('[data-molecule-label]')!;
    await user.click(within(label as HTMLElement).getByLabelText('Добавить копию молекулы'));

    expect(atomNodes(container)).toHaveLength(6);
    const labels = container.querySelectorAll('[data-molecule-label]');
    expect(labels).toHaveLength(2);
    for (const l of labels) expect(l.textContent).toContain('H2O');
  });
});

describe('FR-13…17 / US-3: зоны-явления (v0.22)', () => {
  function dragBy(node: HTMLElement, dx: number, dy: number) {
    fireEvent.pointerDown(node, { clientX: 0, clientY: 0 });
    fireEvent.pointerMove(window, { clientX: dx, clientY: dy });
    fireEvent.pointerUp(window, { clientX: dx, clientY: dy });
  }

  function dragToPoint(node: HTMLElement, x: number, y: number) {
    dragBy(node, x - parseFloat(node.style.left), y - parseFloat(node.style.top));
  }

  function zoneRect(index = 0) {
    const el = screen.getAllByTestId('reaction-zone')[index];
    return {
      x: parseFloat(el.style.left),
      y: parseFloat(el.style.top),
      width: parseFloat(el.style.width),
      height: parseFloat(el.style.height),
    };
  }

  function inputPoint(zone: ReturnType<typeof zoneRect>, shift = 0) {
    return { x: zone.x + zone.width / 4 + shift, y: zone.y + 32 + (zone.height - 32) / 2 };
  }

  async function placeSubstances(user: ReturnType<typeof userEvent.setup>, ids: string[]) {
    await openShop(user);
    await user.click(screen.getByRole('tab', { name: 'Вещества' }));
    for (const id of ids) {
      await user.dblClick(card(id));
    }
    await user.click(screen.getByRole('button', { name: 'Готово' }));
  }

  it('по умолчанию зоны нет; кнопка-иконка добавляет её', async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(screen.queryByTestId('reaction-zone')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Добавить зону реакции' }));
    expect(screen.getByTestId('reaction-zone')).toBeInTheDocument();
  });

  it('кнопка запуска неактивна, пока область входа пуста', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await user.click(screen.getByRole('button', { name: 'Добавить зону реакции' }));
    await placeSubstances(user, ['h2']);
    expect(screen.getByRole('button', { name: 'Запустить реакцию' })).toBeDisabled();

    // Затаскиваем H₂ в область входа — кнопка активируется.
    const point = inputPoint(zoneRect());
    dragToPoint(atomNodes(container)[0], point.x, point.y);
    expect(screen.getByRole('button', { name: 'Запустить реакцию' })).toBeEnabled();
  });

  it('US-3: 2 H₂ + 1 O₂ во входе зоны → 2 H₂O в области результата, отчёт-заметка с массами и избытком (v0.70)', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await user.click(screen.getByRole('button', { name: 'Добавить зону реакции' }));
    await placeSubstances(user, ['h2', 'h2', 'o2']);

    // Порядок атомов = порядок добавления: [h2, h2, o2] по 2 атома.
    const zone = zoneRect();
    for (const [i, atomIndex] of [0, 2, 4].entries()) {
      const point = inputPoint(zone, i * 30);
      dragToPoint(atomNodes(container)[atomIndex], point.x, point.y);
    }

    await user.click(screen.getByRole('button', { name: 'Запустить реакцию' }));

    // FR-15 (v0.70): отчёт — текстовая карточка на столе, диалог упразднён.
    expect(screen.queryByRole('dialog', { name: 'Отчёт о реакции' })).toBeNull();
    const note = container.querySelector('[data-note-id] textarea') as HTMLTextAreaElement;
    expect(note).not.toBeNull();
    expect(note.value).toContain('2H2 + O2 → 2H2O');
    expect(note.value).toContain('Получено:');
    expect(note.value).toContain('2 моль');
    expect(note.value).toContain('36,0');
    expect(note.value).toContain('Источник: БЗ · реакция h2-o2');

    const labels = container.querySelectorAll('[data-molecule-label]');
    expect(labels).toHaveLength(2);
    for (const label of labels) expect(label.textContent).toContain('H2O');

    // Продукты размещены в области результата (правая половина зоны).
    const midline = zone.x + zone.width / 2;
    for (const node of atomNodes(container)) {
      expect(parseFloat(node.style.left)).toBeGreaterThan(midline - 80);
    }
  });

  it('FR-45 (v0.70): N₂ + 3H₂ → заметка-отчёт со справочной карточкой (ΔH, обратимость, условия, катализатор) и строкой источника', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await user.click(screen.getByRole('button', { name: 'Добавить зону реакции' }));
    await placeSubstances(user, ['n2', 'h2', 'h2', 'h2']);

    // Порядок атомов = порядок добавления: n2 [0,1], затем h2-пары [2,3], [4,5], [6,7].
    const zone = zoneRect();
    for (const [i, atomIndex] of [0, 2, 4, 6].entries()) {
      const point = inputPoint(zone, i * 30);
      dragToPoint(atomNodes(container)[atomIndex], point.x, point.y);
    }

    await user.click(screen.getByRole('button', { name: 'Запустить реакцию' }));

    const note = container.querySelector('[data-note-id] textarea') as HTMLTextAreaElement;
    expect(note.value).toContain('N2 + 3H2 ⇌ 2NH3');
    expect(note.value).toContain('Экзотермическая, ΔH = −92 кДж/моль');
    expect(note.value).toContain('обратимая ⇌');
    expect(note.value).toContain('Условия: 400–500 °C, 200–300 бар');
    expect(note.value).toContain('Катализатор: Fe с промоторами (K₂O, Al₂O₃)');
    expect(note.value).toContain('Источник: БЗ · реакция n2-h2');
  });

  it('FR-45: реакция без блока info → заметка без справочного блока, но со строкой источника (P1)', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await user.click(screen.getByRole('button', { name: 'Добавить зону реакции' }));
    await placeSubstances(user, ['h2', 'h2', 'o2']);

    const zone = zoneRect();
    for (const [i, atomIndex] of [0, 2, 4].entries()) {
      const point = inputPoint(zone, i * 30);
      dragToPoint(atomNodes(container)[atomIndex], point.x, point.y);
    }

    await user.click(screen.getByRole('button', { name: 'Запустить реакцию' }));

    const note = container.querySelector('[data-note-id] textarea') as HTMLTextAreaElement;
    expect(note.value).toContain('2H2 + O2 → 2H2O');
    expect(note.value).not.toContain('кДж/моль');
    expect(note.value).not.toContain('Катализатор');
    expect(note.value).toContain('Источник: БЗ · реакция h2-o2');
  });

  it('FR-16: только H₂ во входе → подсказка «не хватает: Кислород»', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await user.click(screen.getByRole('button', { name: 'Добавить зону реакции' }));
    await placeSubstances(user, ['h2']);
    const point = inputPoint(zoneRect());
    dragToPoint(atomNodes(container)[0], point.x, point.y);

    await user.click(screen.getByRole('button', { name: 'Запустить реакцию' }));

    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain('Реакция не найдена');
    expect(alert.textContent).toContain('не хватает: Кислород');
    // Ничего не изъято.
    expect(atomNodes(container)).toHaveLength(2);
  });
});

describe('FR-13 (v0.22): название, перенос с содержимым, удаление, свобода молекул', () => {
  function dragBy(node: HTMLElement, dx: number, dy: number) {
    fireEvent.pointerDown(node, { clientX: 0, clientY: 0 });
    fireEvent.pointerMove(window, { clientX: dx, clientY: dy });
    fireEvent.pointerUp(window, { clientX: dx, clientY: dy });
  }

  function dragToPoint(node: HTMLElement, x: number, y: number) {
    dragBy(node, x - parseFloat(node.style.left), y - parseFloat(node.style.top));
  }

  function zoneRect(index = 0) {
    const el = screen.getAllByTestId('reaction-zone')[index];
    return {
      x: parseFloat(el.style.left),
      y: parseFloat(el.style.top),
      width: parseFloat(el.style.width),
      height: parseFloat(el.style.height),
    };
  }

  async function placeSubstances(user: ReturnType<typeof userEvent.setup>, ids: string[]) {
    await openShop(user);
    await user.click(screen.getByRole('tab', { name: 'Вещества' }));
    for (const id of ids) {
      await user.dblClick(card(id));
    }
    await user.click(screen.getByRole('button', { name: 'Готово' }));
  }

  async function addZone(user: ReturnType<typeof userEvent.setup>) {
    await user.click(screen.getByRole('button', { name: 'Добавить зону реакции' }));
  }

  it('название зоны редактируется в заголовке', async () => {
    const user = userEvent.setup();
    render(<App />);
    await addZone(user);
    const title = screen.getByRole('textbox', { name: 'Название зоны' });
    await user.type(title, 'Получение воды');
    expect(title).toHaveValue('Получение воды');
  });

  it('перенос зоны переносит всё содержимое', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await addZone(user);
    await placeSubstances(user, ['h2o']);

    // Вода — внутри зоны.
    const zone = zoneRect();
    dragToPoint(atomNodes(container)[0], zone.x + 60, zone.y + 80);
    const beforeLeft = parseFloat(atomNodes(container)[0].style.left);
    const beforeTop = parseFloat(atomNodes(container)[0].style.top);

    dragBy(screen.getByTestId('reaction-zone-header'), 50, 30);

    expect(zoneRect().x).toBe(zone.x + 50);
    expect(zoneRect().y).toBe(zone.y + 30);
    const after = atomNodes(container)[0].style;
    expect(parseFloat(after.left)).toBeCloseTo(beforeLeft + 50, 0);
    expect(parseFloat(after.top)).toBeCloseTo(beforeTop + 30, 0);
  });

  it('угол растягивает зону; размер не меньше минимального 320×200', async () => {
    const user = userEvent.setup();
    render(<App />);
    await addZone(user);
    const handle = screen.getByTestId('reaction-zone-resize');
    dragBy(handle, 60, 40);
    expect(zoneRect().width).toBe(540);
    expect(zoneRect().height).toBe(300);

    dragBy(handle, -500, -500);
    expect(zoneRect().width).toBe(320);
    expect(zoneRect().height).toBe(200);
  });

  it('удаление зоны оставляет молекулы на столе', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await addZone(user);
    await placeSubstances(user, ['h2o']);

    await user.click(screen.getByRole('button', { name: 'Удалить зону' }));
    expect(screen.queryByTestId('reaction-zone')).toBeNull();
    expect(atomNodes(container)).toHaveLength(3);
  });

  it('зон несколько: кнопки запуска независимы по содержимому входа', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await addZone(user);
    await addZone(user);
    await placeSubstances(user, ['h2']);

    // H₂ — во вход второй зоны; целимся так, чтобы центроид молекулы
    // (атомы разнесены на 75 px) попал во вход зоны 2, но не зоны 1.
    const zone2 = zoneRect(1);
    dragToPoint(atomNodes(container)[0], zone2.x + zone2.width * 0.55, zone2.y + 80);

    const buttons = screen.getAllByRole('button', { name: 'Запустить реакцию' });
    expect(buttons[0]).toBeDisabled();
    expect(buttons[1]).toBeEnabled();
  });

  it('молекулу можно вытащить из зоны — тогда она не участвует в реакции', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await addZone(user);
    await placeSubstances(user, ['h2o', 'h2']);

    const zone = zoneRect();
    const input = { x: zone.x + zone.width / 4, y: zone.y + 80 };
    dragToPoint(atomNodes(container)[0], input.x, input.y); // вода
    dragToPoint(atomNodes(container)[3], input.x + 40, input.y); // водород

    // Вытаскиваем воду обратно (v0.16: без заморозки).
    const beforeTop = atomNodes(container)[0].style.top;
    dragBy(atomNodes(container)[0], 0, -400);
    expect(atomNodes(container)[0].style.top).not.toBe(beforeTop);

    // Запуск: во входе только H₂ — реакция не найдена, вода осталась на столе.
    await user.click(screen.getByRole('button', { name: 'Запустить реакцию' }));
    expect(screen.getByRole('alert').textContent).toContain('Реакция не найдена');
    expect(atomNodes(container)).toHaveLength(5);
  });

  it('связь молекулы внутри зоны удаляется через меню как обычно', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await addZone(user);
    await placeSubstances(user, ['h2o']);
    const zone = zoneRect();
    dragToPoint(atomNodes(container)[0], zone.x + zone.width / 4, zone.y + 80);

    await user.click(screen.getAllByLabelText('Связь (клик — меню)')[0]);
    await user.click(screen.getByRole('menuitem', { name: 'Удалить связь' }));

    expect(screen.getAllByLabelText('Связь (клик — меню)')).toHaveLength(1);
    const labels = container.querySelectorAll('[data-molecule-label]');
    expect(labels[0].textContent).toContain('HO');
  });
});

describe('FR-38: тема оформления', () => {
  function stubMatchMedia(matches: boolean) {
    window.matchMedia = ((query: string) => ({
      matches,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    })) as typeof window.matchMedia;
  }

  afterEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark');
    stubMatchMedia(false);
  });

  it('тумблер в шапке: стартовая тема — по prefers-color-scheme (v0.45)', () => {
    stubMatchMedia(false);
    render(<App />);
    // Светлая системная → тумблер предлагает перейти на тёмную.
    expect(screen.getByRole('button', { name: 'Тёмная' })).toBeInTheDocument();
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  it('выбор «Тёмная»/«Светлая» переключает класс dark и сохраняется', async () => {
    stubMatchMedia(false);
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Тёмная' }));
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem('chemlab.theme')).toBe('dark');

    await user.click(screen.getByRole('button', { name: 'Светлая' }));
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(localStorage.getItem('chemlab.theme')).toBe('light');
  });

  it('выбор применяется при загрузке (перезагрузка сохраняет светлую/тёмную)', () => {
    stubMatchMedia(false);
    localStorage.setItem('chemlab.theme', 'dark');
    render(<App />);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });

  it('системная тема следует prefers-color-scheme ОС', () => {
    stubMatchMedia(true);
    localStorage.setItem('chemlab.theme', 'system');
    render(<App />);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });
});

describe('FR-25/FR-27 / US-7: конструктор по формуле', () => {
  async function buildByFormula(user: ReturnType<typeof userEvent.setup>, query: string) {
    const input = screen.getByRole('textbox', { name: 'Собрать' });
    await user.clear(input);
    await user.type(input, query);
    await user.click(screen.getByRole('button', { name: 'Собрать' }));
  }

  it('US-7: ввод H₂SO₄ → молекула серной кислоты на столе; её можно разобрать (FR-27)', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await buildByFormula(user, 'H2SO4');

    // 7 атомов, подпись молекулы с формулой.
    expect(atomNodes(container)).toHaveLength(7);
    expect(container.querySelector('[data-molecule-label]')!.textContent).toContain('H2SO4');

    // Модалка результата: распознано как серная кислота.
    inspect(atomNodes(container)[0]);
    const modal = screen.getByRole('dialog', { name: 'Просмотр результата' });
    expect(modal.textContent).toContain('Серная кислота');

    // FR-27: построенная молекула равноправна — разбираем на атомы.
    await user.click(screen.getByRole('button', { name: 'Разобрать на атомы' }));
    expect(atomNodes(container)).toHaveLength(7);
    expect(container.querySelectorAll('[data-molecule-label]')).toHaveLength(0);
  });

  it('толерантный ввод: OH2 → вода', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await buildByFormula(user, 'OH2');
    expect(atomNodes(container)).toHaveLength(3);
    expect(container.querySelector('[data-molecule-label]')!.textContent).toContain('H2O');
  });

  it('ввод по названию: «Серная кислота» → H₂SO₄', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await buildByFormula(user, 'Серная кислота');
    expect(container.querySelector('[data-molecule-label]')!.textContent).toContain('H2SO4');
  });

  it('нет в каталоге → честный отказ (P1), стол не меняется', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await buildByFormula(user, 'NeF2');
    expect(screen.getByRole('alert').textContent).toContain('не выдумываем');
    expect(atomNodes(container)).toHaveLength(0);
  });
});

describe('FR-13/FR-39 (v0.23): призраки, возврат, копия зоны, разложение', () => {
  function dragBy(node: HTMLElement, dx: number, dy: number) {
    fireEvent.pointerDown(node, { clientX: 0, clientY: 0 });
    fireEvent.pointerMove(window, { clientX: dx, clientY: dy });
    fireEvent.pointerUp(window, { clientX: dx, clientY: dy });
  }

  function dragToPoint(node: HTMLElement, x: number, y: number) {
    dragBy(node, x - parseFloat(node.style.left), y - parseFloat(node.style.top));
  }

  function zoneRect(index = 0) {
    const el = screen.getAllByTestId('reaction-zone')[index];
    return {
      x: parseFloat(el.style.left),
      y: parseFloat(el.style.top),
      width: parseFloat(el.style.width),
      height: parseFloat(el.style.height),
    };
  }

  async function placeSubstances(user: ReturnType<typeof userEvent.setup>, ids: string[]) {
    await openShop(user);
    await user.click(screen.getByRole('tab', { name: 'Вещества' }));
    for (const id of ids) {
      await user.dblClick(card(id));
    }
    await user.click(screen.getByRole('button', { name: 'Готово' }));
  }

  it('после запуска реагенты — затенённые призраки; «Вернуть реагенты» откатывает реакцию', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await user.click(screen.getByRole('button', { name: 'Добавить зону реакции' }));
    await placeSubstances(user, ['h2', 'h2', 'o2']);

    const zone = zoneRect();
    const input = { x: zone.x + zone.width / 4, y: zone.y + 80 };
    dragToPoint(atomNodes(container)[0], input.x, input.y);
    dragToPoint(atomNodes(container)[2], input.x + 40, input.y);
    dragToPoint(atomNodes(container)[4], input.x + 80, input.y);

    await user.click(screen.getByRole('button', { name: 'Запустить реакцию' }));

    // Продукты — 6 активных атомов; реагенты — 6 призраков.
    expect(atomNodes(container)).toHaveLength(6);
    expect(container.querySelectorAll('[data-ghost-atom]')).toHaveLength(6);

    // Возврат: продукты исчезают, реагенты активны.
    await user.click(screen.getByRole('button', { name: 'Вернуть реагенты' }));
    expect(container.querySelectorAll('[data-ghost-atom]')).toHaveLength(0);
    expect(atomNodes(container)).toHaveLength(6);
    const labels = container.querySelectorAll('[data-molecule-label]');
    const texts = [...labels].map((l) => l.textContent).sort();
    expect(texts.filter((t) => t?.includes('H2'))).toHaveLength(2);
    expect(texts.filter((t) => t?.includes('O2'))).toHaveLength(1);
  });

  it('копия зоны дублирует её с названием и содержимым', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await user.click(screen.getByRole('button', { name: 'Добавить зону реакции' }));
    await placeSubstances(user, ['h2o']);

    const zone = zoneRect();
    dragToPoint(atomNodes(container)[0], zone.x + 60, zone.y + 80);
    await user.type(screen.getByRole('textbox', { name: 'Название зоны' }), 'Опыт 1');

    await user.click(screen.getByRole('button', { name: 'Копировать зону' }));

    const zones = screen.getAllByTestId('reaction-zone');
    expect(zones).toHaveLength(2);
    expect(within(zones[1]).getByRole('textbox', { name: 'Название зоны' })).toHaveValue('Опыт 1');
    // Молекула воды продублирована (6 атомов, 2 подписи).
    expect(atomNodes(container)).toHaveLength(6);
    expect(container.querySelectorAll('[data-molecule-label]')).toHaveLength(2);
  });

  it('FR-39: «Разложить на реагенты» из меню свойств — 2 H₂O → 2 H₂ + O₂', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await placeSubstances(user, ['h2o', 'h2o']);

    const label = container.querySelector('[data-molecule-label]') as HTMLElement;
    await user.click(within(label).getByRole('button', { name: 'Свойства вещества' }));
    await user.click(screen.getByRole('menuitem', { name: 'Разложить на реагенты' }));

    const labels = [...container.querySelectorAll('[data-molecule-label]')].map(
      (l) => l.textContent,
    );
    expect(labels.filter((t) => t?.includes('H2'))).toHaveLength(2);
    expect(labels.filter((t) => t?.includes('O2'))).toHaveLength(1);
    expect(atomNodes(container)).toHaveLength(6);
  });

  it('FR-39: одна молекула воды — честная подсказка «нужно 2, есть 1»', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await placeSubstances(user, ['h2o']);

    const label = container.querySelector('[data-molecule-label]') as HTMLElement;
    await user.click(within(label).getByRole('button', { name: 'Свойства вещества' }));
    await user.click(screen.getByRole('menuitem', { name: 'Разложить на реагенты' }));

    expect(screen.getByRole('alert').textContent).toContain('нужно 2, есть 1');
    // Стол не изменился.
    expect(atomNodes(container)).toHaveLength(3);
  });
});

describe('FR-13 (v0.24): универсальная кнопка возврата зоны', () => {
  function dragBy(node: HTMLElement, dx: number, dy: number) {
    fireEvent.pointerDown(node, { clientX: 0, clientY: 0 });
    fireEvent.pointerMove(window, { clientX: dx, clientY: dy });
    fireEvent.pointerUp(window, { clientX: dx, clientY: dy });
  }

  function dragToPoint(node: HTMLElement, x: number, y: number) {
    dragBy(node, x - parseFloat(node.style.left), y - parseFloat(node.style.top));
  }

  function zoneRect(index = 0) {
    const el = screen.getAllByTestId('reaction-zone')[index];
    return {
      x: parseFloat(el.style.left),
      y: parseFloat(el.style.top),
      width: parseFloat(el.style.width),
      height: parseFloat(el.style.height),
    };
  }

  async function placeSubstances(user: ReturnType<typeof userEvent.setup>, ids: string[]) {
    await openShop(user);
    await user.click(screen.getByRole('tab', { name: 'Вещества' }));
    for (const id of ids) {
      await user.dblClick(card(id));
    }
    await user.click(screen.getByRole('button', { name: 'Готово' }));
  }

  it('↩ неактивна в пустой зоне', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Добавить зону реакции' }));
    expect(screen.getByRole('button', { name: 'Вернуть реагенты' })).toBeDisabled();
  });

  it('↩ раскладывает продукты области результата в реагенты области входа', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await user.click(screen.getByRole('button', { name: 'Добавить зону реакции' }));
    await placeSubstances(user, ['h2o', 'h2o']);

    // Обе молекулы воды переносим в область результата (правая половина зоны).
    const zone = zoneRect();
    const result = { x: zone.x + zone.width * 0.75, y: zone.y + 80 };
    dragToPoint(atomNodes(container)[0], result.x, result.y);
    dragToPoint(atomNodes(container)[3], result.x, result.y + 30);

    const revert = screen.getByRole('button', { name: 'Вернуть реагенты' });
    expect(revert).toBeEnabled();
    await user.click(revert);

    // Продукты разложены: 2 H₂ + O₂.
    const labels = [...container.querySelectorAll('[data-molecule-label]')].map(
      (l) => l.textContent,
    );
    expect(labels.filter((t) => t?.includes('H2'))).toHaveLength(2);
    expect(labels.filter((t) => t?.includes('O2'))).toHaveLength(1);

    // Реагенты размещены в области входа (левая половина зоны).
    const grown = zoneRect();
    const xs = atomNodes(container).map((n) => parseFloat(n.style.left));
    const avg = xs.reduce((a, b) => a + b, 0) / xs.length;
    expect(avg).toBeLessThan(grown.x + grown.width / 2);

    // После разложения ↩ снова неактивна.
    expect(screen.getByRole('button', { name: 'Вернуть реагенты' })).toBeDisabled();
  });
});

describe('FR-6 (v0.26): запись формулы в UI', () => {
  it('некаталожное соединение — пометка «запись по Хиллу» в меню свойств', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await takeAtoms(user, ['O', 'H']);
    createBond(atomByElement(container, 'O'), atomByElement(container, 'H'));

    const label = container.querySelector('[data-molecule-label]') as HTMLElement;
    expect(label.textContent).toContain('HO');
    await user.click(within(label).getByRole('button', { name: 'Свойства вещества' }));
    expect(screen.getByRole('menu', { name: 'Свойства вещества' }).textContent).toContain(
      'запись по Хиллу',
    );
  });

  it('каталожное вещество — каноническая запись в подписи, без хилловской пометки', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await openShop(user);
    await user.click(screen.getByRole('tab', { name: 'Вещества' }));
    await user.dblClick(card('h2so4'));
    await user.click(screen.getByRole('button', { name: 'Готово' }));

    const label = container.querySelector('[data-molecule-label]') as HTMLElement;
    expect(label.textContent).toContain('H2SO4');
    await user.click(within(label).getByRole('button', { name: 'Свойства вещества' }));
    expect(screen.getByRole('menu', { name: 'Свойства вещества' }).textContent).not.toContain(
      'запись по Хиллу',
    );
  });
});

describe('FR-23: сохранение и загрузка файла рабочего пространства', () => {
  it('круговой путь: стол сохраняется в файл и восстанавливается при загрузке', async () => {
    const user = userEvent.setup();
    const { container, unmount } = render(<App />);
    await buildWater(container, user);

    let savedBlob: Blob | null = null;
    const originalCreate = URL.createObjectURL;
    URL.createObjectURL = ((blob: Blob) => {
      savedBlob = blob;
      return 'blob:mock';
    }) as typeof URL.createObjectURL;
    URL.revokeObjectURL = () => {};
    await user.click(screen.getByRole('button', { name: 'Сохранить стол' }));
    URL.createObjectURL = originalCreate;
    const text = await savedBlob!.text();
    unmount();

    const { container: container2 } = render(<App />);
    const input = screen.getByTestId('workspace-file-input');
    fireEvent.change(input, {
      target: { files: [new File([text], 'workspace.json', { type: 'application/json' })] },
    });
    await waitFor(() => {
      expect(atomNodes(container2)).toHaveLength(3);
    });
    expect(container2.querySelector('[data-molecule-label]')!.textContent).toContain('H2O');
  });

  it('повреждённый файл — сообщение об ошибке, стол не меняется', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await buildWater(container, user);

    const input = screen.getByTestId('workspace-file-input');
    fireEvent.change(input, { target: { files: [new File(['{broken'], 'broken.json')] } });
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Файл не похож на рабочее пространство ChemLab');
    expect(atomNodes(container)).toHaveLength(3);
  });
});

describe('FR-35: текстовые карточки на столе', () => {
  it('добавление, редактирование, перенос за заголовок и удаление', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await user.click(screen.getByRole('button', { name: 'Заметка' }));

    const note = container.querySelector('[data-note-id]') as HTMLElement;
    expect(note).not.toBeNull();

    const textarea = within(note).getByRole('textbox');
    await user.type(textarea, 'Получите воду');
    expect(textarea).toHaveValue('Получите воду');

    const header = note.querySelector('[data-note-header]') as HTMLElement;
    const before = parseFloat(note.style.left);
    fireEvent.pointerDown(header, { clientX: 0, clientY: 0 });
    fireEvent.pointerMove(window, { clientX: 120, clientY: 60 });
    fireEvent.pointerUp(window, { clientX: 120, clientY: 60 });
    expect(parseFloat(note.style.left)).toBe(before + 120);

    await user.click(within(note).getByRole('button', { name: 'Удалить заметку' }));
    expect(container.querySelector('[data-note-id]')).toBeNull();
  });

  it('карточка с текстом сохраняется в файл и восстанавливается при загрузке', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);
    await user.click(screen.getByRole('button', { name: 'Заметка' }));
    await user.type(screen.getByRole('textbox', { name: 'Текст заметки…' }), 'Условие задачи');

    let savedBlob: Blob | null = null;
    const originalCreate = URL.createObjectURL;
    URL.createObjectURL = ((blob: Blob) => {
      savedBlob = blob;
      return 'blob:mock';
    }) as typeof URL.createObjectURL;
    URL.revokeObjectURL = () => {};
    await user.click(screen.getByRole('button', { name: 'Сохранить стол' }));
    URL.createObjectURL = originalCreate;
    const text = await savedBlob!.text();
    unmount();

    const { container: container2 } = render(<App />);
    fireEvent.change(screen.getByTestId('workspace-file-input'), {
      target: { files: [new File([text], 'workspace.json', { type: 'application/json' })] },
    });
    await waitFor(() => expect(container2.querySelector('[data-note-id]')).not.toBeNull());
    expect(screen.getByRole('textbox', { name: 'Текст заметки…' })).toHaveValue('Условие задачи');
  });
});

describe('v0.27: удаление объектов стола красной ✕', () => {
  it('✕ на атоме удаляет его вместе со связями', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await buildWater(container, user);
    expect(atomNodes(container)).toHaveLength(3);

    const oxygen = atomByElement(container, 'O');
    await user.click(within(oxygen).getByRole('button', { name: 'Удалить атом' }));

    // Остались два атома H без связей — молекула распалась, подписи нет.
    expect(atomNodes(container)).toHaveLength(2);
    expect(container.querySelector('[data-molecule-label]')).toBeNull();
  });

  it('✕ в подписи удаляет молекулу целиком', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await buildWater(container, user);

    const label = container.querySelector('[data-molecule-label]') as HTMLElement;
    await user.click(within(label).getByRole('button', { name: 'Удалить молекулу' }));

    expect(atomNodes(container)).toHaveLength(0);
    expect(container.querySelector('[data-molecule-label]')).toBeNull();
  });
});

describe('FR-47 (v0.85): отмена последнего деструктивного действия — UI', () => {
  it('кнопка «Отменить» неактивна без истории; удаление молекулы отменяется кнопкой и Ctrl+Z', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);

    const undoButton = screen.getByRole('button', { name: 'Отменить' });
    expect(undoButton).toBeDisabled();

    await buildWater(container, user);
    const label = container.querySelector('[data-molecule-label]') as HTMLElement;
    await user.click(within(label).getByRole('button', { name: 'Удалить молекулу' }));
    expect(atomNodes(container)).toHaveLength(0);
    expect(undoButton).toBeEnabled();

    // Кнопка в тулбаре.
    await user.click(undoButton);
    expect(atomNodes(container)).toHaveLength(3);
    expect(container.querySelector('[data-molecule-label]')).not.toBeNull();
    expect(undoButton).toBeDisabled();

    // Ctrl+Z — то же действие клавиатурой.
    const label2 = container.querySelector('[data-molecule-label]') as HTMLElement;
    await user.click(within(label2).getByRole('button', { name: 'Удалить молекулу' }));
    expect(atomNodes(container)).toHaveLength(0);
    fireEvent.keyDown(window, { key: 'z', ctrlKey: true });
    expect(atomNodes(container)).toHaveLength(3);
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

describe('FR-25 (v0.30): живой шаблон ввода формулы в UI', () => {
  it('поле приводит ввод к химической записи по мере набора', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    const input = screen.getByRole('textbox', { name: 'Собрать' });

    await user.type(input, 'h2so4');
    expect(input).toHaveValue('H₂SO₄');

    await user.clear(input);
    await user.type(input, 'вода');
    expect(input).toHaveValue('вода');

    // Собранная из строчного ввода формула работает как раньше.
    await user.clear(input);
    await user.type(input, 'h2so4');
    await user.click(screen.getByRole('button', { name: 'Собрать' }));
    expect(atomNodes(container)).toHaveLength(7);
  });
});

describe('FR-37 (v0.38): экран «О проекте» — лицензии и атрибуции', () => {
  it('кнопка в шапке открывает модалку с лицензиями кода, контента и источников', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'О проекте' }));

    const dialog = screen.getByRole('dialog', { name: 'О проекте' });
    expect(dialog.textContent).toContain('AGPL-3.0');
    expect(dialog.textContent).toContain('CC BY 4.0');
    expect(dialog.textContent).toContain('OpenStax');
    expect(dialog.textContent).toContain('PubChem');
    expect(dialog.textContent).toContain('komed3');

    // v0.79: QR + кнопка-ссылка под ним (без iframe-виджета).
    expect(dialog.textContent).toContain('Поддержать проект');
    expect(within(dialog).getByAltText('QR-код для пожертвования')).toBeInTheDocument();
    const link = within(dialog).getByRole('link', { name: 'Пожертвовать (ЮMoney)' });
    expect(link).toHaveAttribute('href', 'https://yoomoney.ru/to/4100119700860418');
    expect(within(dialog).queryByTitle('Виджет пожертвований ЮMoney')).toBeNull();

    await user.click(within(dialog).getByRole('button', { name: 'Закрыть' }));
    expect(screen.queryByRole('dialog', { name: 'О проекте' })).toBeNull();
  });
});

describe('FR-36 (v0.38): задания — ссылки справа, карточка условия на пустом столе', () => {
  it('Задания → ссылка в дереве → стол загружен из файла: пустой стол + карточка условия', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);

    // Панель справа: дерево тем со ссылками на задания (массовый занос OpenStax).
    await user.click(screen.getByRole('button', { name: 'Задания' }));
    const panel = screen.getByRole('complementary', { name: 'Задания' });
    expect(within(panel).getByText('Органическая химия')).toBeInTheDocument();

    // Группы свёрнуты по умолчанию: раскрываем первую тему.
    const summary = within(panel).getByText('Основные идеи химии');
    await user.click(summary);

    // Клик по первой ссылке задания внутри раскрытой группы.
    const group = summary.closest('details')!;
    const taskButton = within(group as HTMLElement).getAllByRole('button')[0];
    await user.click(taskButton);

    // Стол пуст (вещества ученик собирает сам), условие — карточка на столе.
    // Файл задания подгружается лениво — ждём появления карточки.
    await waitFor(() => expect(container.querySelector('[data-note-id] textarea')).not.toBeNull());
    expect(atomNodes(container)).toHaveLength(0);
    const note = container.querySelector('[data-note-id] textarea') as HTMLTextAreaElement;
    expect(note.value).toContain('ЗАДАНИЕ');
    expect(note.value).toContain('OpenStax');
    expect(note.value).toContain('CC BY 4.0');
  });

  it('v0.56: иллюстрация задания встраивается data-URI — сохранённый стол самодостаточен (FR-35)', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);

    await user.click(screen.getByRole('button', { name: 'Задания' }));
    const panel = screen.getByRole('complementary', { name: 'Задания' });
    const summary = within(panel).getByText('Основные идеи химии');
    await user.click(summary);
    const group = summary.closest('details')!;
    await user.click(within(group as HTMLElement).getAllByRole('button')[0]);

    await waitFor(() => expect(container.querySelector('[data-note-id] img')).not.toBeNull());
    const img = container.querySelector('[data-note-id] img') as HTMLImageElement;
    // Картинка — data-URI: сохранённый файл стола несёт её в себе (офлайн).
    expect(img.getAttribute('src')).toMatch(/^data:image\/(jpeg|png);base64,/);
  });

  it('v0.53: старт задания добавляет содержимое в видимую область, не двигая стол', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);

    await user.click(screen.getByRole('button', { name: 'Задания' }));
    const panel = screen.getByRole('complementary', { name: 'Задания' });
    const summary = within(panel).getByText('Основные идеи химии');
    await user.click(summary);
    const group = summary.closest('details')!;
    await user.click(within(group as HTMLElement).getAllByRole('button')[0]);

    await waitFor(() => expect(container.querySelector('[data-note-id]')).not.toBeNull());
    // Стол не прокручивается…
    const ws = screen.getByTestId('workspace');
    expect(ws.scrollLeft).toBe(0);
    expect(ws.scrollTop).toBe(0);
    // …а карточка задания переносится в видимую область (левый верх + отступ).
    const note = container.querySelector('[data-note-id]') as HTMLElement;
    expect(note.style.left).toBe('60px');
    expect(note.style.top).toBe('60px');

    // Повторный старт того же задания: карточка добавляется, а не заменяет.
    await user.click(within(group as HTMLElement).getAllByRole('button')[0]);
    await waitFor(() => expect(container.querySelectorAll('[data-note-id]')).toHaveLength(2));
  });

  it('v0.57: номер упражнения источника перед названием задания', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Задания' }));
    const panel = screen.getByRole('complementary', { name: 'Задания' });
    await user.click(within(panel).getByText('Основные идеи химии'));
    const group = within(panel).getByText('Основные идеи химии').closest('details')!;
    const first = within(group as HTMLElement).getAllByRole('button')[0];
    // «1.1. Опишите, как можно…» — номер упражнения OpenStax.
    expect(first.textContent).toMatch(/^1\.1\./);
  });

  it('v0.39: переключатель «По классам» пересобирает дерево в разрезе классов', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Задания' }));
    const panel = screen.getByRole('complementary', { name: 'Задания' });

    // По умолчанию — «по темам» (как в источнике), классовых групп нет.
    expect(within(panel).queryByText('10 класс')).toBeNull();

    await user.click(within(panel).getByRole('button', { name: 'По классам' }));

    // Классы стали группами верхнего уровня; темы — внутри класса.
    expect(within(panel).getByText('8 класс')).toBeInTheDocument();
    expect(within(panel).getByText('10 класс')).toBeInTheDocument();
    await user.click(within(panel).getByText('10 класс'));
    expect(within(panel).getByText('Органическая химия')).toBeInTheDocument();

    // Обратно к темам источника.
    await user.click(within(panel).getByRole('button', { name: 'По темам' }));
    expect(within(panel).queryByText('10 класс')).toBeNull();
    expect(within(panel).getByText('Органическая химия')).toBeInTheDocument();
  });
});

describe('FR-40 (v0.47): панорамирование стола жестом', () => {
  it('зажатая мышь на пустом месте + перемещение сдвигает видимую область', () => {
    render(<App />);
    const ws = screen.getByTestId('workspace');
    fireEvent.pointerDown(ws, { button: 0, pointerId: 1, clientX: 300, clientY: 300 });
    fireEvent.pointerMove(ws, { pointerId: 1, clientX: 250, clientY: 260 });
    fireEvent.pointerUp(ws, { pointerId: 1, clientX: 250, clientY: 260 });
    expect(ws.scrollLeft).toBe(50);
    expect(ws.scrollTop).toBe(40);
  });

  it('фон холста — точечная сетка, движется вместе с содержимым (v0.48)', () => {
    render(<App />);
    const ws = screen.getByTestId('workspace');
    const canvas = ws.querySelector('.canvas-dots');
    expect(canvas).not.toBeNull();
  });

  it('жест на атоме — перетаскивание атома, пан не запускается', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await takeAtoms(user, ['O']);
    const atom = atomNodes(container)[0];
    const ws = screen.getByTestId('workspace');
    fireEvent.pointerDown(atom, { button: 0, pointerId: 2, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(atom, { pointerId: 2, clientX: 60, clientY: 60 });
    fireEvent.pointerUp(atom, { pointerId: 2, clientX: 60, clientY: 60 });
    expect(ws.scrollLeft).toBe(0);
    expect(ws.scrollTop).toBe(0);
  });
});

describe('FR-41 (v0.54): миникарта стола', () => {
  it('показывает атомы и зоны в правильных относительных позициях + рамку видимой области', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await takeAtoms(user, ['O']);
    await user.click(screen.getByRole('button', { name: 'Добавить зону реакции' }));

    const map = container.querySelector('[data-minimap]') as HTMLElement;
    expect(map).not.toBeNull();

    // Атом — точка на карте; масштаб линейный (180 / 4000).
    const circle = map.querySelector('circle')!;
    const atom = atomNodes(container)[0] as HTMLElement;
    const ax = parseFloat(atom.style.left);
    expect(parseFloat(circle.getAttribute('cx')!)).toBeCloseTo((ax * 180) / 4000, 1);

    // Один контурный прямоугольник зоны + рамка видимой области.
    expect(map.querySelectorAll('rect')).toHaveLength(2);
    expect(map.querySelector('[data-testid="minimap-viewport"]')).not.toBeNull();
  });

  it('клик по миникарте центрирует видимую область на точке холста', () => {
    const { container } = render(<App />);
    const map = container.querySelector('[data-minimap]') as HTMLElement;
    const ws = screen.getByTestId('workspace');
    // jsdom: rect карты = (0,0), clientWidth = 0 → scroll = координата холста.
    // clientX=90 → 90 / (180/4000) = 2000; clientY=67.5 → 67.5 / (135/3000) = 1500.
    fireEvent.pointerDown(map, { clientX: 90, clientY: 67.5 });
    expect(ws.scrollLeft).toBe(2000);
    expect(ws.scrollTop).toBe(1500);
  });
});

describe('FR-42 (v0.58): настройки визуала', () => {
  afterEach(() => resetVisualSettings());

  it('размер атома применяется мгновенно через CSS-переменную', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await takeAtoms(user, ['O']);

    await user.click(screen.getByRole('button', { name: 'Настройки визуала' }));
    const slider = screen.getByRole('slider', { name: 'Размер атома' });
    fireEvent.change(slider, { target: { value: '64' } });

    expect(document.documentElement.style.getPropertyValue('--vs-atom-size')).toBe('64px');
    const atom = atomNodes(container)[0];
    expect(atom.style.width).toBe('var(--vs-atom-size)');
  });

  it('v0.59: цвет группы перекрашивает атомы группы; сброс возвращает палитру', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await takeAtoms(user, ['O']);
    const before = atomNodes(container)[0].style.backgroundColor;

    await user.click(screen.getByRole('button', { name: 'Настройки визуала' }));
    const color = screen.getByLabelText('Неметаллы');
    fireEvent.change(color, { target: { value: '#ff0000' } });
    expect(atomNodes(container)[0].style.backgroundColor).toBe('rgb(255, 0, 0)');

    await user.click(screen.getByRole('button', { name: 'Сбросить' }));
    expect(atomNodes(container)[0].style.backgroundColor).toBe(before);
  });

  it('v0.59: граница атома и толщина связей — через CSS-переменные', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Настройки визуала' }));
    fireEvent.change(screen.getByRole('slider', { name: 'Толщина границы атома' }), {
      target: { value: '5' },
    });
    fireEvent.change(screen.getByRole('slider', { name: 'Толщина связей' }), {
      target: { value: '4.5' },
    });
    fireEvent.change(screen.getByLabelText('Граница атома'), { target: { value: '#123456' } });
    fireEvent.change(screen.getByLabelText('Линии связей'), { target: { value: '#654321' } });

    const root = document.documentElement.style;
    expect(root.getPropertyValue('--vs-atom-border-w')).toBe('5px');
    expect(root.getPropertyValue('--vs-bond-w')).toBe('4.5px');
    expect(root.getPropertyValue('--vs-atom-border')).toBe('#123456');
    expect(root.getPropertyValue('--vs-bond')).toBe('#654321');
  });
});

describe('FR-43 (v0.60): перетаскиваемые модальные окна', () => {
  it('модалка перемещается за заголовок; жест на кнопке заголовка — не перенос', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'О проекте' }));
    const dialog = screen.getByRole('dialog', { name: 'О проекте' });
    const header = dialog.querySelector('[data-modal-header]') as HTMLElement;

    // Перенос за заголовок: transform со смещением.
    fireEvent.pointerDown(header, { clientX: 100, clientY: 100 });
    fireEvent.pointerMove(window, { clientX: 160, clientY: 130 });
    fireEvent.pointerUp(window);
    expect(dialog.style.transform).toBe('translate(60px, 30px)');

    // Жест, начатый на кнопке закрытия, перенос не стартует.
    const closeButton = within(dialog).getByRole('button', { name: 'Закрыть' });
    fireEvent.pointerDown(closeButton, { clientX: 100, clientY: 100 });
    fireEvent.pointerMove(window, { clientX: 220, clientY: 200 });
    fireEvent.pointerUp(window);
    expect(dialog.style.transform).toBe('translate(60px, 30px)');
  });
});

describe('FR-44 (v0.61): зона сборки атома — UI', () => {
  it('тулбар → зона; счётчики p/n/e; итог; «Собрать» — атом с бейджем заряда', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);

    await user.click(screen.getByRole('button', { name: 'Зона сборки атома' }));
    const zone = screen.getByTestId('builder-zone');

    const clickTimes = async (name: string, times: number) => {
      for (let i = 0; i < times; i++) {
        await user.click(within(zone).getByRole('button', { name }));
      }
    };
    await clickTimes('+ Протон', 8);
    await clickTimes('+ Нейтрон', 8);
    await clickTimes('+ Электрон', 10);

    const readout = within(zone).getByTestId('builder-readout');
    expect(readout.textContent).toContain('Кислород');
    expect(readout.textContent).toContain('16O');
    expect(readout.textContent).toContain('заряд 2−');
    expect(readout.textContent).toContain('конфигурация 2, 8');

    await user.click(within(zone).getByRole('button', { name: 'Собрать атом' }));
    expect(atomNodes(container)).toHaveLength(1);
    expect(atomNodes(container)[0].textContent).toContain('2−');
  });
});

describe('FR-46 (v0.73): пример-стол по текстовой ссылке «Пример»', () => {
  it('клик добавляет зону сборки, заметки, зону реакции и вещества примера; повторный клик — второй экземпляр без конфликтов', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);

    await user.click(screen.getAllByRole('button', { name: 'Пример' })[0]);
    await waitFor(() => expect(screen.getByTestId('builder-zone')).toBeInTheDocument());
    // v0.75: две зоны реакции, обе показаны после реального запуска.
    expect(screen.getAllByTestId('reaction-zone')).toHaveLength(2);
    // 4 рукописные заметки + 2 карточки-отчёта из БЗ.
    expect(container.querySelectorAll('[data-note-id]')).toHaveLength(6);

    const notesText = () =>
      [...container.querySelectorAll<HTMLTextAreaElement>('[data-note-id] textarea')]
        .map((n) => n.value)
        .join('\n');
    expect(notesText()).toContain('Источник: БЗ · реакция h2-o2');
    expect(notesText()).toContain('Источник: БЗ · реакция ch4-o2');
    expect(notesText()).toContain('ΔH = −890 кДж/моль');

    const labels = () =>
      [...container.querySelectorAll('[data-molecule-label]')].map((n) => n.textContent ?? '');
    expect(labels().filter((l) => l.includes('H2O')).length).toBeGreaterThanOrEqual(4);
    expect(labels().some((l) => l.includes('CO2'))).toBe(true);
    expect(labels().some((l) => l.includes('CH4'))).toBe(true);

    await user.click(screen.getAllByRole('button', { name: 'Пример' })[0]);
    await waitFor(() => expect(screen.getAllByTestId('builder-zone')).toHaveLength(2));
    expect(screen.getAllByTestId('reaction-zone')).toHaveLength(4);
    expect(container.querySelectorAll('[data-note-id]')).toHaveLength(12);
  });
});

describe('Пустой стол (v0.84): маршрут первого успеха', () => {
  it('видны три шага и ссылка «Пример»; клик по ссылке грузит пример и скрывает маршрут', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Given стол пуст, Then видны три шага маршрута и ссылка на пример.
    expect(screen.getByText(/Откройте «Реактивы»/)).toBeInTheDocument();
    expect(screen.getByText(/потяните ручку связи/)).toBeInTheDocument();
    expect(screen.getByText(/Двойной клик по молекуле/)).toBeInTheDocument();
    // Одна ссылка в тулбаре + одна в маршруте.
    const exampleButtons = screen.getAllByRole('button', { name: 'Пример' });
    expect(exampleButtons).toHaveLength(2);

    // When клик по ссылке маршрута, Then загружается пример-стол (FR-46)…
    await user.click(exampleButtons[1]);
    await waitFor(() => expect(screen.getByTestId('builder-zone')).toBeInTheDocument());

    // …и маршрут скрывается, т.к. стол больше не пуст.
    expect(screen.queryByText(/Откройте «Реактивы»/)).not.toBeInTheDocument();
  });
});
