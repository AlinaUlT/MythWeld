// SHEET-30: the sheet's pinned header (board V3-Sheet, BRIEF P4, ADR 013 items 1 and 2): back, the
// token, the name, under it the class line as the level, the edition badge and the choices badge,
// then Rest, the Edit switch and "⋯"; under them the stats row, and for a caster each casting
// class's ability, spell save DC and spell attack (ADR 009 item 4). Every number is a
// `SheetNumber`.
// SHEET-70: the class line is never cut. With the choices badge shown, the badges go under it when
// they do not fit beside it, and the header grows by that line (`min-h-16`).
// SHEET-55: the inspiration stars have a row of their own between the name and the stats: beside
// the badges at 360 px they pushed the class line out.
import { STAT_TYPE } from '@grimoire/engine';
import type { TFunction } from 'i18next';
import { Ellipsis, Lock, Moon, PencilLine } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BackButton } from '../shell/Page';
import { paths } from '../shell/routes';
import { Part } from '../theme/Part';
import { Slot } from '../theme/Slot';
import { Inspiration } from './header/Inspiration';
import { Token } from './header/Token';
import { nameIn } from './names';
import { useSheet } from './SheetContext';
import { SheetNumber, usePress } from './SheetNumber';

const iconButton = 'flex size-control shrink-0 items-center justify-center text-text';
const icon = 'size-[22px]';

type SheetT = TFunction<'sheet'>;

/** The class line: each class named from the character's packs, with its level. */
function useClassLine(t: SheetT): string {
  const { character, content, system } = useSheet();
  return system
    .classLine(character)
    .map(({ id, level }) => {
      const found = content.index.get(id);
      const name = found.ok ? nameIn(found.entity.name) : t('missing', { id });
      return level === undefined ? name : t('classLevel', { name, level });
    })
    .join(t('separator'));
}

/** What the header's buttons open. */
export interface HeaderActions {
  onChoices: () => void;
  onRest: () => void;
  onEdit: () => void;
  onActions: () => void;
}

function ChoicesBadge({ onChoices, t }: { onChoices: () => void; t: SheetT }) {
  const { computed, character, system } = useSheet();
  const swappable = system.swappable(character).length;
  const count =
    computed.pendingChoices.filter((choice) => choice.insteadOf === undefined).length +
    computed.pendingKeys.length +
    swappable;
  if (count === 0) return null;
  return (
    <Part
      as="button"
      type="button"
      name="chip"
      aria-label={t(swappable > 0 ? 'choicesSwap' : 'choices', { count })}
      onClick={onChoices}
      className="flex h-5 shrink-0 items-center bg-hp px-2 text-12 font-bold text-on-strong"
    >
      {t('choicesBadge', { count })}
    </Part>
  );
}

function StatsRow({ t }: { t: SheetT }) {
  const { system } = useSheet();
  return (
    <div className="grid h-12.5 grid-cols-5 border-t border-line">
      {system.numbers.map(({ key, path, format, rolls }) => (
        <SheetNumber
          key={key}
          path={path}
          label={t(`numbers.${key}`)}
          format={format}
          rolls={rolls === true}
          labelAfter
          className="flex min-w-0 flex-col items-center justify-center gap-px select-none"
          valueClassName="text-18 leading-22 font-bold whitespace-nowrap"
          labelClassName="text-11 text-muted"
        />
      ))}
    </div>
  );
}

function CastingRow({ t }: { t: SheetT }) {
  const { character, computed, system } = useSheet();
  const casting = system.casting(character, computed);
  if (casting.length === 0) return null;
  const number = 'flex items-baseline gap-1 select-none';
  return (
    <div className="flex flex-col border-t border-line px-4 py-1.5">
      {casting.map(({ source, ability, dc, attack }) => {
        const stat = computed.byKey[STAT_TYPE]?.[ability];
        const abbr = stat?.type === STAT_TYPE ? nameIn(stat.abbr) : ability;
        return (
          <div key={source} className="flex h-8 items-center gap-4 text-14">
            <span className="text-12 font-semibold tracking-wide text-muted">{abbr}</span>
            <SheetNumber
              path={dc}
              label={t('casting.dc')}
              className={number}
              labelClassName="text-12 text-muted"
              valueClassName="font-bold"
            />
            <SheetNumber
              path={attack}
              label={t('casting.attack')}
              format="signed"
              rolls
              className={number}
              labelClassName="text-12 text-muted"
              valueClassName="font-bold"
            />
          </div>
        );
      })}
    </div>
  );
}

/**
 * CONT-232: under the stats row, beside the initiative's number, only for a character that cannot be
 * surprised. A flag has no number to show, so it is its label alone; a long press opens the breakdown.
 */
function SurpriseRow({ t }: { t: SheetT }) {
  const { computed, system, breakdown } = useSheet();
  const path = system.surprise(computed);
  const handlers = usePress(undefined, () => breakdown(path ?? '', 'plain'));
  if (path === undefined) return null;
  return (
    <div className="flex h-8 items-center border-t border-line px-4" data-testid="surprise-row">
      <button
        type="button"
        data-path={path}
        className="text-14 font-semibold select-none"
        {...handlers}
      >
        {t('surprise')}
      </button>
    </div>
  );
}

export function SheetHeader({ onChoices, onRest, onEdit, onActions }: HeaderActions) {
  const { t } = useTranslation('sheet');
  const { character, editing } = useSheet();
  const classLine = useClassLine(t);
  return (
    <Slot as="header" name="header" className="shrink-0 border-b border-line">
      <div className="flex min-h-16 items-center gap-0.5 px-0.5">
        <BackButton to={paths.characters} />
        <Token />
        <div className="flex min-w-0 grow flex-col gap-0.5 py-1">
          <h1 className="truncate font-heading text-22 leading-tight font-bold">
            {character.name}
          </h1>
          <span className="flex min-h-5 min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <span className="text-12 text-muted">{classLine}</span>
            <Part
              as="span"
              name="chip"
              className="flex h-5 shrink-0 items-center bg-soft px-2 text-12 font-semibold text-muted"
            >
              {character.ruleset}
            </Part>
            <ChoicesBadge onChoices={onChoices} t={t} />
          </span>
        </div>
        <Part
          as="button"
          type="button"
          name="icon-button"
          aria-label={t('rest')}
          onClick={onRest}
          className={iconButton}
        >
          <Moon aria-hidden className={icon} />
        </Part>
        {/* Play mode is locked (SPEC §7.2): the switch shows a lock until edit mode is on. */}
        <Part
          as="button"
          type="button"
          name="icon-button"
          aria-label={t('edit')}
          aria-pressed={editing}
          onClick={onEdit}
          className={iconButton}
        >
          {editing ? (
            <PencilLine aria-hidden className={icon} />
          ) : (
            <Lock aria-hidden className={icon} />
          )}
        </Part>
        <Part
          as="button"
          type="button"
          name="icon-button"
          aria-label={t('actions')}
          onClick={onActions}
          className={iconButton}
        >
          <Ellipsis aria-hidden className={icon} />
        </Part>
      </div>
      <Inspiration />
      <StatsRow t={t} />
      <SurpriseRow t={t} />
      <CastingRow t={t} />
    </Slot>
  );
}
