// SHEET-48, CONT-146: the switch of a toggled effect (`state.toggles`) as one change with its Undo
// toast: in the Features tab, and on the Conditions card for a condition's own switch.
// CONT-215: a switch that spends a resource is refused with its reason shown under it when too few
// uses are left; one that lasts a time shows when it ends.
import { setToggle } from '@grimoire/engine';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { perform } from './changes';
import { useSheet } from './SheetContext';
import { SwitchRow } from './SwitchRow';

export function ToggleSwitch({ part, label, on }: { part: string; label: string; on: boolean }) {
  const { t } = useTranslation('features');
  const { character, computed } = useSheet();
  const [refused, setRefused] = useState(false);
  const end = on
    ? Object.entries(character.state.toggleEnds ?? {}).find(([each]) => each === part)?.[1]
    : undefined;
  const flip = (next: boolean) => {
    setRefused(false);
    perform(character, (stamp) => setToggle(character, computed, { part, on: next }, stamp))
      .then((result) => {
        if (!result.ok && 'code' in result && result.code === 'notEnough') setRefused(true);
      })
      .catch((error: unknown) => console.error(error));
  };
  return (
    <div>
      <SwitchRow label={label} on={on} onChange={flip} />
      {end !== undefined && (
        <p className="text-13 text-muted">
          {t('switch.ends', { time: new Date(end).toLocaleTimeString([], { timeStyle: 'short' }) })}
        </p>
      )}
      {refused && (
        <p role="alert" className="text-13 text-muted">
          {t('switch.noUses')}
        </p>
      )}
    </div>
  );
}
