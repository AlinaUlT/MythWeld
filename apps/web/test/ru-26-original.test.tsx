// RU-26: the EN badge and the "Show original" switch of the entry window (SPEC §9). The Russian
// words and the overlay groups here are test data invented for the test; no rules text is involved.
import { FIXTURE_PACKS } from '@grimoire/content';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { type Described, translationOf } from '../src/content/descriptions';
import { overlaySettled, requestOverlay, setOverlaySourcesForTest } from '../src/content/overlays';
import { installBuiltInPacks } from '../src/content/packs';
import i18n from '../src/i18n';
import { setLanguage } from '../src/i18n/language';
import { type Listed, listedFor } from '../src/library/list';
import { topicDef } from '../src/library/topic';
import { EntryWindow } from '../src/library/windows/EntryWindow';

const { packs } = installBuiltInPacks(FIXTURE_PACKS);
const bless = listedFor(topicDef('spells'), packs).find(
  (each) => each.entity.id === 'srd-2014:spell/bless',
);
if (bless === undefined) throw new Error('The SRD 5.1 mini-pack has no Bless.');
const english: Listed = {
  ...bless,
  entity: {
    ...bless.entity,
    summary: { en: 'An invented summary.' },
    text: { en: 'An invented line.' },
  },
};
const russian: Listed = {
  ...english,
  entity: {
    ...english.entity,
    summary: { en: 'An invented summary.', ru: 'Выдуманная сводка.' },
    text: { en: 'An invented line.', ru: 'Выдуманная строка.' },
  },
};

const draw = (entry: Listed) =>
  renderToStaticMarkup(
    <EntryWindow
      entry={entry}
      def={topicDef('spells')}
      say={({ key }) => key}
      onClose={() => undefined}
    />,
  );
const badge = 'data-en-badge';
const switchLabel = 'Показать оригинал';

/** One group for the pack of `id`, which waits for `release` before it answers. */
function slowSource(texts: Record<string, Record<string, string>>, fail = false) {
  let release = () => {};
  const gate = new Promise<void>((done) => {
    release = done;
  });
  setOverlaySourcesForTest({
    ru: {
      groups: (pack) => (pack === 'srd-2014' ? ['a'] : []),
      async load() {
        await gate;
        if (fail) throw new Error('load failed');
        return texts;
      },
    },
  });
  return release;
}

beforeAll(async () => {
  await setLanguage('ru');
});
afterAll(async () => {
  await i18n.changeLanguage('en');
});
beforeEach(() => setOverlaySourcesForTest({ ru: { groups: () => [], load: async () => ({}) } }));
afterEach(() => setOverlaySourcesForTest());

describe('RU-26 what an entry has of its texts in a language', () => {
  const entry = english.entity as Described;

  it('English has neither a badge nor a switch', () => {
    expect(translationOf(entry, 'en')).toEqual({ translated: false, untranslated: false });
    expect(translationOf(russian.entity, 'en')).toEqual({
      translated: false,
      untranslated: false,
    });
  });

  it('tells a translated, an untranslated and a half translated entry', () => {
    expect(translationOf(entry, 'ru')).toEqual({ translated: false, untranslated: true });
    expect(translationOf(russian.entity, 'ru')).toEqual({ translated: true, untranslated: false });
    const half = { ...entry, text: { en: 'An invented line.', ru: 'Выдуманная строка.' } };
    expect(translationOf(half, 'ru')).toEqual({ translated: true, untranslated: true });
  });

  it('an entry with no long text has neither', () => {
    const { text: _text, summary: _summary, ...bare } = entry;
    expect(translationOf(bare, 'ru')).toEqual({ translated: false, untranslated: false });
  });

  it('is not called untranslated while its overlay group still loads', async () => {
    const release = slowSource({ [entry.id]: { text: 'Позже.', summary: 'Позже.' } });
    expect(translationOf(entry, 'ru').untranslated).toBe(false);
    const request = requestOverlay('ru', entry.id);
    expect(overlaySettled('ru', entry.id)).toBe(false);
    expect(translationOf(entry, 'ru').untranslated).toBe(false);
    release();
    await request;
    expect(translationOf(entry, 'ru')).toEqual({ translated: true, untranslated: false });
  });

  it('is untranslated once the last group has answered without it, or failed', async () => {
    for (const fail of [false, true]) {
      const release = slowSource({}, fail);
      const error = vi.spyOn(console, 'error').mockImplementation(() => {});
      const request = requestOverlay('ru', entry.id);
      release();
      await request;
      error.mockRestore();
      expect(translationOf(entry, 'ru')).toEqual({ translated: false, untranslated: true });
    }
  });
});

describe('RU-26 the entry window', () => {
  it('shows the English text with an EN badge and no switch for an untranslated entry', () => {
    const markup = draw(english);
    expect(markup).toContain('An invented line.');
    expect(markup).toContain(badge);
    expect(markup).toContain('>EN</span>');
    expect(markup).not.toContain(switchLabel);
  });

  it('shows the Russian text with the switch off and no badge for a translated entry', () => {
    const markup = draw(russian);
    expect(markup).toContain('Выдуманная строка.');
    expect(markup).not.toContain('An invented line.');
    expect(markup).toContain(switchLabel);
    expect(markup).toMatch(/role="switch" aria-checked="false"/);
    expect(markup).not.toContain(badge);
  });

  it('has neither in English', async () => {
    await i18n.changeLanguage('en');
    const markup = draw(russian);
    await i18n.changeLanguage('ru');
    expect(markup).toContain('An invented line.');
    expect(markup).not.toContain(badge);
    expect(markup).not.toContain('role="switch"');
  });
});
