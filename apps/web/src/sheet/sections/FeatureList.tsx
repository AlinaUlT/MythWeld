// SHEET-48: the Features tab (ADR 009 item 2, board V3-Features): features grouped under what gave
// them, the species, each class with its subclass named below, the background and the feats the
// character has of its own. Each feature opens its description in place (SHEET-31) and shows its
// uses, with the label of what comes back and when, and its switches. A use is one change with its
// Undo toast; so is a switch. The groups are the module's (`system.features`); what a pack no
// longer has is not gathered, so it is not here (SPEC §8.2).
import {
  parseRoll,
  recoveryOf,
  resourceUses,
  useResource as spendResource,
} from '@grimoire/engine';
import { Pencil, X } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { logRoll } from '../../db/rollLog';
import { useShownDice } from '../../i18n/dice';
import { useSettings } from '../../settings/useSettings';
import { Description } from '../../shared/Description';
import { diceFields, panelDie, rollWith, typedDie } from '../../shared/dice';
import { allFaces, TypedFaces, typedNumbers } from '../../shared/TypedFaces';
import { Part } from '../../theme/Part';
import { ActiveSpellsCard } from '../ActiveSpells';
import { perform } from '../changes';
import { nameIn } from '../names';
import { EditCustomPanel } from '../panels/EditCustomPanel';
import { useSheet } from '../SheetContext';
import { SheetNumber } from '../SheetNumber';
import { ToggleSwitch as Switch } from '../ToggleSwitch';
import { wordsOf } from './AboutList';
import { DepletionRoll, RecoveryRoll } from './ResourceRolls';
import { SlotRecovery } from './SlotRecovery';

/** More uses than this are shown as the number alone. */
const MOST_CIRCLES = 12;

/** One use: filled while it is left. */
function UseDot({ left }: { left: boolean }) {
  return (
    <span
      aria-hidden
      data-left={left}
      className={`size-4 shrink-0 rounded-full border-2 border-strong ${left ? 'bg-strong' : ''}`}
    />
  );
}

export function Recovery({ resource }: { resource: string }) {
  const { t } = useTranslation('features');
  const { computed } = useSheet();
  const parts = recoveryOf(computed, resource);
  if (parts.length === 0) return null;
  return (
    <p className="flex flex-wrap items-baseline gap-x-1 text-12 text-muted" data-testid="recovery">
      {parts.map((part, at) => {
        const event = wordsOf(part.on).toLowerCase();
        return (
          <span key={part.on} className="inline-flex items-baseline">
            {part.amount === 'all' ? (
              t(`recovery.all.${part.on}`, { defaultValue: t('recovery.allOther', { event }) })
            ) : part.roll !== undefined ? (
              t(`recovery.roll.${part.on}`, {
                roll: part.roll,
                defaultValue: t('recovery.rollOther', { roll: part.roll, event }),
              })
            ) : (
              <SheetNumber
                path={part.path}
                label={t(`recovery.count.${part.on}`, {
                  defaultValue: t('recovery.countOther', { event }),
                })}
                labelAfter
                className="inline-flex items-baseline gap-1"
              />
            )}
            {at < parts.length - 1 && <span aria-hidden>{t('separator')}</span>}
          </span>
        );
      })}
    </p>
  );
}

/**
 * CONT-80: the slots a grant lets the person spend to regain one use of `resource`: one button for
 * each spell level, and the pact slots, that still has one left; none while no use is spent.
 */
function SlotRegain({ resource, spent }: { resource: string; spent: number }) {
  const { t } = useTranslation('features');
  const { character, content, computed, system } = useSheet();
  const { slots } = system.spells(character, computed);
  if (spent < 1 || !system.slotRegainsOf(computed.grants).includes(resource)) return null;
  const open = slots.filter(({ max, spent: used }) => max > used);
  if (open.length === 0) return null;
  return (
    <div className="flex flex-col gap-1" data-testid="slot-regain">
      <span className="text-12 text-muted">{t('slotRegain')}</span>
      <div className="flex flex-wrap gap-2">
        {open.map(({ slot, level, max, spent: used }) => (
          <Part
            key={slot === 'pact' ? 'pact' : level}
            as="button"
            type="button"
            name="button-secondary"
            data-slot={slot === 'pact' ? 'pact' : level}
            onClick={() =>
              perform(character, (stamp) =>
                system.slotToUse(character, content.index, { slot, resource }, stamp),
              ).catch((error: unknown) => console.error(error))
            }
            className="flex h-control items-center px-3 text-13 font-semibold"
          >
            {slot === 'pact'
              ? t('slotRegainPact', { left: max - used })
              : t('slotRegainLevel', { level, left: max - used })}
          </Part>
        ))}
      </div>
    </div>
  );
}

/**
 * CONT-92: what the grants of a resource let the person do with its points: gain them from a spell
 * slot, make a slot of them, or regain spent ones. The module says which of these can run now
 * (`convertOffersOf`); a button is drawn only for what it offers, and a level that cannot be made
 * now is drawn disabled.
 */
function Convert({ resource }: { resource: string }) {
  const { t } = useTranslation('features');
  const { character, content, computed, system } = useSheet();
  const { toPoints, toSlot, restore } = system.convertOffersOf(character, computed, resource);
  if (toPoints.length === 0 && toSlot.length === 0 && restore === 0) return null;
  const run = (action: Parameters<typeof perform>[1]) =>
    perform(character, action).catch((error: unknown) => console.error(error));
  const button = 'flex h-control items-center px-3 text-13 font-semibold';
  return (
    <div className="flex flex-col gap-2" data-testid="convert">
      {toPoints.length > 0 && (
        <div className="flex flex-col gap-1">
          <span className="text-12 text-muted">{t('convert.toPoints')}</span>
          <div className="flex flex-wrap gap-2">
            {toPoints.map(({ slot, level }) => (
              <Part
                key={slot === 'pact' ? 'pact' : level}
                as="button"
                type="button"
                name="button-secondary"
                data-gain={slot === 'pact' ? 'pact' : level}
                onClick={() =>
                  run((stamp) =>
                    system.slotToResource(character, content.index, { slot, resource }, stamp),
                  )
                }
                className={button}
              >
                {slot === 'pact'
                  ? t('convert.toPointsPact', { level })
                  : t('convert.toPointsLevel', { level })}
              </Part>
            ))}
          </div>
        </div>
      )}
      {toSlot.length > 0 && (
        <div className="flex flex-col gap-1">
          <span className="text-12 text-muted">{t('convert.toSlot')}</span>
          <div className="flex flex-wrap gap-2">
            {toSlot.map(({ level, cost, now }) => (
              <Part
                key={level}
                as="button"
                type="button"
                name="button-secondary"
                disabled={!now}
                data-make={level}
                onClick={() =>
                  run((stamp) =>
                    system.resourceToSlot(character, content.index, { level, resource }, stamp),
                  )
                }
                className={button}
              >
                {t('convert.toSlotLevel', { level, cost })}
              </Part>
            ))}
          </div>
        </div>
      )}
      {restore > 0 && (
        <div className="flex flex-col gap-1">
          <span className="text-12 text-muted">{t('convert.restore', { count: restore })}</span>
          <Part
            as="button"
            type="button"
            name="button-secondary"
            data-restore={restore}
            onClick={() =>
              run((stamp) => system.resourceRestore(character, content.index, { resource }, stamp))
            }
            className={button}
          >
            {t('convert.restoreButton', { count: restore })}
          </Part>
        </div>
      )}
    </div>
  );
}

function Uses({ resource, name }: { resource: string; name?: string }) {
  const { t } = useTranslation('features');
  const shownDice = useShownDice();
  const { character, computed, content, system } = useSheet();
  const [healed, setHealed] = useState<string>();
  const [share, setShare] = useState('0');
  const [typed, setTyped] = useState<string[]>([]);
  const { rollMyself } = useSettings();
  const uses = resourceUses(character, computed, resource);
  if (uses === undefined) return null;
  const max = Math.max(0, Math.floor(uses.max));
  const heal = system.featureHealOf(computed, resource);
  const formula = heal === undefined ? '' : system.healFormula(heal);
  const pool = system.featurePoolOf(computed, resource);
  // CONT-194: with "I roll myself" on, one field per die of the heal formula (SHEET-74, SPEC §6.5).
  const healParsed = rollMyself ? parseRoll(formula) : undefined;
  const healFields = healParsed?.ok === true ? diceFields(healParsed.formula) : [];
  const hp = character.systemData.state.hp.current;
  const limit =
    pool === undefined
      ? 0
      : system.poolShareLimit(pool, hp, Number(computed.values['hp.max'] ?? 0));
  /** CONT-187: spends the use and gives the character its part of the pool; the rest is for others. */
  const shareOut = async () => {
    if (pool === undefined) return;
    const spent = await perform(character, (stamp) =>
      spendResource(character, computed, { key: resource, count: 1 }, stamp),
    );
    if (!spent.ok) return;
    const own = Math.min(limit, Math.max(0, Math.trunc(Number(share) || 0)));
    setShare('0');
    setHealed(t('shared', { pool: pool.total, own }));
    if (own < 1) return;
    await perform(character, (stamp) =>
      system.applyHealing(character, content.index, { amount: own }, stamp),
    );
  };
  /** CONT-155: rolls the feature's heal, spends the use, and gives the hit points back. */
  const healWithUse = async () => {
    const parsed = parseRoll(formula);
    if (!parsed.ok) return;
    const label = name ?? t('healLabel', { resource });
    const made = rollWith({
      formula: parsed.formula,
      read: (path) => (Object.hasOwn(computed.values, path) ? computed.values[path] : undefined),
      die: rollMyself ? typedDie(typedNumbers(healFields, typed)) : panelDie(),
      roller: { actorId: character.id, name: character.name },
      id: crypto.randomUUID(),
      now: new Date(),
      label,
    });
    setTyped([]);
    const logged = await logRoll(made.record);
    if (!logged.ok) console.error(logged.message);
    const spent = await perform(character, (stamp) =>
      spendResource(character, computed, { key: resource, count: 1 }, stamp),
    );
    if (!spent.ok) return;
    const total = Math.max(0, Math.trunc(made.record.total));
    setHealed(t('healed', { total }));
    if (total < 1) return;
    // Already at the maximum: the use is spent and nothing is regained, so the refusal is not an error.
    await perform(character, (stamp) =>
      system.applyHealing(character, content.index, { amount: total }, stamp),
    );
  };
  const spend = () =>
    perform(character, (stamp) =>
      spendResource(character, computed, { key: resource, count: 1 }, stamp),
    ).catch((error: unknown) => console.error(error));
  return (
    <div className="flex flex-col gap-1" data-resource={resource}>
      {name !== undefined && <span className="text-13 font-semibold">{name}</span>}
      <Recovery resource={resource} />
      <div className="flex items-center gap-3">
        {max <= MOST_CIRCLES && (
          <span className="flex flex-wrap gap-1.5">
            {Array.from({ length: max }, (_, at) => (
              // The circles are a fixed row, so their place is their key.
              // biome-ignore lint/suspicious/noArrayIndexKey: the row never changes order.
              <UseDot key={at} left={at < uses.left} />
            ))}
          </span>
        )}
        <span className="grow text-14" data-testid="uses-left">
          {t('left', { left: uses.left, max })}
        </span>
        <Part
          as="button"
          type="button"
          name="button-secondary"
          disabled={uses.left === 0}
          aria-label={t('use', { name: name ?? resource })}
          onClick={spend}
          className="flex h-control items-center px-4 text-14 font-semibold"
        >
          {t('useButton')}
        </Part>
      </div>
      {heal !== undefined && (
        <div className="flex flex-wrap items-center gap-3">
          <TypedFaces fields={healFields} typed={typed} onChange={setTyped} />
          <Part
            as="button"
            type="button"
            name="button-secondary"
            disabled={uses.left === 0 || !allFaces(healFields, typed)}
            data-testid="use-heal"
            onClick={() => {
              healWithUse().catch((error: unknown) => console.error(error));
            }}
            className="flex h-control items-center px-4 text-14 font-semibold"
          >
            {t('healButton', { formula: shownDice(formula) })}
          </Part>
          {healed !== undefined && (
            <span className="text-14" data-testid="healed" role="status">
              {healed}
            </span>
          )}
        </div>
      )}
      {pool !== undefined && (
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-14">
            {t('poolShare', { limit })}
            <input
              type="number"
              min={0}
              max={limit}
              value={share}
              data-testid="pool-share"
              onChange={(event) => setShare(event.target.value)}
              className="h-control w-20 px-2 text-14"
            />
          </label>
          <Part
            as="button"
            type="button"
            name="button-secondary"
            disabled={uses.left === 0}
            data-testid="use-pool"
            onClick={() => {
              shareOut().catch((error: unknown) => console.error(error));
            }}
            className="flex h-control items-center px-4 text-14 font-semibold"
          >
            {t('poolButton', { pool: pool.total })}
          </Part>
          {healed !== undefined && (
            <span className="text-14" data-testid="healed" role="status">
              {healed}
            </span>
          )}
        </div>
      )}
      <RecoveryRoll resource={resource} name={name ?? resource} spent={uses.spent} />
      {uses.left === 0 && <DepletionRoll resource={resource} name={name ?? resource} />}
      <SlotRegain resource={resource} spent={uses.spent} />
      <Convert resource={resource} />
      <SlotRecovery resource={resource} />
    </div>
  );
}

/** The entity `id` the character has: a pack's, or its own (a character's own entries are not in the packs). */
function hadOf(computed: ReturnType<typeof useSheet>['computed'], id: string) {
  return computed.entities.find(({ entity }) => entity.id === id)?.entity;
}

/** The switch the trackers keep for `part`, when they keep one. */
function stored(toggles: Readonly<Record<string, boolean | undefined>>, part: string) {
  return Object.entries(toggles).find(([each]) => each === part)?.[1];
}

function Row({
  row,
}: {
  row: ReturnType<ReturnType<typeof useSheet>['system']['features']>[number]['rows'][number];
}) {
  const { t } = useTranslation('features');
  const { character, computed, content, editing, system } = useSheet();
  const [editOpen, setEditOpen] = useState(false);
  const found = hadOf(computed, row.id);
  if (found === undefined) {
    return <p className="px-4 py-2 text-14 text-muted">{t('missing', { id: row.id })}</p>;
  }
  const toggles = character.state.toggles;
  const controls: ReactNode[] = [
    ...row.resources.map((key) => (
      <Uses key={key} resource={key} {...(row.resources.length > 1 && { name: wordsOf(key) })} />
    )),
    ...row.toggles.map((toggle) => (
      <Switch
        key={toggle.part}
        part={toggle.part}
        label={nameIn(toggle.label)}
        on={stored(toggles, toggle.part) ?? toggle.default}
      />
    )),
  ];
  // SHEET-52: a feat of the character's own can be taken away in edit mode.
  if (editing && character.localEntities.some(({ id }) => id === row.id)) {
    const name = nameIn(found.name);
    controls.push(
      <Part
        key="edit"
        as="button"
        type="button"
        name="button-secondary"
        aria-label={t('edit', { name })}
        onClick={() => setEditOpen(true)}
        className="flex h-control w-fit items-center gap-2 px-4 text-14"
      >
        <Pencil aria-hidden className="size-4" />
        {t('edit', { name })}
      </Part>,
      <Part
        key="remove"
        as="button"
        type="button"
        name="button-secondary"
        aria-label={t('remove', { name })}
        onClick={() =>
          perform(character, (stamp) =>
            system.removeCustomFeature(character, content.index, { id: row.id }, stamp),
          ).catch((error: unknown) => console.error(error))
        }
        className="flex h-control w-fit items-center gap-2 px-4 text-14"
      >
        <X aria-hidden className="size-4" />
        {t('remove', { name })}
      </Part>,
    );
  }
  return (
    <li className="flex flex-col" data-feature={row.id}>
      <Description entity={found} />
      {controls.length > 0 && <div className="flex flex-col gap-2 px-4 pb-3">{controls}</div>}
      {editOpen && (
        <EditCustomPanel
          target={{
            kind: 'feature',
            id: row.id,
            name: nameIn(found.name),
            text: 'text' in found && found.text !== undefined ? nameIn(found.text) : '',
          }}
          onClose={() => setEditOpen(false)}
        />
      )}
    </li>
  );
}

export function FeatureList() {
  const { t } = useTranslation('features');
  const { character, computed, system } = useSheet();
  const groups = system.features(character, computed);
  const term = system.terms(character.ruleset).species;
  const wordOf = (kind: 'species' | 'class' | 'background') =>
    kind === 'species' ? t(term === 'race' ? 'group.race' : 'group.species') : t(`group.${kind}`);
  const named = (id: string | undefined) => {
    if (id === undefined) return undefined;
    const found = hadOf(computed, id);
    return found === undefined ? t('missing', { id }) : nameIn(found.name);
  };
  const sourceWord = (kind: 'species' | 'class' | 'background') =>
    kind === 'species'
      ? t(term === 'race' ? 'source.race' : 'source.species')
      : t(kind === 'class' ? 'source.class' : 'source.background');
  if (groups.length === 0) {
    return (
      <>
        <ActiveSpellsCard />
        <p className="px-1 py-2 text-15 text-muted">{t('none')}</p>
      </>
    );
  }
  return (
    <>
      <ActiveSpellsCard />
      {groups.map((group) => {
        const subclass = group.subclass;
        const key = `${group.kind}:${group.source ?? ''}`;
        const title =
          group.kind === 'feats' ? t('group.feats') : (named(group.source) ?? wordOf(group.kind));
        return (
          <Part
            as="section"
            key={key}
            name="card"
            fill="card"
            className="flex flex-col py-3"
            aria-label={title}
          >
            <header className="flex flex-col gap-0.5 px-4 pb-1">
              <h2 className="font-heading text-18 font-bold">{title}</h2>
              {group.kind !== 'feats' && (
                <p className="text-12 text-muted">
                  {group.kind === 'class'
                    ? t('group.classLevel', { level: group.level })
                    : sourceWord(group.kind)}
                </p>
              )}
              {subclass !== undefined && (
                <p className="text-13 text-muted" data-testid="subclass">
                  {'chosen' in subclass
                    ? t('subclass.chosen', { name: named(subclass.chosen) })
                    : t('subclass.chosenAt', { level: subclass.chosenAt })}
                </p>
              )}
            </header>
            <ul className="flex flex-col divide-y divide-line">
              {group.rows.map((row) => (
                <Row key={row.id} row={row} />
              ))}
            </ul>
          </Part>
        );
      })}
    </>
  );
}
