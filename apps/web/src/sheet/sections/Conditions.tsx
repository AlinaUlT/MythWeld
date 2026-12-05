// SHEET-42: the conditions on the character (Main and Combat tabs, board V3-Sheet: "No conditions"
// and "Add"): a chip for each condition it has, with its level when it has levels. A chip opens its
// panel (description, level, "Remove"); "Add" opens the list to add one from. A condition another
// entry gives has a chip too, and says what gives it; a stored one no pack holds says "Missing".
// CONT-145: under the chips, what the conditions do to attacks made against the character (the
// advantage or disadvantage they give and the critical hit within 5 feet), one tappable line each
// with its breakdown, and nothing while no condition does either.
// CONT-146: a condition's own switch (Prone's "the attacker is within 5 feet") sits under the chips,
// where the person sets it, with the condition's name above it.
// Exhaustion at its highest level is death in both editions and gives no number: the chip says so.
import { finderOf } from '@grimoire/engine';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Part } from '../../theme/Part';
import { nameIn } from '../names';
import { AddConditionPanel, ConditionPanel } from '../panels/ConditionPanels';
import { useSheet } from '../SheetContext';
import { numberAt } from '../SheetNumber';
import { ToggleSwitch } from '../ToggleSwitch';

export function Conditions() {
  const { t } = useTranslation('conditions');
  const { character, content, computed, system, breakdown } = useSheet();
  const [open, setOpen] = useState<{ kind: 'add' } | { kind: 'one'; id: string } | undefined>();
  const find = finderOf(character, content.index);
  const { had, missing } = system.conditions(character, computed, find);
  const close = () => setOpen(undefined);
  const against = system.against(computed);
  const mode = against === undefined ? 0 : (numberAt(computed, against.mode) ?? 0);
  const crit = against === undefined ? 0 : (numberAt(computed, against.crit) ?? 0);
  const lines =
    against === undefined
      ? []
      : [
          ...(mode === 0
            ? []
            : [
                {
                  path: against.mode,
                  text: t(mode > 0 ? 'againstAdvantage' : 'againstDisadvantage'),
                },
              ]),
          ...(crit > 0 ? [{ path: against.crit, text: t('againstCrit') }] : []),
        ];
  const switches = had.flatMap((one) =>
    one.toggles.map((toggle) => ({
      ...toggle,
      condition: one.id,
      on:
        Object.entries(character.state.toggles).find(([part]) => part === toggle.part)?.[1] ??
        toggle.default,
    })),
  );
  const chip = 'flex min-h-control items-center px-3 text-14 font-semibold';
  return (
    <Part
      as="section"
      name="card"
      fill="card"
      className="flex flex-col gap-2 p-4"
      aria-label={t('title')}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-heading text-18 font-bold">{t('title')}</h2>
        <button
          type="button"
          onClick={() => setOpen({ kind: 'add' })}
          className="flex min-h-control items-center rounded-button border border-strong px-4 text-15 font-semibold"
        >
          {t('add')}
        </button>
      </div>
      {had.length === 0 && missing.length === 0 ? (
        <p className="text-15 text-muted">{t('none')}</p>
      ) : (
        <ul className="flex flex-wrap gap-1.5" data-testid="conditions">
          {had.map((one) => {
            const found = find(one.id);
            const name = found === undefined ? one.id : nameIn(found.name);
            const text = one.fatal
              ? t('chipDeath', { name })
              : one.withheld
                ? t('chipNoEffect', { name })
                : one.max > 1
                  ? t('chipLevel', { name, level: one.level })
                  : name;
            return (
              <li key={one.id} data-condition={one.id}>
                <Part
                  as="button"
                  type="button"
                  name="chip"
                  onClick={() => setOpen({ kind: 'one', id: one.id })}
                  className={`${chip} ${one.stored ? 'bg-strong text-on-strong' : 'bg-soft'}`}
                >
                  {text}
                </Part>
              </li>
            );
          })}
          {missing.map((id) => (
            <li key={id} data-condition={id}>
              <Part
                as="button"
                type="button"
                name="chip"
                onClick={() => setOpen({ kind: 'one', id })}
                className={`${chip} bg-warn-bg text-warn-text`}
              >
                {t('missing', { id })}
              </Part>
            </li>
          ))}
        </ul>
      )}
      {switches.length > 0 && (
        <ul className="flex flex-col" data-testid="condition-switches">
          {switches.map((each) => (
            <li key={each.part} data-condition={each.condition}>
              <ToggleSwitch part={each.part} label={nameIn(each.label)} on={each.on} />
            </li>
          ))}
        </ul>
      )}
      {lines.length > 0 && (
        <ul className="flex flex-col gap-1" data-testid="against">
          {lines.map((line) => (
            <li key={line.path}>
              <button
                type="button"
                data-path={line.path}
                onClick={() => breakdown(line.path, 'plain')}
                className="flex min-h-control w-full items-center text-left text-14 font-semibold"
              >
                {line.text}
              </button>
            </li>
          ))}
        </ul>
      )}
      {open?.kind === 'add' && <AddConditionPanel onClose={close} />}
      {open?.kind === 'one' && <ConditionPanel id={open.id} onClose={close} />}
    </Part>
  );
}
