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
  buildWater,
  card,
  cell,
  createBond,
  inspect,
  openShop,
  takeAtoms,
} from './test/appHelpers';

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
    // v0.96: легенда элементов в цветах CPK и переключатель представления.
    const legend = within(modal).getByTestId('inspector-legend');
    expect(legend.textContent).toContain('Водород (H)');
    expect(legend.textContent).toContain('Кислород (O)');
    const spacefill = within(modal).getByRole('button', { name: 'Масштабная' });
    expect(within(modal).getByRole('button', { name: 'Шаростержневая' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(spacefill).toHaveAttribute('aria-pressed', 'false');
    await user.click(spacefill);
    expect(spacefill).toHaveAttribute('aria-pressed', 'true');
    // v0.97: тумблер «Геометрия связей» и панель углов (вода — H–O–H ≈ 104,5°).
    const anglesSwitch = within(modal).getByRole('switch', { name: 'Геометрия связей' });
    expect(anglesSwitch).toHaveAttribute('aria-checked', 'true');
    const anglesPanel = within(modal).getByTestId('inspector-angles');
    expect(anglesPanel.textContent).toContain('H–O–H');
    expect(anglesPanel.textContent).toMatch(/104,\d°/);
    await user.click(anglesSwitch);
    expect(within(modal).queryByTestId('inspector-angles')).not.toBeInTheDocument();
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
