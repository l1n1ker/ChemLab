// ChemLab — interactive chemistry lab
// Copyright (C) 2026 ChemLab contributors
// SPDX-License-Identifier: AGPL-3.0-only

import type { WorkspaceParseError } from '../domain/workspaceFile';
import { t } from './ru';

/** Текст ошибки загрузки файла рабочего пространства (FR-23, v0.80). */
export function fileErrorMessage(error: WorkspaceParseError): string {
  switch (error.code) {
    case 'malformed':
      return t('file.error');
    case 'settings':
      return t('file.error.settings');
    case 'atom':
      return t('file.error.atom', { detail: error.detail ?? '' });
    case 'bond':
      return t('file.error.bond', { detail: error.detail ?? '' });
    case 'zone':
      return t('file.error.zone', { detail: error.detail ?? '' });
    case 'note':
      return t('file.error.note', { detail: error.detail ?? '' });
    case 'builder':
      return t('file.error.builder', { detail: error.detail ?? '' });
    case 'mission':
      return t('file.error.mission', { detail: error.detail ?? '' });
    case 'event':
      return t('file.error.event', { detail: error.detail ?? '' });
    case 'ghost':
      return t('file.error.ghost', { detail: error.detail ?? '' });
  }
}
