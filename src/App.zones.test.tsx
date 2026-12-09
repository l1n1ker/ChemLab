// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from './App';
import { atomNodes, card, openShop } from './test/appHelpers';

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
