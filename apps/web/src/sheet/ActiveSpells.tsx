// CONT-124 (ADR 021 item 3): the spells whose switch is on, each shown as "Active: <spell>" with
// its switch to turn it off by hand. A cast switches it on, a long rest or the end of its
// concentration switches it off; this is the hand's way. The Features tab shows them all in a card;
// the cast panel shows the one it is open on. A switch is one change with its Undo toast.
import { finderOf, setToggle } from '@grimoire/engine';
import { useTranslation } from 'react-i18next';
import { Part } from '../theme/Part';
import { perform } from './changes';
import { nameIn } from './names';
import { useSheet } from './SheetContext';
import { SwitchRow } from './SwitchRow';

function Rows({ only }: { only: string | undefined }) {
  const { t } = useTranslation('features');
  const { character, computed, content, system } = useSheet();
  const find = finderOf(character, content.index);
  const active = system
    .activeSpells(character, find)
    .filter(({ id }) => only === undefined || id === only);
  const off = (part: string) =>
    perform(character, (stamp) => setToggle(character, computed, { part, on: false }, stamp)).catch(
      (error: unknown) => console.error(error),
    );
  return active.map(({ id, switches }) => {
    const found = find(id);
    const name = found === undefined ? id : nameIn(found.name);
    return (
      <div key={id} className="flex flex-col" data-active-spell={id}>
        <p className="m-0 text-13 font-semibold text-muted">{t('active.spell', { name })}</p>
        {switches.map(({ part, label }) => (
          <SwitchRow key={part} label={nameIn(label)} on onChange={() => off(part)} />
        ))}
      </div>
    );
  });
}

/** The Features tab's card of every active spell; nothing when none is. */
export function ActiveSpellsCard() {
  const { t } = useTranslation('features');
  const { character, content, system } = useSheet();
  const find = finderOf(character, content.index);
  if (system.activeSpells(character, find).length === 0) return null;
  return (
    <Part
      as="section"
      name="card"
      fill="card"
      className="flex flex-col gap-1 px-4 py-3"
      aria-label={t('active.title')}
    >
      <h2 className="font-heading text-18 font-bold">{t('active.title')}</h2>
      <Rows only={undefined} />
    </Part>
  );
}

/** The cast panel's row: "Active: <spell>" with its switch, when that spell is on. */
export function ActiveSpellRow({ spell }: { spell: string }) {
  return <Rows only={spell} />;
}
