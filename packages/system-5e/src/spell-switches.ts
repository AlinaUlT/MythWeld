import type { EntityFinder, NamedEntity } from '@grimoire/engine';
import type { EntityPartId } from '@grimoire/schema';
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
