// CONT-19: the roll dialog for a die an entry's text shows ("1d10"). It is SHEET-39's dialog for a
// roll with no character behind it: the formula, a Roll button, the dice and the total, with the
// roll logged for the dice page's history. "I roll myself" asks for the faces (SHEET-69).
import { parseRoll } from '@grimoire/engine';
import type { RollRecord } from '@grimoire/schema';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { logRoll } from '../../db/rollLog';
import { useSettings } from '../../settings/useSettings';
import { BottomSheet } from '../../shared/BottomSheet';
import { Faces } from '../../shared/DicePanel';
import { diceFields, panelDie, readNothing, rollWith, typedDie } from '../../shared/dice';
import { allFaces, TypedFaces, typedNumbers } from '../../shared/TypedFaces';
import { Part } from '../../theme/Part';

export function FormulaRoll({
  formula,
  label,
  onClose,
}: {
  formula: string;
  /** What the log calls the roll: the entry's name. */
  label: string;
  onClose: () => void;
}) {
  const { t } = useTranslation('roll');
  const { t: tEntry } = useTranslation('libEntry');
  const { t: tDice } = useTranslation('dice');
  const { rollMyself } = useSettings();
  const [rolled, setRolled] = useState<RollRecord>();
  const [typed, setTyped] = useState<string[]>([]);
  const parsed = parseRoll(formula);
  const fields = rollMyself && parsed.ok ? diceFields(parsed.formula) : [];
  const ready = parsed.ok && allFaces(fields, typed);

  const roll = () => {
    if (!parsed.ok || !ready) return;
    const made = rollWith({
      formula: parsed.formula,
      read: readNothing,
      die: rollMyself ? typedDie(typedNumbers(fields, typed)) : panelDie(),
      roller: { name: tDice('roller') },
      id: crypto.randomUUID(),
      now: new Date(),
      label: `${label}: ${formula}`,
    });
    setRolled(made.record);
    setTyped([]);
    logRoll(made.record).then(
      (logged) => {
        if (!logged.ok) console.error(logged.message);
      },
      (error: unknown) => console.error(error),
    );
  };

  return (
    <BottomSheet title={t('title')} onClose={onClose}>
      <div className="flex flex-col gap-4 pb-3">
        <p className="text-17 font-bold" data-testid="roll-formula">
          {t('formula', { formula, name: label })}
        </p>
        <TypedFaces fields={fields} typed={typed} onChange={setTyped} />
        {rolled !== undefined && (
          <Part
            name="card"
            fill="card"
            className="flex flex-col gap-3 p-4"
            aria-live="polite"
            data-testid="roll-result"
          >
            <Faces record={rolled} />
            <span className="flex items-end justify-end gap-3">
              <span className="sr-only">{t('total')}</span>
              <output data-testid="roll-total" className="text-48 leading-tight font-bold">
                {rolled.total}
              </output>
            </span>
          </Part>
        )}
        {!parsed.ok && <p className="text-13 text-warn-text">{tEntry('rollFailed')}</p>}
        <div className="flex gap-2">
          <Part
            as="button"
            type="button"
            name="button"
            fill="button"
            disabled={!ready}
            onClick={roll}
            className="flex h-control grow items-center justify-center text-16 font-semibold text-on-strong"
          >
            {t(rolled === undefined ? 'roll' : 'again')}
          </Part>
          <Part
            as="button"
            type="button"
            name="button-secondary"
            onClick={onClose}
            className="flex h-control items-center px-5 text-16 font-semibold"
          >
            {t('done')}
          </Part>
        </div>
      </div>
    </BottomSheet>
  );
}
