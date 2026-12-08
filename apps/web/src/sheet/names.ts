// SHEET-30: an entity's name on the sheet. SHEET-53: shared by the header and the About tab.
// RU-15: the one place that picks a name or a title by language, for every screen but the wizard.

import type { L10n } from '@grimoire/schema';
import i18next from 'i18next';

/**
 * A name or a title in the chosen language, else in the other one, else ''.
 * `language` is the interface language unless a caller passes one.
 */
export function nameIn(name: L10n, language: string = i18next.language): string {
  const known = name as Partial<Record<string, string>>;
  return known[language] ?? name.en ?? name.ru ?? '';
}
