// RU-05: the interface language. English is bundled; the Russian files are one lazy chunk of the
// build, fetched from the app's own files only when the language is `ru`, so an English start does
// not load them. A key the Russian files lack falls back to English (SPEC §9).
import i18next from 'i18next';
import type { Settings } from '../settings/settings';

type Language = Settings['language'];

let russian: Promise<void> | undefined;

/** Adds the Russian namespaces to the one instance, once. */
function loadRussian(): Promise<void> {
  russian ??= import('./namespaces.ru').then(({ ru }) => {
    for (const [ns, strings] of Object.entries(ru)) {
      i18next.addResourceBundle('ru', ns, strings, true, true);
    }
  });
  return russian;
}

/** Puts the interface in the given language. A chunk that does not load leaves English on screen. */
export async function setLanguage(language: Language): Promise<void> {
  if (language === 'ru') {
    try {
      await loadRussian();
    } catch (error) {
      russian = undefined;
      console.error(error);
      return;
    }
  }
  if (i18next.language !== language) await i18next.changeLanguage(language);
}
