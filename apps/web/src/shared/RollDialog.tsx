// SHEET-39: the roll dialog (SPEC §7.2, BRIEF P5 sheet 1, board V3-Roll): tapping a number that
// rolls opens "Roll" over the sheet. It shows the formula, `d20 + 5 (Athletics)`, with the d20 of
// the roll's mode; the Advantage and Disadvantage switches; 2014's inspiration; the situational
// effects as chips; then a large result with its dice. Every roll goes to the roll log with the
// character as its roller (SHEET-37). Initiative interrupts a knock-out's short rest (SHEET-19);
// a spent inspiration is one change with its Undo toast. A weapon attack that rolled a critical hit
// offers its damage with the dice doubled. "Send to DM" waits for the table link (ADR 005 item 6).
import { type DieSource, diceOf, parseRoll } from '@grimoire/engine';
import type { TFunction } from 'i18next';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { logRoll } from '../db/rollLog';
import { useShownDice } from '../i18n/dice';
import { useSettings } from '../settings/useSettings';
import { breakdownOf, stepLabel, stepsAt } from '../sheet/breakdown';
import { perform } from '../sheet/changes';
import { nameIn } from '../sheet/names';
import {
  d20Text,
  damageDice,
  damageFormula,
  damageParts,
  damageText,
  failsOf,
  firstDice,
  flooringDie,
  hitRiders,
  hitSpentBy,
  joinDice,
  modeSources,
  NO_SWITCHES,
  type Rerolls,
  type RolledTest,
  type RollSwitches,
  rerollingDie,
  rollTestWith,
  signedDice,
  signsOf,
  situationalBonus,
  situationalDice,
  situationalFloor,
  situationalReroll,
  slotSpentBy,
  spendGroup,
  type TypedDamage,
  withReplaced,
  withSlotLeft,
  withTypedDamage,
} from '../sheet/roll';
import { useSheet } from '../sheet/SheetContext';
import { numberAt } from '../sheet/SheetNumber';
import { wordsOf } from '../sheet/sections/AboutList';
import type { DeathSaveOutcome } from '../systems';
import { Part } from '../theme/Part';
import { BottomSheet } from './BottomSheet';
import { BreakdownSheet } from './BreakdownSheet';
import { Faces } from './DicePanel';
import { diceFields, panelDie, readNothing, rollWith, typedDie } from './dice';
import { allFaces, TypedFaces, typedNumbers } from './TypedFaces';

/** What a death save did, or why it was not kept (SHEET-43). */
interface Saved {
  natural: number;
  outcome?: DeathSaveOutcome;
  refused?: string;
}

/** The sentence for a death save: the face's rule, then where it left the character. */
function savedText(saved: Saved, t: TFunction<'roll'>): string {
  const { natural, outcome, refused } = saved;
  if (outcome === undefined) {
    return refused === 'dead' || refused === 'notDying' || refused === 'stable'
      ? t(`deathRefused.${refused}`)
      : t('failed');
  }
  let kind: 'revived' | 'twoFailures' | 'failure' | 'success' = 'success';
  if (outcome.hp > 0) kind = 'revived';
  else if (natural === 1) kind = 'twoFailures';
  else if (outcome.failures > 0) kind = 'failure';
  const first = t(`deathResult.${kind}`);
  if (outcome.status === 'stable') return `${first} ${t('deathResult.stable')}`;
  if (outcome.status === 'dead') return `${first} ${t('deathResult.dead')}`;
  return first;
}

/** Stands for the DC inside the sentence a translation writes around it. */
const DC_MARK = '%DC%';

/** CONT-190: the sentence of a hit's save with its DC as a button that opens the DC's breakdown. */
function riderSaveParts(
  sentence: string,
  dc: number,
  path: string,
  open: (path: string) => void,
): ReactNode {
  const [before = '', after = ''] = sentence.split(DC_MARK);
  return (
    <>
      {before}
      <button
        type="button"
        data-path={path}
        onClick={() => open(path)}
        className="font-semibold underline"
      >
        {dc}
      </button>
      {after}
    </>
  );
}

export interface RollDialogProps {
  path: string;
  onClose: () => void;
  /** CONT-221: more `roll.*` targets whose situational effects this roll offers. */
  also?: readonly string[];
  /**
   * The die the roll uses. When none is given it is the platform's secure numbers, or, with "I roll
   * myself" on, the faces the person types (SHEET-69, SPEC §6.5).
   */
  die?: DieSource;
}

/** A number with its sign: `+4`, `-1`, `+0`. */
function signed(amount: number): string {
  return amount < 0 ? `-${Math.abs(amount)}` : `+${amount}`;
}

function Switch({
  label,
  hint,
  on,
  onChange,
}: {
  label: string;
  hint?: string;
  on: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <Part
      as="button"
      type="button"
      name="chip"
      aria-pressed={on}
      onClick={() => onChange(!on)}
      className={`flex min-h-control flex-col items-start justify-center px-3 text-left ${on ? 'bg-strong text-on-strong' : 'bg-soft text-text'}`}
    >
      <span className="text-14 font-semibold">{label}</span>
      {hint !== undefined && <span className="text-12 opacity-80">{hint}</span>}
    </Part>
  );
}

export function RollDialog({ path, onClose, also, die }: RollDialogProps) {
  const { t } = useTranslation('roll');
  const { t: tb } = useTranslation('breakdown');
  const shownDice = useShownDice();
  const { character, content, computed, system } = useSheet();
  const { rollMyself } = useSettings();
  const [on, setOn] = useState<RollSwitches>(NO_SWITCHES);
  const [rolled, setRolled] = useState<RolledTest>();
  const [damage, setDamage] = useState<{
    total: number;
    record: RolledTest['record'];
    rerolled: number[];
    /** CONT-164: the faces a floor counted as a higher one. */
    raised: number[];
    /** CONT-181: how much of the damage each damage type of the added dice is. */
    shares: TypedDamage[];
  }>();
  const [failed, setFailed] = useState(false);
  const [saved, setSaved] = useState<Saved>();
  const [d20Typed, setD20Typed] = useState<string[]>([]);
  const [damageTyped, setDamageTyped] = useState<string[]>([]);
  // CONT-190: the number inside the dialog whose breakdown is open over it.
  const [shownPath, setShownPath] = useState<string>();

  const test = system.rollTest(computed, path);
  if (test === undefined) {
    return (
      <BottomSheet title={t('title')} onClose={onClose}>
        <p className="py-2 text-15 text-muted">{t('doesNotRoll')}</p>
      </BottomSheet>
    );
  }

  // SHEET-83: an attack is named by its weapon, the others by their path.
  const name =
    test.kind === 'deathSave'
      ? t('deathSave')
      : test.name !== undefined
        ? nameIn(test.name)
        : breakdownOf(computed, system, path, tb).name;
  // CONT-151: an effect that spends a slot is offered while one of its level is left.
  const slotsLeft = system.spells(character, computed).slots;
  const offered = withSlotLeft(
    system.situational(
      computed,
      also === undefined ? test.targets : [...test.targets, ...also],
      test.bonusTargets,
      test.damage?.bonusTargets,
    ),
    slotsLeft,
  );
  /** CONT-151: the name of a damage type: its entity's, else its key in words. */
  const typeName = (key: string) => {
    const entry = computed.byKey.damageType?.[key];
    return entry === undefined ? wordsOf(key).toLowerCase() : nameIn(entry.name);
  };
  const riders = hitRiders(offered, on);
  /** CONT-152: the name of an ability or a condition: its entity's, else its key in words. */
  const keyName = (type: 'ability' | 'condition', key: string) => {
    const entry = computed.byKey[type]?.[key];
    return entry === undefined ? wordsOf(key) : nameIn(entry.name);
  };
  const extraD20 = situationalBonus(offered, on, 'd20');
  const extraDamage = situationalBonus(offered, on, 'damage');
  const d20Dice = situationalDice(offered, on, 'd20');
  const bonus = (test.bonus === undefined ? 0 : (numberAt(computed, test.bonus) ?? 0)) + extraD20;
  const mode = system.rollMode(signsOf(computed, test, offered, on));
  const { held, rules } = system.inspiration(character);
  const inspirationOffered = rules.use === 'advantage' && (held > 0 || on.inspiration);
  const sources = modeSources(computed, test);
  // CONT-145: a save or a check that fails on its own is told, not rolled.
  const failPath = failsOf(computed, test, on);
  const failSources = failPath === undefined ? [] : stepsAt(computed, failPath);
  const senses = (test.senseChecks ?? []).filter(
    ({ sense, path }) => (numberAt(computed, path) ?? 0) > 0 || on.needs.includes(sense),
  );
  const set = (next: Partial<RollSwitches>) => setOn((now) => ({ ...now, ...next }));
  const roller = { actorId: character.id, name: character.name };

  // "I roll myself": one field for each d20 of the mode, and for each damage die (SHEET-69).
  const typing = rollMyself && die === undefined;
  const d20Parsed = parseRoll(d20Text(system, mode, bonus, d20Dice));
  const d20Fields = typing && d20Parsed.ok ? diceFields(d20Parsed.formula) : [];
  const d20Ready = allFaces(d20Fields, d20Typed);
  const added = damageDice(offered, on);
  const damageRoll =
    test.damage === undefined
      ? undefined
      : damageFormula(
          system,
          damageText(
            joinDice(damageParts(test.damage.dice, added)),
            (numberAt(computed, test.damage.bonus) ?? 0) + extraDamage,
          ),
          rolled?.outcome === 'criticalHit',
        );
  const damageFields = typing && damageRoll !== undefined ? diceFields(damageRoll) : [];
  const damageReady = allFaces(damageFields, damageTyped);

  const roll = () => {
    if (!d20Ready) return;
    const made = rollTestWith({
      system,
      computed,
      test,
      name,
      mode,
      extra: extraD20,
      dice: d20Dice,
      die: die ?? (typing ? typedDie(typedNumbers(d20Fields, d20Typed)) : panelDie()),
      roller,
      id: crypto.randomUUID(),
      now: new Date(),
    });
    if (made === undefined) {
      setFailed(true);
      return;
    }
    setFailed(false);
    setRolled(made);
    setDamage(undefined);
    setD20Typed([]);
    setDamageTyped([]);
    logRoll(made.record).then(
      (logged) => {
        if (!logged.ok) console.error(logged.message);
      },
      (error: unknown) => console.error(error),
    );
    setSaved(undefined);
    // A death save is applied as the module says: the kept face and the total (SHEET-43).
    if (test.kind === 'deathSave' && made.face !== undefined) {
      const natural = made.face;
      const total = made.record.total;
      const held: { outcome?: DeathSaveOutcome } = {};
      perform(character, (stamp) => {
        const result = system.rollDeathSave(character, content.index, { natural, total }, stamp);
        if (result.ok) held.outcome = result.outcome;
        return result;
      }).then(
        (done) =>
          setSaved(
            done.ok && held.outcome !== undefined
              ? { natural, outcome: held.outcome }
              : { natural, refused: 'code' in done ? done.code : 'failed' },
          ),
        (error: unknown) => console.error(error),
      );
    }
    // A refusal is the usual answer (no knock-out is resting, or the character is dead): not shown.
    if (test.kind === 'init') {
      perform(character, (stamp) => system.rollInitiative(character, content.index, stamp)).catch(
        (error: unknown) => console.error(error),
      );
    }
    if (on.inspiration) {
      perform(character, (stamp) => system.spendInspiration(character, stamp)).catch(
        (error: unknown) => console.error(error),
      );
      set({ inspiration: false });
    }
  };

  const rollDamage = () => {
    if (test.damage === undefined || !damageReady) return;
    const formula = damageRoll;
    if (formula === undefined) {
      setFailed(true);
      return;
    }
    // CONT-150: the weapon's own dice are rolled again when a switched-on effect says so; a person
    // who rolls the dice themselves rolls again themselves.
    const rerolls: Rerolls = { faces: [], dice: [] };
    const base = die ?? (typing ? typedDie(typedNumbers(damageFields, damageTyped)) : panelDie());
    const weapon = parseRoll(test.damage.dice);
    const raised: Rerolls = { faces: [], dice: [] };
    const weaponDice = weapon.ok ? firstDice(formula, diceOf(weapon.formula).length) : 0;
    // CONT-164: a floor counts a low face as a higher one on the same dice; no die is rolled again.
    const flooring =
      typing || !weapon.ok
        ? base
        : flooringDie(base, situationalFloor(offered, on), weaponDice, raised);
    const rerolling =
      typing || !weapon.ok
        ? flooring
        : rerollingDie(flooring, situationalReroll(offered, on), weaponDice, rerolls);
    const made = rollWith({
      formula,
      read: readNothing,
      die: rerolling,
      roller,
      id: crypto.randomUUID(),
      now: new Date(),
      label: t('damage'),
      path: test.damage.path,
    });
    const replaced = withReplaced(made.record, {
      faces: [...rerolls.faces, ...raised.faces],
      dice: [...rerolls.dice, ...raised.dice],
    });
    // CONT-181: the dice of a damage type are listed by type, in the result and in the log.
    const termsOf = (dice: string[]) => {
      const parsed = damageFormula(system, joinDice(dice), rolled?.outcome === 'criticalHit');
      return parsed === undefined ? 0 : diceOf(parsed).length;
    };
    const plainTerms = termsOf(damageParts(test.damage.dice, { ...added, typed: [] }));
    const { record, shares } = withTypedDamage(
      replaced,
      plainTerms,
      added.typed.map((group) => ({
        type: group.type,
        terms: termsOf(group.dice),
        label: t('damageOfTypeLabel', { type: typeName(group.type) }),
      })),
    );
    setDamage({
      total: record.total,
      record,
      rerolled: rerolls.faces,
      raised: raised.faces,
      shares,
    });
    setDamageTyped([]);
    // CONT-151: a hit's added dice that spend a slot spend it with the damage roll, once.
    // CONT-225: Eldritch Smite spends a Pact slot and Lifedrinker a hit die, in the same entry.
    const spending = slotSpentBy(offered, on, slotsLeft);
    const hitSpent = hitSpentBy(offered, on);
    const dieSize = system.restDice(character, computed).find(({ left }) => left > 0)?.die;
    const hitFormula = dieSize === undefined ? undefined : parseRoll(`1d${dieSize}`);
    const healing =
      hitSpent.hitDie !== undefined && dieSize !== undefined && hitFormula?.ok === true
        ? rollWith({
            formula: hitFormula.formula,
            read: readNothing,
            die: panelDie(),
            roller,
            id: crypto.randomUUID(),
            now: new Date(),
            label: t('hitDieLabel', { die: `d${dieSize}` }),
          })
        : undefined;
    const slot =
      spending !== undefined
        ? spending.pact === true
          ? ('pact' as const)
          : { level: spending.level }
        : hitSpent.pact
          ? ('pact' as const)
          : undefined;
    if (slot !== undefined || (healing !== undefined && dieSize !== undefined)) {
      perform(character, (stamp) =>
        system.spendOnHit(
          character,
          content.index,
          {
            ...(slot !== undefined && { slot }),
            ...(healing !== undefined &&
              dieSize !== undefined && { hitDie: { die: dieSize, roll: healing.record.total } }),
          },
          stamp,
        ),
      ).catch((error: unknown) => console.error(error));
      if (healing !== undefined) {
        logRoll(healing.record).catch((error: unknown) => console.error(error));
      }
      set({
        situational: on.situational.filter(
          (part) => !offered.some((each) => each.part === part && spendGroup(each) !== undefined),
        ),
      });
    }
    logRoll(record).then(
      (logged) => {
        if (!logged.ok) console.error(logged.message);
      },
      (error: unknown) => console.error(error),
    );
  };

  return (
    <>
      <BottomSheet title={t('title')} onClose={onClose}>
        <div className="flex flex-col gap-4 pb-3">
          <p className="text-17 font-bold" data-testid="roll-formula">
            {t('formula', { formula: shownDice(d20Text(system, mode, bonus, d20Dice)), name })}
          </p>

          {failPath === undefined && (
            <>
              <div className="flex flex-wrap gap-2">
                <Switch
                  label={t('advantage')}
                  on={on.advantage}
                  onChange={(advantage) => set({ advantage })}
                />
                <Switch
                  label={t('disadvantage')}
                  on={on.disadvantage}
                  onChange={(disadvantage) => set({ disadvantage })}
                />
                {inspirationOffered && (
                  <Switch
                    label={t('inspiration')}
                    hint={t('inspirationHint')}
                    on={on.inspiration}
                    onChange={(inspiration) => set({ inspiration })}
                  />
                )}
              </div>
              <p className="text-13 text-muted" data-testid="roll-mode">
                {t(`mode.${mode === 1 ? 'advantage' : mode === -1 ? 'disadvantage' : 'normal'}`)}
              </p>
            </>
          )}

          {sources.length > 0 && (
            <section className="flex flex-col gap-1.5" aria-label={t('sources')}>
              <h3 className="text-12 font-semibold tracking-wide text-muted uppercase">
                {t('sources')}
              </h3>
              <ul className="flex flex-wrap gap-1.5">
                {sources.map((step, at) => (
                  // A test's sources are a fixed list, so a source's place is its key.
                  // biome-ignore lint/suspicious/noArrayIndexKey: the list never changes order.
                  <Part as="li" key={at} name="chip" className="bg-soft px-2.5 py-1 text-12">
                    {t(`source.${step.value > 0 ? 'advantage' : 'disadvantage'}`, {
                      label: stepLabel(computed, system, step, tb),
                    })}
                  </Part>
                ))}
              </ul>
            </section>
          )}

          {offered.length > 0 && (
            <section className="flex flex-col gap-1.5" aria-label={t('situational')}>
              <h3 className="text-12 font-semibold tracking-wide text-muted uppercase">
                {t('situational')}
              </h3>
              <div className="flex flex-wrap gap-2">
                {offered.map((each) => (
                  <Switch
                    key={each.part}
                    label={nameIn(each.label)}
                    hint={
                      'amount' in each
                        ? t(each.to === 'damage' ? 'bonusDamageHint' : 'bonusHint', {
                            situation: nameIn(each.situation),
                            amount: signed(each.amount),
                          })
                        : 'dice' in each
                          ? each.damageType !== undefined && each.to === 'damage'
                            ? t('diceTypedDamageHint', {
                                situation: nameIn(each.situation),
                                dice: signedDice(each.dice),
                                type: typeName(each.damageType),
                              })
                            : t(each.to === 'd20' ? 'diceD20Hint' : 'diceDamageHint', {
                                situation: nameIn(each.situation),
                                dice: signedDice(each.dice),
                              })
                          : 'reroll' in each
                            ? t('rerollHint', {
                                situation: nameIn(each.situation),
                                faces: each.reroll,
                              })
                            : 'floor' in each
                              ? t('floorHint', {
                                  situation: nameIn(each.situation),
                                  face: each.floor,
                                })
                              : nameIn(each.situation)
                    }
                    on={on.situational.includes(each.part)}
                    onChange={(next) => {
                      // CONT-151: one roll spends one slot, so a second slot's chip replaces the first.
                      const group = spendGroup(each);
                      const others =
                        group !== undefined
                          ? offered.flatMap((other) =>
                              spendGroup(other) === group ? [other.part] : [],
                            )
                          : [];
                      const kept = on.situational.filter(
                        (part) => part !== each.part && !(next && others.includes(part)),
                      );
                      set({ situational: next ? [...kept, each.part] : kept });
                    }}
                  />
                ))}
              </div>
            </section>
          )}

          {riders.length > 0 && (
            <section className="flex flex-col gap-1.5" aria-label={t('onHit')}>
              <h3 className="text-12 font-semibold tracking-wide text-muted uppercase">
                {t('onHit')}
              </h3>
              <ul
                className="m-0 flex list-none flex-col gap-1 p-0 text-13"
                data-testid="roll-on-hit"
              >
                {riders.map(({ part, label, onHit }) => (
                  <li key={part}>
                    <span className="font-semibold">{nameIn(label)}</span>
                    {onHit.save !== undefined && (
                      <>
                        {' '}
                        {riderSaveParts(
                          t('riderSave', {
                            ability: keyName('ability', onHit.save.ability),
                            dc: DC_MARK,
                          }),
                          onHit.save.dc,
                          onHit.save.path,
                          setShownPath,
                        )}
                      </>
                    )}
                    {onHit.condition !== undefined && (
                      <> {t('riderFail', { condition: keyName('condition', onHit.condition) })}</>
                    )}
                    {onHit.text !== undefined && <> {nameIn(onHit.text)}</>}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {senses.length > 0 && (
            <section className="flex flex-col gap-1.5" aria-label={t('needs')}>
              <h3 className="text-12 font-semibold tracking-wide text-muted uppercase">
                {t('needs')}
              </h3>
              <div className="flex flex-wrap gap-2">
                {senses.map(({ sense }) => (
                  <Switch
                    key={sense}
                    label={t(`needsSense.${sense}`, {
                      defaultValue: t('needsSenseOther', { sense }),
                    })}
                    hint={t('needsHint')}
                    on={on.needs.includes(sense)}
                    onChange={(next) =>
                      set({
                        needs: next
                          ? [...on.needs, sense]
                          : on.needs.filter((each) => each !== sense),
                      })
                    }
                  />
                ))}
              </div>
            </section>
          )}

          {failPath !== undefined && (
            <Part
              name="card"
              fill="card"
              className="flex flex-col gap-2 p-4"
              aria-live="polite"
              data-testid="roll-autofail"
            >
              <span className="text-20 font-bold">{t('autoFail')}</span>
              <ul className="flex flex-wrap gap-1.5">
                {failSources.map((step, at) => (
                  // The sources of a number are a fixed list, so a source's place is its key.
                  // biome-ignore lint/suspicious/noArrayIndexKey: the list never changes order.
                  <Part as="li" key={at} name="chip" className="bg-soft px-2.5 py-1 text-12">
                    {t('autoFailBecause', { label: stepLabel(computed, system, step, tb) })}
                  </Part>
                ))}
              </ul>
            </Part>
          )}

          <TypedFaces fields={d20Fields} typed={d20Typed} onChange={setD20Typed} />

          {failPath === undefined && rolled !== undefined && (
            <Part
              name="card"
              fill="card"
              className="flex flex-col gap-3 p-4"
              aria-live="polite"
              data-testid="roll-result"
            >
              <Faces record={rolled.record} />
              <span className="flex items-end justify-between gap-3">
                <span className="flex min-w-0 flex-col text-14 text-muted">
                  {rolled.face !== undefined && <span>{t('natural', { face: rolled.face })}</span>}
                  {rolled.outcome !== undefined && rolled.outcome !== 'byTotal' && (
                    <span className="font-semibold text-text" data-outcome={rolled.outcome}>
                      {t(`outcome.${rolled.outcome}`)}
                    </span>
                  )}
                </span>
                <span className="sr-only">{t('total')}</span>
                <output data-testid="roll-total" className="text-48 leading-tight font-bold">
                  {rolled.record.total}
                </output>
              </span>
            </Part>
          )}

          {saved !== undefined && (
            <p className="text-15 font-semibold" role="status" data-testid="death-outcome">
              {savedText(saved, t)}
            </p>
          )}

          {rolled !== undefined &&
            test.damage !== undefined &&
            rolled.outcome !== 'automaticMiss' && (
              <div className="flex flex-col gap-3">
                <TypedFaces fields={damageFields} typed={damageTyped} onChange={setDamageTyped} />
                <div className="flex items-center justify-between gap-3">
                  <Part
                    as="button"
                    type="button"
                    name="button-secondary"
                    disabled={!damageReady}
                    onClick={rollDamage}
                    className="flex h-control items-center px-4 text-15 font-semibold"
                  >
                    {t(rolled.outcome === 'criticalHit' ? 'rollCritical' : 'rollDamage')}
                  </Part>
                  {damage !== undefined && (
                    <span className="flex flex-col items-end">
                      <output data-testid="damage-total" className="text-24 font-bold">
                        {t('damageTotal', { total: damage.total })}
                      </output>
                      {damage.shares.map((share) => (
                        <span
                          key={share.type}
                          className="text-13 text-muted"
                          data-testid="damage-typed"
                        >
                          {t('damageOfType', { total: share.total, type: typeName(share.type) })}
                        </span>
                      ))}
                      {damage.raised.length > 0 && (
                        <span className="text-13 text-muted" data-testid="damage-raised">
                          {t('raised', { faces: damage.raised.join(', ') })}
                        </span>
                      )}
                      {damage.rerolled.length > 0 && (
                        <span className="text-13 text-muted" data-testid="damage-rerolled">
                          {t('rerolled', { faces: damage.rerolled.join(', ') })}
                        </span>
                      )}
                    </span>
                  )}
                </div>
              </div>
            )}

          {failed && <p className="text-13 text-warn-text">{t('failed')}</p>}

          <div className="flex gap-2">
            {failPath === undefined && (
              <Part
                as="button"
                type="button"
                name="button"
                fill="button"
                disabled={!d20Ready}
                onClick={roll}
                className="flex h-control grow items-center justify-center text-16 font-semibold text-on-strong"
              >
                {t(rolled === undefined ? 'roll' : 'again')}
              </Part>
            )}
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
      {shownPath !== undefined && (
        <BreakdownSheet path={shownPath} onClose={() => setShownPath(undefined)} />
      )}
    </>
  );
}
