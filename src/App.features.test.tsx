// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from './App';
import { atomNodes, inspect, takeAtoms } from './test/appHelpers';
import { resetVisualSettings } from './visualSettings';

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
