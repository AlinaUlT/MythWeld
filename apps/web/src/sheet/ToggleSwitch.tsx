// SHEET-48, CONT-146: the switch of a toggled effect (`state.toggles`) as one change with its Undo
// toast: in the Features tab, and on the Conditions card for a condition's own switch.
import { setToggle } from '@grimoire/engine';
import { perform } from './changes';
import { useSheet } from './SheetContext';
import { SwitchRow } from './SwitchRow';

export function ToggleSwitch({ part, label, on }: { part: string; label: string; on: boolean }) {
  const { character, computed } = useSheet();
  const flip = (next: boolean) =>
    perform(character, (stamp) => setToggle(character, computed, { part, on: next }, stamp)).catch(
      (error: unknown) => console.error(error),
    );
  return <SwitchRow label={label} on={on} onChange={flip} />;
}
