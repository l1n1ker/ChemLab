// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { getKbCards } from '../domain/kb';
import { t } from '../i18n/ru';

/**
 * FR-37: блок базы знаний «Почему так / Узнать больше».
 * Показывает микро-карточки, привязанные к объекту через entityRef
 * («element:H», «substance:h2o»). Карточек нет — блок не рендерится.
 */
export function KbBlock({ entityRef }: { entityRef: string }) {
  const cards = getKbCards(entityRef);
  if (cards.length === 0) return null;

  return (
    <section aria-label={t('kb.title')} className="mt-4">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
        {t('kb.title')}
      </h3>
      <div className="mt-2 space-y-2">
        {cards.map((card) => (
          <article
            key={card.id}
            className="rounded-lg bg-sky-50 p-3 text-sm ring-1 ring-sky-200 dark:bg-sky-950/40 dark:ring-sky-800"
          >
            <p className="text-slate-800 dark:text-slate-200">{card.text}</p>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              {t('kb.topic')}: {card.topic}
            </p>
            {card.links.length > 0 && (
              <ul className="mt-1 space-y-0.5 text-xs">
                {card.links.map((link) => (
                  <li key={link.url}>
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sky-700 underline hover:text-sky-500 dark:text-sky-300 dark:hover:text-sky-200"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
