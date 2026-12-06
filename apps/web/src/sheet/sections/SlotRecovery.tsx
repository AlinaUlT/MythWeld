// CONT-223: after a Short Rest the person picks spent spell slots to give back, their levels added
// together no more than the grant's budget (SRD 5.2.1's Natural Recovery and Arcane Recovery). The
// rules are the module's (`slotRecoveriesOf`, `recoverSlots`); this draws one stepper for each
// spent level and the button that runs the action. Whether a Short Rest was taken is the person's
// to say.
import { Minus, Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Part } from '../../theme/Part';
import { perform } from '../changes';
import { useSheet } from '../SheetContext';

export function SlotRecovery({ resource }: { resource: string }) {
  const { t } = useTranslation('features');
  const { character, content, computed, system } = useSheet();
  const [chosen, setChosen] = useState<Readonly<Record<number, number>>>({});
  const offer = system
    .slotRecoveriesOf(character, computed)
    .find((each) => each.resource === resource);
  if (offer === undefined || !offer.ready || offer.slots.length === 0) return null;
  const total = offer.slots.reduce((sum, { level }) => sum + level * (chosen[level] ?? 0), 0);
  const over = total > offer.budget;
  const step = (level: number, by: number, most: number) =>
    setChosen({ ...chosen, [level]: Math.min(most, Math.max(0, (chosen[level] ?? 0) + by)) });
  const stepper = 'flex size-control items-center justify-center';
  return (
    <div className="flex flex-col gap-2" data-testid="slot-recovery">
      <span className="text-12 text-muted">
        {t('slotRecovery.title', { budget: offer.budget, max: offer.maxLevel })}
      </span>
      {offer.slots.map(({ level, spent }) => (
        <div key={level} className="flex items-center gap-2 text-14" data-level={level}>
          <span className="flex-1">{t('slotRecovery.level', { level, spent })}</span>
          <Part
            as="button"
            type="button"
            name="button-secondary"
            aria-label={t('slotRecovery.less', { level })}
            disabled={(chosen[level] ?? 0) === 0}
            onClick={() => step(level, -1, spent)}
            className={stepper}
          >
            <Minus aria-hidden className="size-4" />
          </Part>
          <span className="w-6 text-center" data-testid={`recover-${level}`}>
            {chosen[level] ?? 0}
          </span>
          <Part
            as="button"
            type="button"
            name="button-secondary"
            aria-label={t('slotRecovery.more', { level })}
            disabled={(chosen[level] ?? 0) >= spent}
            onClick={() => step(level, 1, spent)}
            className={stepper}
          >
            <Plus aria-hidden className="size-4" />
          </Part>
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-3">
        <Part
          as="button"
          type="button"
          name="button-secondary"
          disabled={total === 0 || over}
          data-testid="recover-slots"
          onClick={() =>
            perform(character, (stamp) =>
              system.recoverSlots(
                character,
                content.index,
                {
                  resource,
                  slots: Object.fromEntries(
                    Object.entries(chosen).map(([level, count]) => [level, count]),
                  ),
                },
                stamp,
              ),
            )
              .then((result) => {
                if (result.ok) setChosen({});
              })
              .catch((error: unknown) => console.error(error))
          }
          className="flex h-control items-center px-3 text-13 font-semibold"
        >
          {t('slotRecovery.button', { total, budget: offer.budget })}
        </Part>
        {over && (
          <span className="text-12" role="status" data-testid="recover-over">
            {t('slotRecovery.over', { budget: offer.budget })}
          </span>
        )}
      </div>
    </div>
  );
}
