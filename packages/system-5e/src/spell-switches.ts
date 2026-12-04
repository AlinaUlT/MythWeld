import { changeTo, type EntityFinder, type NamedEntity } from '@grimoire/engine';
import type { EntityPartId, L10n, LogChange } from '@grimoire/schema';
import { TOGGLES_PATH } from './actions';
import type { FifthEditionCharacter } from './character';
import type { FifthEditionEntity } from './entity-types';

// CONT-123 (ADR 021 item 1): a spell the character knows or has prepared is named, so it is had
// and its effects and grants apply, only while the switch of one of its toggled effects is on. The
// switch is the effect's part, `<spell id>#<effect id>`, in `state.toggles`: the one the Features
// tab keeps (`sheet-features.ts`). With no switch on, the spell is known and not had, as before.

/** The spells of every class and subclass list, known or prepared, each once. */
function listedSpells(character: FifthEditionCharacter): string[] {
  const ids = new Set<string>();
  for (const { known = [], prepared = [] } of Object.values(character.systemData.spells)) {
    for (const id of [...known, ...prepared]) ids.add(id);
  }
  return [...ids];
}

/** The listed spells that have a toggled effect whose switch is on (its default when unset). */
export function switchedSpells(
  character: FifthEditionCharacter,
  find: EntityFinder<FifthEditionEntity>,
): NamedEntity[] {
  const { toggles } = character.state;
  return listedSpells(character).flatMap((id) => {
    const entity = find(id);
    if (entity?.type !== 'spell') return [];
    const on = (entity.effects ?? []).some(({ id: effect, toggle }) => {
      const part: EntityPartId = `${entity.id}#${effect}`;
      return toggle !== undefined && (toggles[part] ?? toggle.default);
    });
    return on ? [{ id }] : [];
  });
}

/** The toggled effects of a spell: the part of each switch, and what it shows while unset. */
function switchesOf(entity: FifthEditionEntity): { part: EntityPartId; unset: boolean }[] {
  return (entity.effects ?? []).flatMap(({ id, toggle }) =>
    toggle === undefined
      ? []
      : [{ part: `${entity.id}#${id}` as EntityPartId, unset: toggle.default }],
  );
}

/**
 * CONT-124 (ADR 021 item 2): the changes that switch on every toggled effect of `spell`. A switch
 * already stored on changes nothing; an unset one is written, whatever its default, so the end of
 * the concentration finds it.
 */
export function spellSwitchesOn(
  character: FifthEditionCharacter,
  spell: FifthEditionEntity,
): LogChange[] {
  const { toggles } = character.state;
  return switchesOf(spell)
    .filter(({ part }) => toggles[part] !== true)
    .map(({ part }) => changeTo(character, [...TOGGLES_PATH, part], true));
}

/**
 * CONT-124 (ADR 021 item 3): the changes that switch off every switch of every spell the character
 * lists that shows on: stored on, or unset with its default on. A long rest makes them.
 */
export function spellSwitchesOffAtRest(
  character: FifthEditionCharacter,
  find: EntityFinder<FifthEditionEntity>,
): LogChange[] {
  const { toggles } = character.state;
  return listedSpells(character).flatMap((id) => {
    const entity = find(id);
    if (entity?.type !== 'spell') return [];
    return switchesOf(entity)
      .filter(({ part, unset }) => toggles[part] ?? unset)
      .map(({ part }) => changeTo(character, [...TOGGLES_PATH, part], false));
  });
}

/** CONT-124: a spell whose switch is on, and the switches that are, for the sheet's "Active". */
export interface ActiveSpell {
  id: string;
  /** Each toggled effect of the spell that shows on: its part and its label. */
  switches: { part: EntityPartId; label: L10n }[];
}

/** The listed spells with a switch on (ADR 021 item 3), each with its switches that are on. */
export function activeSpells(
  character: FifthEditionCharacter,
  find: EntityFinder<FifthEditionEntity>,
): ActiveSpell[] {
  const { toggles } = character.state;
  return listedSpells(character).flatMap((id) => {
    const entity = find(id);
    if (entity?.type !== 'spell') return [];
    const switches = (entity.effects ?? []).flatMap(({ id: effect, toggle }) => {
      const part = `${entity.id}#${effect}` as EntityPartId;
      return toggle !== undefined && (toggles[part] ?? toggle.default)
        ? [{ part, label: toggle.label }]
        : [];
    });
    return switches.length > 0 ? [{ id, switches }] : [];
  });
}
