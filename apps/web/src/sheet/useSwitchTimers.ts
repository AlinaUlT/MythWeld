// CONT-215: turns off a switch whose time has run out (`toggle.lasts`). `compute()` never reads a
// clock, so the sheet does: when it opens, when the character changes, and when the next end
// comes. Each switch goes off as its own change with its Undo toast.
import { endedToggles, setToggle } from '@grimoire/engine';
import { useEffect } from 'react';
import { perform } from './changes';
import type { SheetValue } from './SheetContext';

/** The longest delay a timer takes; a later end is looked at again after it. */
const MOST_DELAY_MS = 2 ** 31 - 1;

export function useSwitchTimers({
  character,
  computed,
}: Pick<SheetValue, 'character' | 'computed'>) {
  useEffect(() => {
    const ends = Object.values(character.state.toggleEnds ?? {}).map((end) => Date.parse(end));
    const next = Math.min(...ends.filter((end) => !Number.isNaN(end)));
    if (!Number.isFinite(next)) return;
    const turnOff = () => {
      const [part] = endedToggles(character, new Date().toISOString());
      if (part === undefined) return;
      perform(character, (stamp) =>
        setToggle(character, computed, { part, on: false }, stamp),
      ).catch((error: unknown) => console.error(error));
    };
    if (next <= Date.now()) {
      turnOff();
      return;
    }
    const timer = setTimeout(turnOff, Math.min(next - Date.now(), MOST_DELAY_MS));
    return () => clearTimeout(timer);
  }, [character, computed]);
}
