// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { useState } from 'react';

/**
 * FR-43 (v0.60): модальное окно перетаскивается за заголовок.
 * Смещение — через transform (раскладка не затрагивается); жест,
 * начатый на кнопке или поле заголовка, перенос не стартует.
 */
export function useDraggable() {
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  function onHeaderPointerDown(e: React.PointerEvent) {
    if ((e.target as HTMLElement).closest('button, input, select, textarea, a')) return;
    const start = { x: e.clientX - offset.x, y: e.clientY - offset.y };
    const onMove = (ev: PointerEvent) =>
      setOffset({ x: ev.clientX - start.x, y: ev.clientY - start.y });
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  return {
    dragStyle: { transform: `translate(${offset.x}px, ${offset.y}px)` },
    onHeaderPointerDown,
  };
}
