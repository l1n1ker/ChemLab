// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { deriveMolecules, LabStore } from './domain/labStore';
import type { MissionTree } from './domain/missions';
import { parseWorkspace } from './domain/workspaceFile';
import { ResultModal } from './graph/ResultModal';
import { AboutModal } from './graph/AboutModal';
import { MissionPanel } from './graph/MissionPanel';
import { t } from './i18n/ru';
import { readStoredTheme, setStoredTheme } from './theme';
import { ThemeSwitcher } from './ThemeSwitcher';
import { AtomCardContent } from './workspace/AtomCard';
import { getLayout } from './workspace/layouts';
import { placeCart } from './domain/placement';
import { ShopModal, type CartEntry } from './workspace/ShopModal';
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

export function App() {
  const [store] = useState(() => new LabStore());
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  const molecules = useMemo(() => deriveMolecules(state), [state]);

  const [shopOpen, setShopOpen] = useState(false);
  const [missionOpen, setMissionOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  // FR-30: выбор раскладки запоминается в пределах сессии.
  const [layoutId, setLayoutId] = useState('mendeleev');
  const [inspectedId, setInspectedId] = useState<string | null>(null);
  const [infoSymbol, setInfoSymbol] = useState<string | null>(null);

  const workspaceEl = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [fileError, setFileError] = useState(false);
  const inspected = molecules.find((m) => m.id === inspectedId) ?? null;

  // FR-23: сохранить стол в файл рабочего пространства (JSON, со скачиванием).
  function handleSave() {
    const json = store.exportState({ layout: layoutId, theme: readStoredTheme() });
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'chemlab-workspace.json';
    anchor.click();
    URL.revokeObjectURL(url);
  }

  // FR-23: загрузить файл — стол заменяется, настройки применяются (FR-30/FR-38).
  async function handleFile(file: File) {
    const text = await file.text();
    const parsed = parseWorkspace(text);
    if (!parsed.ok) {
      setFileError(true);
      return;
    }
    setFileError(false);
    store.importState(text);
    const { layout, theme } = parsed.file.settings;
    if (layout) setLayoutId(layout);
    if (theme) setStoredTheme(theme);
  }

  // FR-28/FR-31: «Готово» — корзина размещается рядком от верхнего левого угла.
  function handleCartDone(cart: CartEntry[]) {
    const occupied = Object.values(store.getSnapshot().atoms).map((a) => a.position);
    const items = cart.map((entry) => ({ width: entry.kind === 'substance' ? 200 : 60 }));
    const positions = placeCart(items, occupied, workspaceEl.current?.clientWidth || 800);
    cart.forEach((entry, i) => {
      if (entry.kind === 'element') {
        store.addAtom(entry.id, positions[i]);
      } else {
        store.addSubstance(entry.id, positions[i]);
      }
    });
  }

  // FR-36 (v0.35/v0.37): старт задания — стол загружается из файла рабочего
  // пространства (условие — карточка на столе; автопроверка отключена, TBD).
  async function handleStartTask(file: string) {
    const load = missionFiles[`../content/missions/${file}`];
    if (!load) return;
    const raw = await load();
    const parsed = parseWorkspace(raw);
    if (!parsed.ok || !parsed.file.mission) return;
    store.importState(raw);
  }

  return (
    <div className="flex h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
        <h1 className="text-lg font-bold">{t('app.title')}</h1>
        <div className="flex items-center gap-2">
          {/* FR-23: файл рабочего пространства */}
          <button
            type="button"
            className="rounded-md border border-slate-300 px-3 py-1 text-sm text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
            onClick={handleSave}
          >
            {t('file.save')}
          </button>
          <button
            type="button"
            className="rounded-md border border-slate-300 px-3 py-1 text-sm text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
            onClick={() => fileInputRef.current?.click()}
          >
            {t('file.load')}
          </button>
          <input
            ref={fileInputRef}
            data-testid="workspace-file-input"
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFile(file);
              e.target.value = '';
            }}
          />
          {/* FR-36: панель заданий */}
          <button
            type="button"
            className="rounded-md border border-emerald-300 px-3 py-1 text-sm text-emerald-700 hover:bg-emerald-50 dark:border-emerald-700 dark:text-emerald-300 dark:hover:bg-emerald-900/30"
            onClick={() => setMissionOpen((v) => !v)}
          >
            {t('mission.open')}
          </button>
          {/* FR-37: лицензии и атрибуции */}
          <button
            type="button"
            className="rounded-md border border-slate-300 px-3 py-1 text-sm text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
            onClick={() => setAboutOpen(true)}
          >
            {t('about.open')}
          </button>
          {/* FR-38: выбор темы — справа вверху */}
          <ThemeSwitcher />
        </div>
      </header>

      {fileError && (
        <div role="alert" className="bg-red-900/90 px-4 py-2 text-sm text-red-100">
          {t('file.error')}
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
        />
      </main>

      <ShopModal
        open={shopOpen}
        onClose={() => setShopOpen(false)}
        layout={getLayout(layoutId)}
        onLayoutChange={setLayoutId}
        onDone={handleCartDone}
        onElementInfo={setInfoSymbol}
      />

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
