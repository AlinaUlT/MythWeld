// RU-25: an entry's Russian text is read on demand, a group of its pack at a time. The groups,
// ids and Russian words here are test data invented for the test; no rules text is involved.
import { russianOverlays, withRussianText } from '@grimoire/content/ru-overlay';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type Described, descriptionOf } from '../src/content/descriptions';
import { overlayFieldsOf, requestOverlay, setOverlaySourcesForTest } from '../src/content/overlays';
import '../src/i18n';

const lantern: Described = {
  id: 'test-pack:feature/lantern',
  name: { en: 'Lantern Trick' },
  summary: { en: 'A small light.' },
  text: { en: 'First line.' },
  source: { pack: 'test-pack' },
};
const kettle: Described = { ...lantern, id: 'test-pack:feature/kettle', name: { en: 'Kettle' } };

const GROUPS = {
  'test-pack': ['a', 'b', 'c'],
  'other-pack': ['z'],
};
const TEXTS: Record<string, Record<string, Record<string, string>>> = {
  'test-pack/a': {
    'test-pack:feature/lantern': { text: 'Первая строка.', summary: 'Малый свет.' },
  },
  'test-pack/b': { 'test-pack:feature/kettle': { text: 'Чайник.' } },
  'test-pack/c': { 'test-pack:feature/other': { text: 'Иное.' } },
  'other-pack/z': { 'other-pack:feature/x': { text: 'Икс.' } },
};

let loads: string[];
function useFakeSource(fail: string[] = []) {
  loads = [];
  setOverlaySourcesForTest({
    ru: {
      groups: (pack) => GROUPS[pack as keyof typeof GROUPS] ?? [],
      async load(pack, group) {
        loads.push(`${pack}/${group}`);
        if (fail.includes(`${pack}/${group}`)) throw new Error('load failed');
        return TEXTS[`${pack}/${group}`] ?? {};
      },
    },
  });
}

beforeEach(() => useFakeSource());
afterEach(() => setOverlaySourcesForTest());

describe('RU-25 the overlay of an opened entry', () => {
  it('joins text.ru and summary.ru and keeps the English', () => {
    const joined = withRussianText(lantern, { text: 'Первая строка.', summary: 'Малый свет.' });
    expect(joined.text).toEqual({ en: 'First line.', ru: 'Первая строка.' });
    expect(joined.summary).toEqual({ en: 'A small light.', ru: 'Малый свет.' });
    expect(withRussianText(lantern, undefined)).toBe(lantern);
    expect(withRussianText(lantern, {})).toBe(lantern);
    expect(lantern.text).toEqual({ en: 'First line.' });
  });

  it('loads nothing for English', async () => {
    await requestOverlay('en', lantern.id);
    expect(loads).toEqual([]);
    expect(descriptionOf(lantern, 'en', []).text).toBe('First line.');
  });

  it('loads one group when the first holds the entry, and the entry reads Russian', async () => {
    expect(descriptionOf(lantern, 'ru', []).text).toBe('First line.');
    await requestOverlay('ru', lantern.id);
    expect(loads).toEqual(['test-pack/a']);
    const description = descriptionOf(lantern, 'ru', []);
    expect(description.text).toBe('Первая строка.');
    expect(description.summary).toBe('Малый свет.');
    expect(descriptionOf(lantern, 'en', []).text).toBe('First line.');
  });

  it('loads the groups of the pack in order until the entry is found, none twice', async () => {
    await requestOverlay('ru', kettle.id);
    expect(loads).toEqual(['test-pack/a', 'test-pack/b']);
    await requestOverlay('ru', lantern.id);
    await requestOverlay('ru', kettle.id);
    expect(loads).toEqual(['test-pack/a', 'test-pack/b']);
    expect(overlayFieldsOf('ru', lantern.id)?.text).toBe('Первая строка.');
  });

  it('does not touch the groups of another pack', async () => {
    await requestOverlay('ru', kettle.id);
    expect(loads.some((each) => each.startsWith('other-pack'))).toBe(false);
  });

  it('an entry no group holds loads every group once and keeps its English', async () => {
    const lost: Described = { ...lantern, id: 'test-pack:feature/lost' };
    await requestOverlay('ru', lost.id);
    await requestOverlay('ru', lost.id);
    expect(loads).toEqual(['test-pack/a', 'test-pack/b', 'test-pack/c']);
    expect(descriptionOf(lost, 'ru', []).text).toBe('First line.');
  });

  it('a group that fails is logged and skipped, the next one still loads', async () => {
    useFakeSource(['test-pack/a']);
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    await requestOverlay('ru', kettle.id);
    expect(error).toHaveBeenCalledTimes(1);
    error.mockRestore();
    expect(descriptionOf(kettle, 'ru', []).text).toBe('Чайник.');
    expect(descriptionOf(lantern, 'ru', []).text).toBe('First line.');
  });

  it('an id with no pack and a language with no overlays load nothing', async () => {
    await requestOverlay('ru', 'not-an-id');
    await requestOverlay('de', lantern.id);
    expect(loads).toEqual([]);
  });

  it('the built overlay files of this build are found by the glob', async () => {
    const groups = russianOverlays.groups('srd-2014');
    expect(groups.length).toBeGreaterThan(0);
    for (const group of groups) {
      const texts = await russianOverlays.load('srd-2014', group);
      expect(Object.keys(texts).length).toBeGreaterThan(0);
    }
    await expect(russianOverlays.load('srd-2014', 'nothing')).rejects.toThrow('No Russian overlay');
  });
});
