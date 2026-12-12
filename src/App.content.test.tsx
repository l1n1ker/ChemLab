// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from './App';
import { atomNodes, buildWater } from './test/appHelpers';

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

    // v0.97: легенда слоёв модели Бора и чипы фактов из справочника.
    const shells = within(zone).getByTestId('bohr-shells');
    expect(shells.textContent).toContain('K: 2');
    expect(shells.textContent).toContain('L: 8');
    const facts = within(zone).getByTestId('builder-facts');
    expect(facts.textContent).toContain('масса 15,999');
    expect(facts.textContent).toContain('ЭО 3,44');
    expect(facts.textContent).toContain('валентные e⁻ 8');
    expect(facts.textContent).toContain('Группа 16');
    expect(facts.textContent).toContain('Период 2');

    await user.click(within(zone).getByRole('button', { name: 'Собрать атом' }));
    expect(atomNodes(container)).toHaveLength(1);
    expect(atomNodes(container)[0].textContent).toContain('2−');
  });

  it('ввод счётчиков от руки (v0.98): «26» в поле протонов → Железо; Escape откатывает', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Зона сборки атома' }));
    const zone = screen.getByTestId('builder-zone');

    // Given поле ввода счётчика, When введено значение и нажат Enter,
    // Then итог пересчитан без серии кликов «+».
    const protons = within(zone).getByLabelText('Протон');
    await user.clear(protons);
    await user.type(protons, '26{Enter}');
    expect(within(zone).getByTestId('builder-readout').textContent).toContain('Железо');

    // Escape откатывает несохранённый ввод.
    await user.type(protons, '99{Escape}');
    expect(protons).toHaveValue(26);
    expect(within(zone).getByTestId('builder-readout').textContent).toContain('Железо');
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
    // Продукты — видимые молекулы; реагенты запусков — призраки зон (v0.93),
    // в файле примера они сериализованы (6 атомов воды + 9 атомов метана).
    expect(labels().filter((l) => l.includes('H2O')).length).toBeGreaterThanOrEqual(4);
    expect(labels().some((l) => l.includes('CO2'))).toBe(true);
    expect(container.querySelectorAll('[data-ghost-atom]')).toHaveLength(6 + 9);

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
    expect(screen.getByText(/потяните за кружок валентности/)).toBeInTheDocument();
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
