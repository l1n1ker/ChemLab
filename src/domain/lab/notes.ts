// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import { newId } from '../ids';
import type { LabState } from '../labStore';
import type { Vec2 } from '../types';
import type { TextNote } from '../workspaceFile';

/**
 * FR-35: текстовые карточки на столе — чистые операции над состоянием.
 * Не химический объект: только текст и геометрия. Мутацию состояния
 * выполняет фасад LabStore (review P2, вариант А).
 */

type Patch = Partial<LabState>;

export function createNote(position: Vec2): TextNote {
  return { id: newId(), text: '', x: position.x, y: position.y, width: 180, height: 100 };
}

export function updateNoteTextPatch(state: LabState, noteId: string, text: string): Patch {
  return { notes: state.notes.map((n) => (n.id === noteId ? { ...n, text } : n)) };
}

export function moveNotePatch(state: LabState, noteId: string, delta: Vec2): Patch {
  return {
    notes: state.notes.map((n) =>
      n.id === noteId ? { ...n, x: n.x + delta.x, y: n.y + delta.y } : n,
    ),
  };
}

export function resizeNotePatch(
  state: LabState,
  noteId: string,
  width: number,
  height: number,
): Patch {
  return {
    notes: state.notes.map((n) =>
      n.id === noteId ? { ...n, width: Math.max(120, width), height: Math.max(60, height) } : n,
    ),
  };
}

export function removeNotePatch(state: LabState, noteId: string): Patch {
  return { notes: state.notes.filter((n) => n.id !== noteId) };
}
