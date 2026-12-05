import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { buildEntities } from '../src/build/build.ts';
import type { Ruleset } from '../src/import/frame.ts';

// CONT-60: a check over the real build (SPEC 6.8), not over the mini-packs. It reads the entities
// `buildEntities` makes from the pinned source and the mechanics folder, and shows every gap.
//
// A feature is covered when it is marked `meta.manual: true`, or carries a number or a switch
// (`effects`), a thing it gives (`grants`: uses, proficiencies, spells, choices) or a use label
// (`activation`). A feature with none of the four is a gap, and so is a feature that has only an
// `activation`: its text has a number the sheet could show, or a rule it could apply, and nothing
// does. The gaps that open rows already cover are listed here with the row; each list is compared
// with the build in both directions, so a row that closes must take its entries out.

const HERE = fileURLToPath(new URL('.', import.meta.url));
const ROOT = join(HERE, '..', '..', '..');
const SELF = fileURLToPath(import.meta.url);

/** An entity that has only a use label, and the open row that will give it its number or switch. */
const LABEL_ONLY: Readonly<Record<string, string>> = {
  'srd-2014:feature/uncanny-dodge': 'CONT-152',
  'srd-2024:feature/rogue-uncanny-dodge': 'CONT-152',
  'srd-2014:feature/step-of-the-wind': 'CONT-131',
  'srd-2014:feature/deflect-missiles': 'CONT-186',
  'srd-2024:feature/monk-deflect-attacks': 'CONT-186',
  'srd-2014:feature/slow-fall': 'CONT-186',
  'srd-2024:feature/monk-slow-fall': 'CONT-186',
  'srd-2014:feature/channel-divinity-preserve-life': 'CONT-187',
  'srd-2024:feature/life-preserve-life': 'CONT-187',
  'srd-2014:feature/hunters-prey-colossus-slayer': 'CONT-188',
};

/** A mechanized entity no test names (by id, slug, name or family), and the row that tests it. */
const UNTESTED: Readonly<Record<string, string>> = Object.fromEntries(
  [
    'srd-2014:feature/song-of-rest-d6',
    'srd-2014:feature/song-of-rest-d8',
    'srd-2014:feature/song-of-rest-d10',
    'srd-2014:feature/song-of-rest-d12',
    'srd-2014:feature/flexible-casting-creating-spell-slots',
    'srd-2014:feature/flexible-casting-converting-spell-slot',
    'srd-2014:feature/eldritch-invocation-armor-of-shadows',
    'srd-2014:feature/eldritch-invocation-beast-speech',
    'srd-2014:feature/eldritch-invocation-eldritch-sight',
    'srd-2014:feature/eldritch-invocation-fiendish-vigor',
    'srd-2014:feature/eldritch-invocation-mask-of-many-faces',
    'srd-2014:feature/eldritch-invocation-misty-visions',
    'srd-2014:feature/eldritch-invocation-thief-of-five-fates',
    'srd-2014:feature/eldritch-invocation-mire-the-mind',
    'srd-2014:feature/eldritch-invocation-sign-of-ill-omen',
    'srd-2024:feature/draconic-breath-weapon-acid',
    'srd-2024:feature/draconic-breath-weapon-cold',
    'srd-2024:feature/draconic-breath-weapon-fire',
    'srd-2024:feature/draconic-breath-weapon-lightning',
    'srd-2024:feature/draconic-breath-weapon-poison',
    'srd-2024:feature/draconic-damage-resistance-acid',
    'srd-2024:feature/draconic-damage-resistance-cold',
    'srd-2024:feature/draconic-damage-resistance-fire',
    'srd-2024:feature/draconic-damage-resistance-lightning',
    'srd-2024:feature/draconic-damage-resistance-poison',
    'srd-2024:feature/giant-ancestry-clouds-jaunt',
    'srd-2024:feature/giant-ancestry-fires-burn',
    'srd-2024:feature/giant-ancestry-frosts-chill',
    'srd-2024:feature/giant-ancestry-hills-tumble',
    'srd-2024:feature/giant-ancestry-storms-thunder',
    'srd-2024:feature/lineage-resistance-fire',
    'srd-2024:feature/lineage-resistance-necrotic',
    'srd-2024:feature/lineage-resistance-poison',
  ].map((id) => [id, 'CONT-189']),
);

interface Entity {
  readonly id: string;
  readonly type: string;
  readonly name: { readonly en: string };
  readonly effects?: readonly unknown[];
  readonly grants?: unknown;
  readonly activation?: string;
  readonly meta?: { readonly manual?: boolean };
}

/** Every test file of the repository, read once, but not this one (its lists name the ids). */
function testSources(): string {
  const found: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (/\.test\.tsx?$/.test(entry.name) && path !== SELF) found.push(path);
    }
  };
  walk(join(ROOT, 'packages'));
  walk(join(ROOT, 'apps'));
  return found.map((path) => readFileSync(path, 'utf8')).join('\n');
}

/** The ids of the rows the backlog still shows as open (a table row with the mark 🔲). */
function openRows(): ReadonlySet<string> {
  const backlog = readFileSync(join(ROOT, 'docs', 'tickets', 'BACKLOG.md'), 'utf8');
  return new Set(
    [...backlog.matchAll(/^\| (CONT-\d+) \|.*\| 🔲/gm)].map((match) => match[1] as string),
  );
}

/** Is the entity named by a test: its id, its `type/slug`, its slug, its family, or its name? */
function named(entity: Entity, sources: string): boolean {
  const [, tail = ''] = entity.id.split(':');
  const slug = tail.split('/')[1] ?? '';
  const family = slug.replace(/-[^-]+$/, '');
  return (
    sources.includes(entity.id) ||
    sources.includes(tail) ||
    sources.includes(`'${slug}'`) ||
    sources.includes(`"${slug}"`) ||
    sources.includes(`/${slug}`) ||
    (family.length >= 10 && sources.includes(family)) ||
    (entity.name.en.length >= 6 && sources.includes(entity.name.en))
  );
}

const carries = (entity: Entity): boolean =>
  (entity.effects?.length ?? 0) > 0 || (Array.isArray(entity.grants) && entity.grants.length > 0);

const sources = testSources();
const rows = openRows();

describe('CONT-60 every feature has effects or is marked manual', () => {
  for (const ruleset of ['2014', '2024'] as const satisfies readonly Ruleset[]) {
    describe(`SRD ${ruleset === '2014' ? '5.1' : '5.2.1'}`, () => {
      const built = buildEntities(ruleset);
      const entities = built.entities as unknown as Entity[];
      const features = entities.filter((entity) => entity.type === 'feature');
      const covered = (entity: Entity) =>
        entity.meta?.manual === true || carries(entity) || entity.activation !== undefined;

      it('builds without a problem', () => {
        expect(built.problems).toEqual([]);
        expect(features.length).toBeGreaterThan(0);
      });

      it('leaves no feature with no effects, no grants, no use label and no manual mark', () => {
        expect(features.filter((entity) => !covered(entity)).map((entity) => entity.id)).toEqual(
          [],
        );
      });

      it('shows each feature with only a use label, and each is named by an open row', () => {
        const labelOnly = features
          .filter((entity) => entity.meta?.manual !== true && !carries(entity))
          .map((entity) => entity.id)
          .sort();
        const known = Object.keys(LABEL_ONLY)
          .filter((id) => id.startsWith(`srd-${ruleset}:`))
          .sort();
        expect(labelOnly).toEqual(known);
        for (const id of known) {
          expect(rows.has(LABEL_ONLY[id] as string), `${id}: ${LABEL_ONLY[id]} is not open`).toBe(
            true,
          );
        }
      });

      it('has a test that names each mechanized entity, or an open row that writes it', () => {
        const unnamed = built.mechanized
          .map((id) => entities.find((entity) => entity.id === id) as Entity)
          .filter((entity) => !named(entity, sources))
          .map((entity) => entity.id)
          .sort();
        const known = Object.keys(UNTESTED)
          .filter((id) => id.startsWith(`srd-${ruleset}:`))
          .sort();
        expect(unnamed).toEqual(known);
        for (const id of known) {
          expect(rows.has(UNTESTED[id] as string), `${id}: ${UNTESTED[id]} is not open`).toBe(true);
        }
      });
    });
  }
});
