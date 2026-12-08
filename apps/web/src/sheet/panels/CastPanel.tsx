// SHEET-47: the cast panel (ADR 010 item 10, ADR 011 item 2, board V3-Cast): a tap on a spell opens
// it. It shows the spell's summary and "See full description", what forbids a cast now (SHEET-17's
// `castWarnings`; the cast still happens), the dice at the slot picked (ENG-50), the slot to use,
// "Don't use a spell slot", then "Cast" and the damage or healing roll. A new concentration ends
// the one held only after the person confirms (SPEC §6.4). With "I roll myself" on, the damage and
// healing rolls count the faces the person types (SHEET-74, SPEC §6.5). The cast is the module's `castSpell`:
// run on a copy it says if it would be refused, and run for real it is one change with its "Undo".
import { finderOf, parseRoll, resourceUses } from '@grimoire/engine';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { descriptionOf } from '../../content/descriptions';
import { useOverlay } from '../../content/overlays';
import { logRoll } from '../../db/rollLog';
import { shownDice } from '../../i18n/dice';
import { useSettings } from '../../settings/useSettings';
import { BottomSheet } from '../../shared/BottomSheet';
import { DescriptionBody } from '../../shared/Description';
import { type DiceField, diceFields, panelDie, rollWith, typedDie } from '../../shared/dice';
import { optionName } from '../../shared/optionName';
import { allFaces, TypedFaces, typedNumbers } from '../../shared/TypedFaces';
import type { CastWarning, SpellDef } from '../../systems';
import { Part } from '../../theme/Part';
import { ActiveSpellRow } from '../ActiveSpells';
import { stepLabel } from '../breakdown';
import { perform, playerStamp } from '../changes';
import { nameIn } from '../names';
import { useSheet } from '../SheetContext';
import { SwitchRow } from '../SwitchRow';
import type { PanelProps } from './panel';

export interface CastPanelProps extends PanelProps {
  spell: string;
  /** The spell grant it is cast through, when the spell has uses of its own. */
  part: string | undefined;
}

const button =
  'flex min-h-control items-center justify-center px-4 font-semibold text-on-strong disabled:opacity-disabled';
const secondary = 'flex min-h-control items-center justify-center px-4 font-semibold';
const small = 'text-12 font-semibold tracking-wide text-muted uppercase';

export function CastPanel({ spell: id, part, onClose }: CastPanelProps) {
  const { t } = useTranslation('cast');
  const { character, content } = useSheet();
  const found = finderOf(character, content.index)(id);
  if (found === undefined || found.type !== 'spell') {
    return (
      <BottomSheet title={t('missingTitle')} onClose={onClose}>
        <p className="py-2 text-15 text-muted">{t('missing', { id })}</p>
      </BottomSheet>
    );
  }
  return <SpellCast spell={found} part={part} onClose={onClose} />;
}

function SpellCast({
  spell,
  part,
  onClose,
}: {
  spell: SpellDef;
  part: string | undefined;
  onClose: () => void;
}) {
  const { t, i18n } = useTranslation('cast');
  const { t: tb } = useTranslation('breakdown');
  const { character, content, computed, system } = useSheet();
  const { rollMyself } = useSettings();
  const [damageTyped, setDamageTyped] = useState<string[]>([]);
  const [laterTyped, setLaterTyped] = useState<string[]>([]);
  const [healingTyped, setHealingTyped] = useState<string[]>([]);
  const find = finderOf(character, content.index);
  const [slotKey, setSlotKey] = useState<string | undefined>(undefined);
  const [noSlot, setNoSlot] = useState(part !== undefined || spell.level === 0);
  // CONT-197: a feature that casts this spell with no slot by spending a use of its own resource.
  const [free, setFree] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [failed, setFailed] = useState<string | undefined>(undefined);
  const [rolled, setRolled] = useState<string | undefined>(undefined);
  const [pick, setPick] = useState<string | undefined>(undefined);
  // CONT-158: the option of `damageOptions` the cast names.
  const [costLevel, setCostLevel] = useState<number | undefined>(undefined);
  const [option, setOption] = useState<string | undefined>(undefined);

  const columns = system
    .spells(character, computed)
    .slots.filter(({ level }) => level >= spell.level);
  // CONT-163: what the feature that gives the spell spends: nothing, a use, or a use and a Pact slot.
  const grantCast = system
    .spells(character, computed)
    .granted.find((each) => each.part === part)?.cast;
  // CONT-202: a staff's cast costs `cost` uses, and more at a higher level when the grant scales.
  const grantOf = system.spells(character, computed).granted.find((each) => each.part === part);
  const scaling = grantOf?.scaling;
  const costFrom = scaling === undefined ? undefined : (scaling.from ?? spell.level);
  const costTop = scaling?.max ?? 9;
  const costLevels =
    costFrom === undefined
      ? []
      : Array.from({ length: Math.max(0, costTop - costFrom + 1) }, (_, i) => costFrom + i);
  const castLevel = costLevel ?? costFrom;
  const costAt = (level: number) =>
    (grantOf?.cost ?? 1) + (level - (costFrom ?? level)) * (scaling?.perLevel ?? 1);
  const spends = castLevel === undefined ? grantOf?.cost : costAt(castLevel);
  const grantHint =
    grantCast === 'atWill'
      ? 'noSlotHintAtWill'
      : grantCast === 'pactSlot'
        ? 'noSlotHintPact'
        : 'noSlotHintGrant';
  const keyOf = (column: (typeof columns)[number]) =>
    column.slot === 'pact' ? 'pact' : `${column.level}`;
  const nameOfColumn = (column: (typeof columns)[number]) =>
    column.slot === 'pact'
      ? t('pact', { level: column.level })
      : t('level', { level: column.level });
  const open = columns.find(({ max, spent }) => spent < max) ?? columns[0];
  const picked = columns.find((column) => keyOf(column) === slotKey) ?? open;

  const offer =
    spell.level > 0 && part === undefined
      ? system.freeCastsOf(computed.grants).find(({ spells }) => spells.includes(spell.id))
      : undefined;
  const offerUses =
    offer === undefined ? undefined : resourceUses(character, computed, offer.resource);
  const offerLabel = computed.resources.find(({ key }) => key === offer?.resource)?.label;
  const freeing = offer !== undefined && free;
  const ask = freeing
    ? { spell: spell.id, free: offer.part }
    : spell.level === 0 || noSlot
      ? part !== undefined && spell.level > 0
        ? {
            spell: spell.id,
            grant: part,
            ...(castLevel !== undefined && { level: castLevel }),
          }
        : { spell: spell.id }
      : picked === undefined
        ? undefined
        : { spell: spell.id, slot: picked.slot };
  const preview =
    ask === undefined
      ? undefined
      : system.castSpell(character, content.index, ask, playerStamp(character));
  const unchanged = preview !== undefined && !preview.ok && preview.code === 'unchanged';
  const refusal = preview !== undefined && !preview.ok && !unchanged ? preview : undefined;

  const refusalText = (result: { code: string; message: string }) =>
    result.code === 'noSlotLeft' ||
    result.code === 'noFreeUse' ||
    result.code === 'noUseLeft' ||
    result.code === 'slotTooLow' ||
    result.code === 'badCostLevel'
      ? t(`refused.${result.code}`)
      : result.message;

  const held = system.concentration(character);
  const replaces = spell.concentration && held !== undefined && held !== spell.id;
  const nameOf = (entityId: string) => {
    const entity = find(entityId);
    return entity === undefined ? entityId : nameIn(entity.name);
  };

  const stat = system.spellCastingStat(character, computed, spell.id);
  const dice = system.spellDice(spell, computed.values, {
    ...(!noSlot && picked !== undefined && spell.level > 0 && { slot: picked.level }),
    // CONT-214: a cast without a slot, from a staff, scales at the level picked for its charges.
    ...(noSlot &&
      part !== undefined &&
      spell.level > 0 &&
      castLevel !== undefined && { slot: castLevel }),
    ...(stat !== undefined && { stat }),
    ...(pick !== undefined && { pick }),
    ...(option !== undefined && { option }),
  });
  const pickTypes = spell.scaling?.pickOne === true ? (spell.scaling.damageTypes ?? []) : [];
  const pickedType = dice.scaled?.[0];
  const typeName = (type: string) => {
    const entity = computed.byKey.damageType?.[type];
    return entity === undefined ? type : nameIn(entity.name);
  };
  const school = computed.byKey.school?.[spell.school];
  const schoolName =
    school === undefined
      ? `${spell.school.charAt(0).toUpperCase()}${spell.school.slice(1)}`
      : nameIn(school.name);

  /** A formula as the person reads it: each `@path` written as the number it is now. */
  const shown = (formula: string) =>
    shownDice(
      formula
        .replace(/@([\w.]+)/g, (whole, path: string) => {
          const value = computed.values[path];
          return typeof value === 'number' ? String(value) : whole;
        })
        .replace(/\+ -(\d)/g, '- $1'),
      i18n.language,
    );

  const warnings = system.castWarnings(computed);
  const warningText = (warning: CastWarning) =>
    warning.code === 'incapacitated'
      ? t('warning.incapacitated', { name: nameOf(warning.condition) })
      : t('warning.cannotCast');

  const run = () => {
    if (ask === undefined) return;
    setFailed(undefined);
    perform(character, (stamp) => system.castSpell(character, content.index, ask, stamp))
      .then((made) => {
        if (made.ok) onClose();
        else setFailed(refusalText(made));
      })
      .catch((error: unknown) => console.error(error));
  };
  const cast = () => {
    if (unchanged) {
      onClose();
      return;
    }
    if (replaces && !confirming) {
      setConfirming(true);
      return;
    }
    run();
  };

  /** One field for each die of the formulas, in the order they roll; a name tells the formulas apart. */
  const fieldsOf = (formulas: readonly { formula: string; name?: string }[]): DiceField[] =>
    rollMyself
      ? formulas.flatMap(({ formula, name }, at) => {
          const parsed = parseRoll(formula);
          if (!parsed.ok) return [];
          return diceFields(parsed.formula).map((each) => ({
            ...each,
            key: `${at}:${each.key}`,
            term: name === undefined ? each.term : `${each.term} (${name})`,
          }));
        })
      : [];

  /**
   * Rolls each formula, logs each roll, and shows what came up. The die is the fair one, or the
   * faces typed in the fields' order.
   */
  const roll = (
    label: string,
    formulas: readonly { formula: string; name: string }[],
    typed: readonly string[],
  ): number => {
    const die = rollMyself ? typedDie(typedNumbers(fieldsOf(formulas), typed)) : panelDie();
    const read = (path: string) =>
      Object.hasOwn(computed.values, path) ? computed.values[path] : undefined;
    let sum = 0;
    const parts = formulas.flatMap(({ formula, name }) => {
      const parsed = parseRoll(formula);
      if (!parsed.ok) return [];
      const made = rollWith({
        formula: parsed.formula,
        read,
        die,
        roller: { actorId: character.id, name: character.name },
        id: crypto.randomUUID(),
        now: new Date(),
        label,
      });
      logRoll(made.record).then(
        (logged) => {
          if (!logged.ok) console.error(logged.message);
        },
        (error: unknown) => console.error(error),
      );
      sum += made.record.total;
      return [t('rolledPart', { total: made.record.total, label: name })];
    });
    setRolled(t('rolled', { parts: parts.join(t('separator')) }));
    setDamageTyped([]);
    setLaterTyped([]);
    setHealingTyped([]);
    return sum;
  };

  /** CONT-76: rolls the spell's healing and stores it as the character's raised maximum. */
  const raiseMax = () => {
    const total = roll(
      t('rolledHealing', { name: nameIn(spell.name) }),
      [{ formula: dice.healing?.formula ?? '', name: t('rollHealing') }],
      healingTyped,
    );
    setFailed(undefined);
    if (!Number.isInteger(total) || total < 1) return;
    perform(character, (stamp) =>
      system.raiseMaxHp(character, content.index, { amount: total }, stamp),
    )
      .then((made) => {
        if (!made.ok) setFailed(made.message);
      })
      .catch((error: unknown) => console.error(error));
  };

  // CONT-228: a cast has no target, so the offered temporary hit points go to the caster's own
  // sheet on the person's tap; they never add up with the ones held (the larger stays).
  const giveTempHp = () => {
    if (dice.tempHp === undefined) return;
    const amount = dice.tempHp;
    setFailed(undefined);
    perform(character, (stamp) => system.setTempHp(character, content.index, { amount }, stamp))
      .then((made) => {
        if (!made.ok) setFailed(made.message);
      })
      .catch((error: unknown) => console.error(error));
  };

  useOverlay(i18n.language, [spell.id]);
  const description = descriptionOf(spell, i18n.language);
  const uses = columns.map((column) =>
    t('slotLeft', {
      name: nameOfColumn(column),
      left: column.max - column.spent,
      max: column.max,
    }),
  );
  const damageNamed = dice.damage.map(({ formula, type }) => ({ formula, name: typeName(type) }));
  const later = dice.later ?? [];
  const laterNamed = later.map(({ formula, type }) => ({ formula, name: typeName(type) }));
  const laterFields = fieldsOf(laterNamed);
  // CONT-158: a caster's pick or a random die is named with a chip; every option in turn is not.
  const optionKeys = dice.options?.pick === 'each' ? [] : (dice.options?.keys ?? []);
  const optionChosen = dice.options?.chosen[0];
  const laterText = ({ formula, type, when, rounds, reducedBy }: (typeof later)[number]) => {
    const key =
      when !== 'round'
        ? when
        : rounds?.to === undefined
          ? 'roundFrom'
          : rounds.to === rounds.from
            ? 'round'
            : 'roundSpan';
    return `${t(`later.${key}`, {
      formula: shown(formula),
      type: typeName(type),
      from: rounds?.from ?? 0,
      to: rounds?.to ?? 0,
    })}${reducedBy === undefined ? '' : t('later.reducedBy', { formula: shown(reducedBy) })}`;
  };
  const healingNamed = dice.healing === undefined ? [] : [{ formula: dice.healing.formula }];
  const damageFields = fieldsOf(damageNamed);
  const healingFields = fieldsOf(healingNamed);
  const healingKey = (kind: 'hp' | 'tempHp' | 'maxHp') =>
    kind === 'tempHp' ? 'healingTemp' : kind === 'maxHp' ? 'healingMax' : 'healing';
  const hitDiceNote = (hitDice: number | undefined) =>
    hitDice === undefined ? '' : t('healingHitDice', { count: hitDice });
  const grows = dice.beams ?? dice.die ?? dice.range ?? dice.push ?? dice.tempHp;

  return (
    <BottomSheet title={nameIn(spell.name)} onClose={onClose}>
      <div className="flex flex-col gap-3 pb-3" data-cast={spell.id}>
        <div className="flex flex-wrap items-center gap-2 text-14 text-muted">
          <Part
            as="span"
            name="chip"
            className="flex h-5 items-center bg-soft px-2 text-12 font-semibold"
          >
            {spell.ruleset}
          </Part>
          <span data-testid="cast-line">
            {[
              spell.level === 0 ? t('cantrip') : t('level', { level: spell.level }),
              schoolName,
              ...(uses.length > 0 && spell.level > 0
                ? [t('slotsLeft', { list: uses.join(t('separator')) })]
                : []),
            ].join(t('separator'))}
          </span>
        </div>

        <Part name="panel" className="border border-line py-3">
          <DescriptionBody description={description} />
        </Part>

        <ActiveSpellRow spell={spell.id} />

        {warnings.map((warning) => (
          <div
            key={warning.code}
            className="flex flex-col gap-1 bg-warn-bg px-3 py-2 text-13 text-warn-text"
            role="alert"
            data-testid="cast-warning"
          >
            <p className="m-0">{warningText(warning)}</p>
            {warning.code === 'cannotCast' && warning.steps.length > 0 && (
              <ul className="m-0 flex list-disc flex-col pl-5">
                {warning.steps.map((step, at) => (
                  // A breakdown is a fixed list of steps, so a step's place is its key.
                  // biome-ignore lint/suspicious/noArrayIndexKey: the list never changes order.
                  <li key={at}>{stepLabel(computed, system, step, tb)}</li>
                ))}
              </ul>
            )}
          </div>
        ))}

        {(dice.damage.length > 0 ||
          later.length > 0 ||
          dice.healing !== undefined ||
          dice.healingEachTurn !== undefined ||
          grows !== undefined) && (
          <section className="flex flex-col gap-1" aria-label={t('diceHeading')}>
            <h3 className={`m-0 ${small}`}>{t('diceHeading')}</h3>
            {optionKeys.length > 1 && (
              <section className="flex flex-wrap gap-2" aria-label={t('optionHeading')}>
                {optionKeys.map((key) => (
                  <Part
                    key={key}
                    as="button"
                    type="button"
                    name="chip"
                    aria-pressed={key === optionChosen}
                    onClick={() => setOption(key)}
                    className={`flex min-h-control items-center px-3 text-15 font-semibold ${key === optionChosen ? 'bg-strong text-on-strong' : 'bg-soft'}`}
                  >
                    {optionName(key)}
                  </Part>
                ))}
              </section>
            )}
            {dice.damage.map(({ formula, type }) => (
              <p key={`${formula}:${type}`} className="m-0 text-15" data-testid="cast-damage">
                {t('damage', { formula: shown(formula), type: typeName(type) })}
              </p>
            ))}
            {pickTypes.length > 0 && (
              <section className="flex flex-wrap gap-2" aria-label={t('pickHeading')}>
                {pickTypes.map((type) => (
                  <Part
                    key={type}
                    as="button"
                    type="button"
                    name="chip"
                    aria-pressed={type === pickedType}
                    onClick={() => setPick(type)}
                    className={`flex min-h-control items-center px-3 text-15 font-semibold ${type === pickedType ? 'bg-strong text-on-strong' : 'bg-soft'}`}
                  >
                    {typeName(type)}
                  </Part>
                ))}
              </section>
            )}
            <TypedFaces fields={damageFields} typed={damageTyped} onChange={setDamageTyped} />
            {later.map((each) => (
              <p
                key={`${each.formula}:${each.type}:${each.when}:${each.rounds?.from ?? 0}`}
                className="m-0 text-15"
                data-testid="cast-later"
              >
                {laterText(each)}
              </p>
            ))}
            <TypedFaces fields={laterFields} typed={laterTyped} onChange={setLaterTyped} />
            {dice.beams !== undefined && (
              <p className="m-0 text-15" data-testid="cast-beams">
                {t('beams', { count: dice.beams })}
              </p>
            )}
            {dice.die !== undefined && (
              <p className="m-0 text-15" data-testid="cast-die">
                {t('die', { die: dice.die })}
              </p>
            )}
            {dice.range !== undefined && (
              <p className="m-0 text-15" data-testid="cast-range">
                {t('range', { feet: dice.range })}
              </p>
            )}
            {dice.push !== undefined && (
              <p className="m-0 text-15" data-testid="cast-push">
                {t('push', { feet: dice.push })}
              </p>
            )}
            {dice.tempHp !== undefined && (
              <p className="m-0 text-15" data-testid="cast-temp-hp">
                {t('tempHpOffer', { count: dice.tempHp })}
              </p>
            )}
            {dice.healing !== undefined && (
              <p className="m-0 text-15" data-testid="cast-healing">
                {t(healingKey(dice.healing.kind), { formula: shown(dice.healing.formula) })}
                {hitDiceNote(dice.healing.hitDice)}
              </p>
            )}
            {dice.healingEachTurn !== undefined && (
              <p className="m-0 text-15" data-testid="cast-healing-each-turn">
                {t(`${healingKey(dice.healingEachTurn.kind)}EachTurn`, {
                  formula: shown(dice.healingEachTurn.formula),
                })}
              </p>
            )}
            <TypedFaces fields={healingFields} typed={healingTyped} onChange={setHealingTyped} />
            {rolled !== undefined && (
              <output className="text-15 font-bold" data-testid="cast-rolled">
                {rolled}
              </output>
            )}
          </section>
        )}

        {spell.level > 0 && !noSlot && !freeing && (
          <section className="flex flex-col gap-2" aria-label={t('slotsHeading')}>
            <h3 className={`m-0 ${small}`}>{t('slotsHeading')}</h3>
            {columns.length === 0 ? (
              <p className="m-0 text-14 text-muted">{t('noSlotAvailable')}</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {columns.map((column) => (
                  <Part
                    key={keyOf(column)}
                    as="button"
                    type="button"
                    name="chip"
                    aria-pressed={picked !== undefined && keyOf(column) === keyOf(picked)}
                    disabled={column.spent >= column.max}
                    onClick={() => {
                      setSlotKey(keyOf(column));
                      setConfirming(false);
                    }}
                    className={`flex min-h-control items-center px-3 text-15 font-semibold disabled:opacity-disabled ${picked !== undefined && keyOf(column) === keyOf(picked) ? 'bg-strong text-on-strong' : 'bg-soft'}`}
                  >
                    {nameOfColumn(column)}
                  </Part>
                ))}
              </div>
            )}
          </section>
        )}

        {part !== undefined && noSlot && costLevels.length > 1 && (
          <section className="flex flex-col gap-2" aria-label={t('costHeading')}>
            <h3 className={`m-0 ${small}`}>{t('costHeading')}</h3>
            <div className="flex flex-wrap gap-2">
              {costLevels.map((level) => (
                <Part
                  key={level}
                  as="button"
                  type="button"
                  name="chip"
                  aria-pressed={level === castLevel}
                  onClick={() => {
                    setCostLevel(level);
                    setConfirming(false);
                  }}
                  className={`flex min-h-control items-center px-3 text-15 font-semibold ${level === castLevel ? 'bg-strong text-on-strong' : 'bg-soft'}`}
                >
                  {t('costChip', { level, count: costAt(level) })}
                </Part>
              ))}
            </div>
          </section>
        )}
        {part !== undefined && noSlot && spends !== undefined && (
          <p className="m-0 text-14" data-testid="cast-cost">
            {t('costNow', { count: spends })}
          </p>
        )}

        {offer !== undefined && (
          <div className="flex flex-col" data-testid="cast-free">
            <SwitchRow
              label={t('freeCast', {
                name: offerLabel === undefined ? offer.resource : nameIn(offerLabel),
              })}
              on={free}
              onChange={(on) => {
                setFree(on);
                setNoSlot(on);
                setConfirming(false);
              }}
            />
            <p className="m-0 text-12 text-muted">
              {t('freeCastHint', { left: offerUses?.left ?? 0, max: offerUses?.max ?? 0 })}
            </p>
          </div>
        )}

        {spell.level > 0 && !freeing && (
          <div className="flex flex-col">
            <SwitchRow
              label={t('noSlot')}
              on={noSlot}
              onChange={(on) => {
                setNoSlot(on);
                setConfirming(false);
              }}
            />
            <p className="m-0 text-12 text-muted">
              {part === undefined ? t('noSlotHint') : t(grantHint)}
            </p>
          </div>
        )}

        {refusal !== undefined && (
          <p className="m-0 bg-warn-bg px-3 py-2 text-13 text-warn-text" role="alert">
            {refusalText(refusal)}
          </p>
        )}
        {failed !== undefined && (
          <p className="m-0 bg-warn-bg px-3 py-2 text-13 text-warn-text" role="alert">
            {failed}
          </p>
        )}

        {confirming && held !== undefined ? (
          <div
            className="sticky bottom-0 flex flex-col gap-2 bg-surface py-2"
            data-testid="cast-confirm"
          >
            <p className="m-0 text-15">
              {t('concentration.confirm', { name: nameIn(spell.name), held: nameOf(held) })}
            </p>
            <div className="flex gap-2">
              <Part
                as="button"
                type="button"
                name="button"
                fill="button"
                onClick={run}
                className={button}
              >
                {t('concentration.ok')}
              </Part>
              <Part
                as="button"
                type="button"
                name="button-secondary"
                onClick={() => setConfirming(false)}
                className={secondary}
              >
                {t('concentration.back')}
              </Part>
            </div>
          </div>
        ) : (
          <div className="sticky bottom-0 flex flex-wrap gap-2 bg-surface py-2">
            <Part
              as="button"
              type="button"
              name="button"
              fill="button"
              disabled={refusal !== undefined || ask === undefined}
              onClick={cast}
              className={button}
            >
              {t('cast')}
            </Part>
            {dice.damage.length > 0 && (
              <Part
                as="button"
                type="button"
                name="button-secondary"
                disabled={!allFaces(damageFields, damageTyped)}
                onClick={() =>
                  roll(t('rolledDamage', { name: nameIn(spell.name) }), damageNamed, damageTyped)
                }
                className={secondary}
              >
                {t('rollDamage')}
              </Part>
            )}
            {later.length > 0 && (
              <Part
                as="button"
                type="button"
                name="button-secondary"
                disabled={!allFaces(laterFields, laterTyped)}
                onClick={() =>
                  roll(t('rolledLater', { name: nameIn(spell.name) }), laterNamed, laterTyped)
                }
                className={secondary}
                data-testid="cast-roll-later"
              >
                {t('rollLater')}
              </Part>
            )}
            {dice.healing !== undefined && (
              <Part
                as="button"
                type="button"
                name="button-secondary"
                disabled={!allFaces(healingFields, healingTyped)}
                onClick={() =>
                  roll(
                    t('rolledHealing', { name: nameIn(spell.name) }),
                    [{ formula: dice.healing?.formula ?? '', name: t('rollHealing') }],
                    healingTyped,
                  )
                }
                className={secondary}
              >
                {t('rollHealing')}
              </Part>
            )}
            {dice.healing?.kind === 'maxHp' && (
              <Part
                as="button"
                type="button"
                name="button-secondary"
                disabled={!allFaces(healingFields, healingTyped)}
                onClick={raiseMax}
                className={secondary}
                data-testid="cast-raise-max"
              >
                {t('raiseMax')}
              </Part>
            )}
            {dice.tempHp !== undefined && (
              <Part
                as="button"
                type="button"
                name="button-secondary"
                onClick={giveTempHp}
                className={secondary}
                data-testid="cast-give-temp-hp"
              >
                {t('giveTempHp', { count: dice.tempHp })}
              </Part>
            )}
          </div>
        )}
      </div>
    </BottomSheet>
  );
}
