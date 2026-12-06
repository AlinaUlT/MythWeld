import type { ActionResult } from '@grimoire/engine';
import { changeTo, type EntityFinder, type LogStamp, type NamedEntity } from '@grimoire/engine';
import type { EntityPartId, L10n, LogChange } from '@grimoire/schema';
import { settled, TOGGLES_PATH, type Unchanged } from './actions';
import type { FifthEditionCharacter } from './character';
import type { FifthEditionEntity } from './entity-types';

// CONT-179: a drunk potion's effect lasts one hour (both SRDs). The item's effects are toggled, as
// a spell's are (ADR 021): the switch is `<item id>#<effect id>` in `state.toggles`, off until the
// person says the potion is drunk. A carried item whose switch is on is had, so its effects apply;
// a potion that is not drunk gives nothing. Any rest lasts at least an hour (SRD 5.1 and SRD 5.2.1
// short rest), so a short or a long rest switches it off; the person can also end it by hand.

/** The inventory's item ids, each once. */
function carriedIds(character: FifthEditionCharacter): string[] {
  return [...new Set(character.systemData.inventory.flatMap(({ itemId }) => itemId ?? []))];
}

/** An item's toggled effects: the part of each switch, its label, and what it shows while unset. */
function switchesOf(entity: FifthEditionEntity) {
  return (entity.effects ?? []).flatMap(({ id, toggle }) =>
    toggle === undefined
      ? []
      : [
          {
            part: `${entity.id}#${id}` as EntityPartId,
            label: toggle.label,
            unset: toggle.default,
          },
        ],
  );
}

/** An item that is carried and has a toggled effect, each once, with its switches. */
function switchable(character: FifthEditionCharacter, find: EntityFinder<FifthEditionEntity>) {
  return carriedIds(character).flatMap((id) => {
    const entity = find(id);
    if (entity?.type !== 'item') return [];
    const switches = switchesOf(entity);
    return switches.length === 0 ? [] : [{ entity, switches }];
  });
}

/**
 * The carried items that have a toggled effect whose switch is on: they are had. An item that is
 * equipped is named by `equipmentOf` already, so it is not named twice.
 */
export function switchedItems(
  character: FifthEditionCharacter,
  find: EntityFinder<FifthEditionEntity>,
): NamedEntity[] {
  const { toggles } = character.state;
  const worn = new Set(
    character.systemData.inventory.flatMap(({ itemId, equipped }) =>
      equipped ? (itemId ?? []) : [],
    ),
  );
  return switchable(character, find).flatMap(({ entity, switches }) =>
    !worn.has(entity.id) && switches.some(({ part, unset }) => toggles[part] ?? unset)
      ? [{ id: entity.id }]
      : [],
  );
}

/** A carried item with switches, and what each shows now, for the Gear tab. */
export interface ItemSwitch {
  /** The item's id. */
  id: string;
  part: EntityPartId;
  label: L10n;
  on: boolean;
}

/** Every switch of every carried item, with its state (its stored value, else its default). */
export function itemSwitches(
  character: FifthEditionCharacter,
  find: EntityFinder<FifthEditionEntity>,
): ItemSwitch[] {
  const { toggles } = character.state;
  return switchable(character, find).flatMap(({ entity, switches }) =>
    switches.map(({ part, label, unset }) => ({
      id: entity.id,
      part,
      label,
      on: toggles[part] ?? unset,
    })),
  );
}

/** The changes that switch off every switch of a carried item that shows on. */
export function itemSwitchesOffAtRest(
  character: FifthEditionCharacter,
  find: EntityFinder<FifthEditionEntity>,
): LogChange[] {
  return itemSwitches(character, find)
    .filter(({ on }) => on)
    .map(({ part }) => changeTo(character, [...TOGGLES_PATH, part], false));
}

/** A switch the character does not have. */
export interface NoItemSwitch {
  code: 'noItemSwitch';
  part: string;
  message: string;
}

/**
 * Switches the item switch `part` on or off, as one entry. Refused as `noItemSwitch` when no
 * carried item has it, and as `unchanged` when it already shows so.
 */
export function setItemSwitch(
  character: FifthEditionCharacter,
  find: EntityFinder<FifthEditionEntity>,
  ask: { part: string; on: boolean },
  stamp: LogStamp,
): ActionResult<FifthEditionCharacter, NoItemSwitch | Unchanged> {
  const found = itemSwitches(character, find).find(({ part }) => part === ask.part);
  if (found === undefined) {
    const message = `"${ask.part}" is not a switch of an item the character carries.`;
    return { ok: false, code: 'noItemSwitch', part: ask.part, message };
  }
  return settled<NoItemSwitch>(
    character,
    stamp,
    {
      action: 'setToggle',
      subject: ask.part,
      label: found.label,
      changes: [changeTo(character, [...TOGGLES_PATH, ask.part], ask.on)],
    },
    `"${ask.part}" is already ${ask.on ? 'on' : 'off'}.`,
  );
}
