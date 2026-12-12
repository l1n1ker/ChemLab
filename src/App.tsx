// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { IconButton } from './components/ui';
import {
  ATOM_BOUNDS_SIZE,
  occupiedRects,
  SUBSTANCE_PLACEMENT_HEIGHT,
  SUBSTANCE_PLACEMENT_WIDTH,
} from './domain/bounds';
import { deriveMoleculesMemo, LabStore } from './domain/labStore';
import type { MissionTree } from './domain/missions';
import { placeRects } from './domain/placement';
import { parseWorkspace } from './domain/workspaceFile';
import { AboutModal } from './graph/AboutModal';
import { MissionPanel } from './graph/MissionPanel';
import { ResultModal } from './graph/ResultModal';
import { SettingsModal } from './graph/SettingsModal';
import { fileErrorMessage } from './i18n/fileErrorMessage';
import { t } from './i18n/ru';
import { IconInfo, IconSettings } from './icons';
import { ThemeSwitcher } from './ThemeSwitcher';
import { readStoredTheme, setStoredTheme } from './theme';
import { AtomCardContent } from './workspace/AtomCard';
import { type CartEntry, ShopModal } from './workspace/ShopModal';
import { WorkspaceCanvas } from './workspace/WorkspaceCanvas';

/**
 * FR-36 (v0.35): задания — файлы рабочего пространства в content/missions/
 * (content-as-code, TR-6), попадают в бандл статикой; бэкенд не нужен (NFR-3).
 * Индекс — eagerly, файлы заданий — лениво (1676 файлов не раздувают стартовый бандл).
 */
const missionFiles = import.meta.glob('../content/missions/**/*.json', {
  query: '?raw',
  import: 'default',
}) as Record<string, () => Promise<string>>;

const indexFiles = import.meta.glob('../content/missions/index.json', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const MISSION_TREE: MissionTree = JSON.parse(indexFiles['../content/missions/index.json']);

/** FR-46 (v0.73): пример-стол — файл рабочего пространства из content/examples/. */
const exampleFiles = import.meta.glob('../content/examples/*.json', {
  query: '?raw',
  import: 'default',
}) as Record<string, () => Promise<string>>;

/**
 * FR-35/FR-36 (v0.56): иллюстрации заданий — исходники в
 * content/missions/assets/; при старте задания встраиваются в карточку
 * data-URI (ленивый чанк), поэтому сохранённый стол самодостаточен офлайн.
 */
const missionImages = import.meta.glob('../content/missions/assets/**/*.{jpg,jpeg,png,svg}', {
  query: '?inline',
  import: 'default',
}) as Record<string, () => Promise<string>>;

export function App() {
  const [store] = useState(() => new LabStore());
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  const molecules = useMemo(() => deriveMoleculesMemo(state), [state]);

  const [shopOpen, setShopOpen] = useState(false);
  const [missionOpen, setMissionOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  // FR-42 (v0.58): настройки визуала.
  const [settingsOpen, setSettingsOpen] = useState(false);
  // FR-30 (v0.46): единая менделеевская раскладка с двойной нумерацией групп.
  const layoutId = 'mendeleev';
  const [inspectedId, setInspectedId] = useState<string | null>(null);
  const [infoSymbol, setInfoSymbol] = useState<string | null>(null);

  const workspaceEl = useRef<HTMLDivElement | null>(null);
  // FR-23 (v0.80): текст ошибки загрузки файла (null — ошибки нет).
  const [fileError, setFileError] = useState<string | null>(null);
  const inspected = molecules.find((m) => m.id === inspectedId) ?? null;

  // FR-23: сохранить стол в файл рабочего пространства (JSON, со скачиванием).
  function handleSave() {
    const json = store.exportState({ theme: readStoredTheme() });
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'chemlab-workspace.json';
    anchor.click();
    URL.revokeObjectURL(url);
  }

  /** Рамка содержимого стола (атомы + зоны + карточки); null, если стол пуст. */
  function contentBounds(content: {
    atoms: Record<string, { position: { x: number; y: number } }>;
    zones: { x: number; y: number; width: number; height: number }[];
    notes: { x: number; y: number; width: number; height: number }[];
    builders?: { x: number; y: number; width: number; height: number }[];
  }): { minX: number; minY: number; maxX: number; maxY: number } | null {
    const xs: number[] = [];
    const ys: number[] = [];
    for (const atom of Object.values(content.atoms)) {
      xs.push(atom.position.x);
      ys.push(atom.position.y);
    }
    for (const rect of [...content.zones, ...content.notes, ...(content.builders ?? [])]) {
      xs.push(rect.x, rect.x + rect.width);
      ys.push(rect.y, rect.y + rect.height);
    }
    if (xs.length === 0) return null;
    return {
      minX: Math.min(...xs),
      minY: Math.min(...ys),
      maxX: Math.max(...xs),
      maxY: Math.max(...ys),
    };
  }

  // FR-23 (v0.52): после загрузки файла видимая область
  // центрируется на загруженном содержимом; координаты не меняются.
  function scrollToContent() {
    const ws = workspaceEl.current;
    if (!ws) return;
    const bounds = contentBounds(store.getSnapshot());
    if (!bounds) return;
    ws.scrollLeft = (bounds.minX + bounds.maxX) / 2 - ws.clientWidth / 2;
    ws.scrollTop = (bounds.minY + bounds.maxY) / 2 - ws.clientHeight / 2;
  }

  // FR-23: загрузить файл — стол заменяется, настройки применяются (FR-30/FR-38).
  async function handleFile(file: File) {
    try {
      const text = await file.text();
      const parsed = parseWorkspace(text);
      if (!parsed.ok) {
        // v0.80: отказ с причиной, стол не меняется.
        setFileError(fileErrorMessage(parsed.error));
        return;
      }
      setFileError(null);
      store.importState(text);
      scrollToContent();
      // FR-30 (v0.46): настройка раскладки в файле игнорируется.
      const { theme } = parsed.file.settings;
      if (theme) setStoredTheme(theme);
    } catch {
      setFileError(t('file.error'));
    }
  }

  // FR-28/FR-31: «Готово» — корзина размещается рядком от верхнего левого угла.
  // FR-48 (v0.87): по реальным bbox — атомы квадратами, молекулы единицей,
  // без наложений на зоны, заметки и молекулы.
  function handleCartDone(cart: CartEntry[]) {
    const sizes = cart.map((entry) =>
      entry.kind === 'substance'
        ? { width: SUBSTANCE_PLACEMENT_WIDTH, height: SUBSTANCE_PLACEMENT_HEIGHT }
        : { width: ATOM_BOUNDS_SIZE, height: ATOM_BOUNDS_SIZE },
    );
    // v0.49: размещение от левого верхнего угла видимой области.
    const ws = workspaceEl.current;
    const positions = placeRects(sizes, occupiedRects(store.getSnapshot()), ws?.clientWidth || 800);
    cart.forEach((entry, i) => {
      const center = {
        x: positions[i].x + (ws?.scrollLeft ?? 0) + sizes[i].width / 2,
        y: positions[i].y + (ws?.scrollTop ?? 0) + sizes[i].height / 2,
      };
      if (entry.kind === 'element') {
        store.addAtom(entry.id, center);
      } else {
        store.addSubstance(entry.id, center);
      }
    });
  }

  // FR-36 (v0.35/v0.53): старт задания — содержимое файла добавляется к столу
  // (несколько заданий могут жить рядом) и сдвигается в видимую область
  // (условие — карточка на столе; автопроверка отключена, TBD).
  async function handleStartTask(file: string) {
    const load = missionFiles[`../content/missions/${file}`];
    if (!load) return;
    const raw = await load();
    const parsed = parseWorkspace(raw);
    if (!parsed.ok || !parsed.file.mission) return;
    // v0.56: иллюстрации встраиваются data-URI — сохранённый стол самодостаточен.
    for (const note of parsed.file.notes) {
      if (note.image && !note.image.startsWith('data:')) {
        const loadImage = missionImages[`../content/missions/assets/${note.image}`];
        if (loadImage) note.image = await loadImage();
      }
    }
    const ws = workspaceEl.current;
    const bounds = contentBounds(parsed.file);
    const offset = bounds
      ? { x: (ws?.scrollLeft ?? 0) + 60 - bounds.minX, y: (ws?.scrollTop ?? 0) + 60 - bounds.minY }
      : { x: ws?.scrollLeft ?? 0, y: ws?.scrollTop ?? 0 };
    store.mergeWorkspace(parsed.file, offset);
  }

  // FR-46 (v0.73): «Пример» — встроенный пример-стол добавляется по механике
  // старта задания (v0.53): содержимое сдвигается в видимую область, стол не заменяется.
  async function handleExample() {
    const load = exampleFiles['../content/examples/demo-workspace.json'];
    if (!load) return;
    const raw = await load();
    const parsed = parseWorkspace(raw);
    if (!parsed.ok) return;
    const ws = workspaceEl.current;
    const bounds = contentBounds(parsed.file);
    const offset = bounds
      ? { x: (ws?.scrollLeft ?? 0) + 60 - bounds.minX, y: (ws?.scrollTop ?? 0) + 60 - bounds.minY }
      : { x: ws?.scrollLeft ?? 0, y: ws?.scrollTop ?? 0 };
    store.mergeWorkspace(parsed.file, offset);
  }

  return (
    <div className="flex h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* v0.45: шапка — название слева, справа иконки «О проекте» и тема */}
      <header className="flex items-center justify-between border-b border-slate-200 px-4 py-2 dark:border-slate-800">
        <h1 className="text-lg font-bold">{t('app.title')}</h1>
        <div className="flex items-center gap-1">
          {/* FR-37: лицензии и атрибуции */}
          <IconButton
            aria-label={t('about.open')}
            title={t('about.open')}
            onClick={() => setAboutOpen(true)}
          >
            <IconInfo />
          </IconButton>
          {/* FR-42 (v0.58): настройки визуала */}
          <IconButton
            aria-label={t('settings.open')}
            title={t('settings.open')}
            onClick={() => setSettingsOpen(true)}
          >
            <IconSettings />
          </IconButton>
          {/* FR-38 (v0.45): тумблер темы */}
          <ThemeSwitcher />
        </div>
      </header>

      {fileError !== null && (
        <div role="alert" className="bg-red-900/90 px-4 py-2 text-sm text-red-100">
          {fileError}
        </div>
      )}

      <main className="flex min-h-0 flex-1">
        <WorkspaceCanvas
          store={store}
          state={state}
          layoutId={layoutId}
          innerRef={(el) => {
            workspaceEl.current = el;
          }}
          onOpenShop={() => setShopOpen(true)}
          onInspect={setInspectedId}
          onSave={handleSave}
          onLoadFile={(file) => void handleFile(file)}
          onOpenMissions={() => setMissionOpen((v) => !v)}
          onOpenExample={() => void handleExample()}
        />
      </main>

      <ShopModal open={shopOpen} onClose={() => setShopOpen(false)} onDone={handleCartDone} />

      <ResultModal
        molecule={inspected}
        state={state}
        onClose={() => setInspectedId(null)}
        onDismantle={(id) => {
          store.dismantleMolecule(id);
          setInspectedId(null);
        }}
      />

      <MissionPanel
        open={missionOpen}
        tree={MISSION_TREE}
        onStartTask={handleStartTask}
        onClose={() => setMissionOpen(false)}
      />

      {aboutOpen && <AboutModal onClose={() => setAboutOpen(false)} />}

      {/* FR-42 (v0.58): окно настроек визуала */}
      {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}

      {/* FR-33: карточка элемента из магазина (иконка ℹ) */}
      {infoSymbol && (
        <div className="fixed right-4 top-16 z-50" data-atom-card>
          <AtomCardContent symbol={infoSymbol} layoutId={layoutId} />
          <button
            type="button"
            className="mt-1 w-full rounded-md bg-slate-200 px-2 py-1 text-xs text-slate-700 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            onClick={() => setInfoSymbol(null)}
          >
            {t('result.close')}
          </button>
        </div>
      )}
    </div>
  );
}
