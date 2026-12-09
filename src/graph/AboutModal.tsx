// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { useEffect } from 'react';
import donateQrUrl from '../assets/donat_qr.png';
import { t } from '../i18n/ru';
import { useDraggable } from './useDraggable';

/**
 * FR-37 (v0.38): экран «О проекте» — лицензии и полные атрибуции
 * (двухуровневая атрибуция: строка источника в карточке задачи + здесь).
 * v0.71/v0.78: блок «Поддержать проект» — только QR (уже содержит ссылку на сбор).
 * FR-43 (v0.60): перетаскивается за заголовок.
 */

const DONATE_URL = 'https://yoomoney.ru/to/4100119700860418';

export function AboutModal({ onClose }: { onClose: () => void }) {
  const { dragStyle, onHeaderPointerDown } = useDraggable();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions lint/a11y/useKeyWithClickEvents: backdrop-закрытие модалки; с клавиатуры — Esc
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
      onClick={onClose}
    >
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: stopPropagation клика внутри диалога, элемент не интерактивный */}
      <div
        role="dialog"
        aria-label={t('about.open')}
        className="flex max-h-[80vh] w-[min(560px,92vw)] flex-col rounded-xl bg-white shadow-2xl dark:bg-slate-900"
        style={dragStyle}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          data-modal-header
          className="flex cursor-move items-center justify-between border-b border-slate-200 px-4 py-2 select-none dark:border-slate-700"
          onPointerDown={onHeaderPointerDown}
        >
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
            {t('about.open')}
          </h2>
          <button
            type="button"
            aria-label={t('about.close')}
            className="rounded-md bg-slate-200 px-3 py-1 text-sm text-slate-700 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4 text-sm text-slate-800 dark:text-slate-200">
          <p className="font-semibold">{t('app.title')}</p>
          <p>{t('about.code')}</p>
          <p>{t('about.content')}</p>
          <div>
            <p className="font-semibold">{t('about.sources')}</p>
            <p className="mt-1 whitespace-pre-line text-slate-600 dark:text-slate-300">
              {t('about.attributions')}
            </p>
          </div>
          <p className="text-xs text-slate-400 dark:text-slate-500">
            {t('about.machineTranslation')}
          </p>
          <div className="flex flex-col items-center gap-3 rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
            <p className="font-semibold">{t('about.donate')}</p>
            <img
              src={donateQrUrl}
              alt={t('about.donateQrAlt')}
              className="h-28 w-28 shrink-0 rounded-md bg-white ring-1 ring-slate-200 dark:ring-slate-700"
            />
            <a
              href={DONATE_URL}
              target="_blank"
              rel="noreferrer"
              className="rounded-md bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-500"
            >
              {t('about.donateLink')}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
