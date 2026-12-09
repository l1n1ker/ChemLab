// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import type { ButtonHTMLAttributes, ReactNode } from 'react';

/**
 * Примитивы кнопок (review P2): единые места для повторяющихся
 * Tailwind-паттернов тулбара и модалок. Не химия — чистый UI-слой.
 */

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode };

/** Иконка тулбара/шапки; bordered — с рамкой (действия с файлом и т.п.). */
export function IconButton({
  bordered = false,
  className = '',
  ...props
}: ButtonProps & { bordered?: boolean }) {
  const base = bordered
    ? 'rounded-md border border-slate-300 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800'
    : 'rounded-md p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800';
  return <button type="button" className={`${base} ${className}`} {...props} />;
}

/** Текстовая кнопка-призрак тулбара («Пример», «Отменить»). */
export function GhostButton({ className = '', ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={`rounded-md px-2 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800 ${className}`}
      {...props}
    />
  );
}

/** Основная акцентная кнопка (подтверждение, запуск). */
export function PrimaryButton({
  tone = 'sky',
  className = '',
  ...props
}: ButtonProps & { tone?: 'sky' | 'emerald' | 'amber' | 'red' }) {
  const tones = {
    sky: 'bg-sky-600 hover:bg-sky-500',
    emerald: 'bg-emerald-600 hover:bg-emerald-500',
    amber: 'bg-amber-700 hover:bg-amber-600',
    red: 'bg-red-800 hover:bg-red-700',
  } as const;
  return (
    <button
      type="button"
      className={`rounded-md px-3 py-1.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40 ${tones[tone]} ${className}`}
      {...props}
    />
  );
}

/** Нейтральная серая кнопка (закрытие модалок, вторичные действия). */
export function SecondaryButton({ className = '', ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={`rounded-md bg-slate-200 px-3 py-1.5 text-sm text-slate-800 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 ${className}`}
      {...props}
    />
  );
}
