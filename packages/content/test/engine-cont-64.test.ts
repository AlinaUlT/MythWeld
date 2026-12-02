import { type Computed, compute } from '@grimoire/engine';
import {
  type FifthEditionEntity,
  fifthEditionEntitySchema,
  fifthEditionModule,
  openFifthEditionCharacter,
} from '@grimoire/system-5e';
import { describe, expect, it } from 'vitest';
import { goldenB } from '../../system-5e/test/golden/index.ts';
import { importedEntity, importedIndex } from './real.ts';

// CONT-64: the engine reads a choice filter's `proficient`. The classes and the weapons are the real
// imported SRD 5.2.1 ones; the mastery choice a mechanics row will merge into a class (SRD 5.2.1:
// "weapons with which you have proficiency") is written by hand here. The expected lists were
// measured from the source file `5e-SRD-Equipment.json` (2024) by a script: 38 weapons, 14 in the
// category `simple-weapons` and 24 in `martial-weapons`; keys are the slugs in camelCase.

const SIMPLE = [
  'club',
  'dagger',
  'dart',
  'greatclub',
  'handaxe',
  'javelin',
  'lightCrossbow',
  'lightHammer',
  'mace',
  'quarterstaff',
  'shortbow',
  'sickle',
  'sling',
  'spear',
];
const MARTIAL = [
  'battleaxe',
  'blowgun',
  'flail',
  'glaive',
  'greataxe',
  'greatsword',
  'halberd',
  'handCrossbow',
  'heavyCrossbow',
  'lance',
  'longbow',
  'longsword',
  'maul',
  'morningstar',
  'musket',
  'pike',
  'pistol',
  'rapier',
  'scimitar',
  'shortsword',
  'trident',
  'warPick',
  'warhammer',
  'whip',
];

const MASTERY = {
  id: 'weapon-mastery',
  kind: 'proficiency',
  category: 'mastery',
  choose: { count: 2, from: { type: 'item', category: 'weapon', proficient: true } },
} as const;

/** The real class with the mastery choice first among its grants, as a mechanics row would put it. */
function withMastery(slug: string): FifthEditionEntity {
  const real = importedEntity('2024', `srd-2024:class/${slug}`);
  return fifthEditionEntitySchema.parse({ ...real, grants: [MASTERY, ...(real.grants ?? [])] });
}
const paladin = withMastery('paladin');
const wizard = withMastery('wizard');
const { index } = importedIndex('2024', { [paladin.id]: paladin, [wizard.id]: wizard });

const trained = fifthEditionEntitySchema.parse({
  id: 'character:feat/trained',
  type: 'feat',
  ruleset: 'any',
  name: { en: 'Trained' },
  source: { pack: 'character' },
  grants: [{ id: 'blade', kind: 'proficiency', category: 'weapon', fixed: ['longsword'] }],
});

/** Golden B as a level 1 character of `slug`, with these picks and entities, on the real packs. */
function computed(
  slug: string,
  picks: string[] = [],
  extra: FifthEditionEntity[] = [],
): Computed<FifthEditionEntity> {
  const part = `srd-2024:class/${slug}#weapon-mastery`;
  const opened = openFifthEditionCharacter({
    ...goldenB,
    choices: { ...goldenB.choices, ...(picks.length > 0 && { [part]: picks }) },
    localEntities: extra,
    systemData: {
      ...goldenB.systemData,
      classes: [{ id: `srd-2024:class/${slug}`, level: 1, hp: ['max'] }],
      feats: extra.map(({ id }) => ({ id })),
    },
  });
  if (!opened.ok) throw new Error(opened.message);
  return compute(opened.value, index, fifthEditionModule);
}

const masteryOptions = (result: Computed<FifthEditionEntity>, slug: string) =>
  result.pendingChoices.find((choice) => choice.part === `srd-2024:class/${slug}#weapon-mastery`)
    ?.options;

describe('CONT-64 a weapon mastery choice offers the weapons the character is proficient with', () => {
  it('starts from the real classes: the paladin has simple and martial, the wizard simple', () => {
    const weapons = (entity: FifthEditionEntity) =>
      entity.grants?.find((grant) => grant.id === 'weapons');
    expect(weapons(paladin)).toMatchObject({ category: 'weapon', fixed: ['simple', 'martial'] });
    expect(weapons(wizard)).toMatchObject({ category: 'weapon', fixed: ['simple'] });
  });

  it('offers the paladin all 38 weapons: 14 simple and 24 martial', () => {
    const options = masteryOptions(computed('paladin'), 'paladin');
    expect(options).toHaveLength(38);
    expect([...(options ?? [])].sort()).toEqual([...SIMPLE, ...MARTIAL].sort());
  });

  it('offers the wizard only the 14 simple weapons', () => {
    const options = masteryOptions(computed('wizard'), 'wizard');
    expect([...(options ?? [])].sort()).toEqual([...SIMPLE].sort());
  });

  it("counts a weapon's own key: the wizard trained with the longsword has 15", () => {
    const options = masteryOptions(computed('wizard', [], [trained]), 'wizard');
    expect([...(options ?? [])].sort()).toEqual([...SIMPLE, 'longsword'].sort());
  });

  it('warns of a pick the character is not proficient with, and uses it', () => {
    const result = computed('wizard', ['dagger', 'greatsword']);
    expect(
      result.warnings.filter((warning) => warning.code === 'notAnOption').map((w) => w.message),
    ).toEqual([
      '"greatsword" is not among the options of "srd-2024:class/wizard#weapon-mastery"; it is used.',
    ]);
    expect(
      result.proficiencies.filter(({ category }) => category === 'mastery').map(({ key }) => key),
    ).toEqual(['dagger', 'greatsword']);
  });
});
