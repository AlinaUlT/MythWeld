import { registerSW } from 'virtual:pwa-register';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import './i18n';
import { loadBuiltInPacks } from '@grimoire/content/load';
import { App } from './App';
import { syncEntityIndex } from './content/entityIndex';
import { startPacks } from './content/packs';
import { db } from './db/db';
import { requestPersistentStorage } from './db/persist';
import { startSettings } from './settings/useSettings';
import { applyTheme, baseTheme } from './theme/theme';

// The tokens are filled before the first render, so no frame shows without them.
applyTheme(baseTheme);

// CONT-192: the built-in packs are two files of the build, fetched in parallel with the settings
// and the first render. The layout draws a line in place of the page until they are open. One that
// does not load or open is a build fault, logged; the app still starts without it (SPEC §8.2).
const packsOpened = loadBuiltInPacks((error) => console.error(error)).then((files) => {
  const { unopened, packs } = startPacks(files);
  for (const each of unopened) console.error(each.message);
  return packs;
});

const root = document.getElementById('root');
if (!root) throw new Error('#root is missing from index.html');

// SHEET-13: the person's theme and motion choices are on the page before its first frame. The
// read waits at most START_WAIT_MS and never fails, so storage cannot keep the app from starting.
startSettings().then(() =>
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  ),
);

// Beyond the settings, storage never holds up the first render. A failure is only logged; the
// screen that explains it comes with the first data (phase 2).
db.open().catch((error: unknown) => console.error(error));
// CONT-41: the search index rows follow the packs; a failure is only logged.
packsOpened.then((packs) => syncEntityIndex(packs)).catch((error: unknown) => console.error(error));
requestPersistentStorage().catch((error: unknown) => console.error(error));

// The service worker is registered after the first render too. Online, the app works without it.
registerSW({ immediate: true, onRegisterError: (error: unknown) => console.error(error) });
