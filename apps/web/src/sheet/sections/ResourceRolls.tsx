// CONT-171: the rolls a resource's grants ask for. A recovery that is a roll ("1d6 + 4 at dawn") is
// rolled here or entered as the total the person rolled at the table; the die that is rolled when
// the last use goes ("roll a d20, on a 1 the staff is destroyed") is rolled here too. The rules are
// the engine's (`regainByRoll`, `regainByDepletion`); this file only rolls and shows.
import {
  depletionOf,
  depletionOutcome,
  markDepleted,
  parseRoll,
  recoveryOf,
  regainByDepletion,
  regainByRoll,
} from '@grimoire/engine';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { logRoll } from '../../db/rollLog';
import { panelDie, rollWith } from '../../shared/dice';
import { Part } from '../../theme/Part';
import { perform } from '../changes';
import { useSheet } from '../SheetContext';

/** The lowest and highest total of a `badRoll` refusal. */
function bounds(result: object) {
  const { min, max } = result as { min?: number; max?: number };
  return { min, max };
}

const button = 'flex h-control items-center px-4 text-14 font-semibold';

/** Rolls `text` as `label`, logs the roll, and gives its total; `undefined` for a formula that does not parse. */
function useRoller() {
  const { character, computed } = useSheet();
  return async (text: string, label: string) => {
    const parsed = parseRoll(text);
    if (!parsed.ok) return undefined;
    const made = rollWith({
      formula: parsed.formula,
      read: (path) => (Object.hasOwn(computed.values, path) ? computed.values[path] : undefined),
      die: panelDie(),
      roller: { actorId: character.id, name: character.name },
      id: crypto.randomUUID(),
      now: new Date(),
      label,
    });
    const logged = await logRoll(made.record);
    if (!logged.ok) console.error(logged.message);
    return Math.trunc(made.record.total);
  };
}

/** The dawn (or other event's) roll of a resource: a button that rolls it, and a field for a total rolled elsewhere. */
export function RecoveryRoll({
  resource,
  name,
  spent,
}: {
  resource: string;
  name: string;
  spent: number;
}) {
  const { t } = useTranslation('features');
  const { character, computed } = useSheet();
  const [typed, setTyped] = useState('');
  const [said, setSaid] = useState<string>();
  const rolls = recoveryOf(computed, resource).flatMap((part) =>
    part.amount !== 'all' && part.roll !== undefined ? [{ on: part.on, roll: part.roll }] : [],
  );
  const roll = useRoller();
  if (rolls.length === 0) return null;
  const regain = async (on: string, total: number) => {
    const result = await perform(character, (stamp) =>
      regainByRoll(character, computed, { key: resource, on, roll: total }, stamp),
    );
    setSaid(
      result.ok
        ? t('rollRegained', { total })
        : result.code === 'badRoll'
          ? t('rollBad', bounds(result))
          : t('rollNone'),
    );
  };
  return (
    <div className="flex flex-col gap-2" data-testid="recovery-roll">
      {rolls.map((part) => {
        const event = part.on;
        return (
          <div key={event} className="flex flex-wrap items-center gap-3">
            <Part
              as="button"
              type="button"
              name="button-secondary"
              data-roll-on={event}
              onClick={() => {
                roll(part.roll, t('rollLabel', { name }))
                  .then((total) => (total === undefined ? undefined : regain(event, total)))
                  .catch((error: unknown) => console.error(error));
              }}
              className={button}
            >
              {t('rollButton', { roll: part.roll })}
            </Part>
            <label className="flex items-center gap-2 text-14">
              {t('rollTyped')}
              <input
                type="number"
                min={0}
                value={typed}
                data-testid="recovery-total"
                onChange={(each) => setTyped(each.target.value)}
                className="h-control w-20 px-2 text-14"
              />
            </label>
            <Part
              as="button"
              type="button"
              name="button-secondary"
              data-total-on={event}
              disabled={typed === ''}
              onClick={() => {
                regain(event, Number(typed)).catch((error: unknown) => console.error(error));
                setTyped('');
              }}
              className={button}
            >
              {t('rollUseTotal')}
            </Part>
          </div>
        );
      })}
      {said !== undefined && (
        <span className="text-14" role="status" data-testid="recovery-said">
          {said}
        </span>
      )}
      {spent === 0 && <span className="text-12 text-muted">{t('rollNothingSpent')}</span>}
    </div>
  );
}

/** The die rolled when the last use is gone: its button, and what the roll did. */
export function DepletionRoll({ resource, name }: { resource: string; name: string }) {
  const { t } = useTranslation('features');
  const { character, computed } = useSheet();
  const [said, setSaid] = useState<string>();
  const depletion = depletionOf(computed, resource);
  const roll = useRoller();
  if (depletion === undefined) return null;
  // CONT-206: a rolled end is remembered, so the die is not offered again until a use is back.
  const ended = character.state.depleted?.[resource];
  if (ended !== undefined) {
    return (
      <span className="text-14" role="status" data-testid="depletion-ended">
        {t(`depletion.ended.${ended}`, { name })}
      </span>
    );
  }
  const run = async () => {
    const face = await roll(`1d${depletion.die}`, t('depletionLabel', { name }));
    if (face === undefined) return;
    const outcome = depletionOutcome(depletion, face);
    if (outcome === undefined) {
      setSaid(t('depletionNothing', { face }));
      return;
    }
    if (outcome.effect !== 'regain' || outcome.regain === undefined) {
      await perform(character, (stamp) =>
        markDepleted(character, computed, { key: resource, face }, stamp),
      );
      setSaid(t(`depletion.${outcome.effect}`, { face, name }));
      return;
    }
    const total = await roll(outcome.regain, t('depletionRegainLabel', { name }));
    if (total === undefined) return;
    const result = await perform(character, (stamp) =>
      regainByDepletion(character, computed, { key: resource, face, roll: total }, stamp),
    );
    setSaid(result.ok ? t('depletion.regain', { face, total }) : t('rollNone'));
  };
  return (
    <div className="flex flex-wrap items-center gap-3" data-testid="depletion-roll">
      <Part
        as="button"
        type="button"
        name="button-secondary"
        data-depletion={resource}
        onClick={() => {
          run().catch((error: unknown) => console.error(error));
        }}
        className={button}
      >
        {t('depletionButton', { die: depletion.die })}
      </Part>
      {said !== undefined && (
        <span className="text-14" role="status" data-testid="depletion-said">
          {said}
        </span>
      )}
    </div>
  );
}
