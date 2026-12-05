// CONT-44: the part of a spell's window under its text that lists who can cast it in each ruleset
// (ADR 013 item 4): one line per class, named with its ruleset, "Wizard (2014)", "Wizard (2024)".
// A spell is one entry per ruleset (ADR 013 item 5), so the other ruleset's spell is the spell of
// the same key in another installed pack; the window's own ruleset comes first. A class the pack
// does not hold shows `Missing: <key>` (SPEC §8.2). CONT-125: after a ruleset's classes come the
// subclasses its spell lists (SRD 5.1's file does; SRD 5.2.1's does not), named the same way.
// Its text: the `libSpellCasters` namespace.
import { parseEntityId } from '@grimoire/schema';
import { useTranslation } from 'react-i18next';
import { type AppEntity, installedPacks } from '../../content/packs';
import { type Listed, nameOf } from '../list';

type Spell = Extract<AppEntity, { type: 'spell' }>;

/** An entry's key: its own, or the last part of its id (the mini-packs name none). */
export const keyOf = (entity: AppEntity) => entity.key ?? parseEntityId(entity.id)?.slug;

/** One line of the list. */
export interface Caster {
  readonly key: string;
  /** A class, or a subclass the spell lists (CONT-125). */
  readonly kind: 'class' | 'subclass';
  readonly ruleset: string;
  /** The class's name in its own pack; none when that pack has no such class. */
  readonly name: string | undefined;
}

/**
 * The classes that have `spell`, in each ruleset, and after them its subclasses. The spell's own
 * ruleset is first, the others in order; inside a ruleset the source's order is kept.
 */
export function castersOf(
  spell: Spell,
  packs: readonly { pack: { entities: readonly AppEntity[] } }[],
): Caster[] {
  const siblings = packs
    .flatMap(({ pack }) =>
      pack.entities.flatMap((entity) =>
        entity.type === 'spell' && keyOf(entity) === keyOf(spell)
          ? [{ spell: entity, entities: pack.entities }]
          : [],
      ),
    )
    .sort(
      (a, b) =>
        Number(b.spell.ruleset === spell.ruleset) - Number(a.spell.ruleset === spell.ruleset) ||
        a.spell.ruleset.localeCompare(b.spell.ruleset),
    );
  return siblings.flatMap(({ spell: each, entities }) => {
    const line = (kind: Caster['kind'], key: string): Caster => {
      const found = entities.find(
        (entity) =>
          entity.type === kind && keyOf(entity) === key && entity.ruleset === each.ruleset,
      );
      return {
        key,
        kind,
        ruleset: each.ruleset,
        name: found === undefined ? undefined : nameOf(found),
      };
    };
    return [
      ...each.classes.map((key) => line('class', key)),
      ...(each.subclasses ?? []).map((key) => line('subclass', key)),
    ];
  });
}

export function SpellCasters({
  entry,
  packs = installedPacks().packs,
}: {
  entry: Listed;
  packs?: readonly { pack: { entities: readonly AppEntity[] } }[];
}) {
  const { t } = useTranslation('libSpellCasters');
  if (entry.entity.type !== 'spell') return null;
  const casters = castersOf(entry.entity, packs);
  return (
    <section className="flex flex-col gap-2" aria-labelledby="spell-casters">
      <h3 id="spell-casters" className="font-heading text-18 font-bold">
        {t('title')}
      </h3>
      {casters.length === 0 ? (
        <p className="text-14 text-muted">{t('none')}</p>
      ) : (
        <ul className="flex flex-col gap-1" data-testid="spell-casters">
          {casters.map((caster) => (
            <li key={`${caster.ruleset}:${caster.kind}:${caster.key}`} className="text-15">
              {t(caster.kind === 'class' ? 'caster' : 'subcaster', {
                name: caster.name ?? t('missing', { id: caster.key }),
                ruleset: caster.ruleset,
              })}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
