// CONT-03: the library (with a topic) page's route and frame.
// CONT-18: the list page of ADR 012 item 2, top to bottom: the topic's title, a search field, the
// Filter and Sources buttons, Grouping and Sorting, a legend; then the list as cards, each with its
// kind's icon, name, source badge (ADR 009 item 12), second line and markers. The topic picker is
// on top (ADR 010 item 3). Everything the person chooses is in the address (`q`, `group`, `sort`,
// `edition`, `off`, `f.<filter>`), so a window that opens over the list (CONT-19) and closes again
// leaves it as it was. CONT-19: a card opens its entry in a floating window over the list; the
// entry is `entry` in the address, so the list underneath keeps its choices and its place. The
// Export button waits for phase 5's `.gmpack` export (ADR 003 item A5).
import { Funnel, Library, Search, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import { type InstalledPack, installedPacks } from '../content/packs';
import { savePackInUse } from '../content/sources';
import { usePacksInUse } from '../content/usePacksInUse';
import { shownValues } from '../i18n/numbers';
import {
  type Choices,
  defaultGroup,
  editionsOf,
  GROUP_NONE,
  GROUP_SOURCE,
  type Listed,
  listedFor,
  lookupFor,
  nameOf,
  narrowedBy,
  preferred,
  SORT_NAME,
  SORT_SOURCE,
  sectionsOf,
} from '../library/list';
import { SourceBadge } from '../library/SourceBadge';
import { filterValues, type TopicDef, type TopicText, topicDef } from '../library/topic';
import { EntryWindow } from '../library/windows/EntryWindow';
import { useSettings } from '../settings/useSettings';
import { BottomSheet } from '../shared/BottomSheet';
import { nameIn } from '../sheet/names';
import { Page } from '../shell/Page';
import { type LibraryTopic, libraryPath, libraryTopics, paths } from '../shell/routes';
import { Part } from '../theme/Part';

const isTopic = (value: string | undefined): value is LibraryTopic =>
  libraryTopics.some((topic) => topic === value);

/** The person's choices, read from the address. */
function choicesOf(params: URLSearchParams, def: TopicDef): Choices {
  const filters: Record<string, string> = {};
  for (const filter of def.filters ?? []) filters[filter.id] = params.get(`f.${filter.id}`) ?? '';
  return {
    query: params.get('q') ?? '',
    edition: params.get('edition') ?? '',
    group: params.get('group') ?? defaultGroup(def),
    sort: params.get('sort') ?? SORT_NAME,
    filters,
  };
}

/** The address's name for the entry that is open (CONT-19). */
const ENTRY = 'entry';
const OPENED_FROM_LIST = { openedFromList: true } as const;

const control = 'flex h-control items-center gap-2 px-3 text-14 font-semibold';

type Sheet = 'filter' | 'sources';

function Topic({ topic }: { topic: LibraryTopic }) {
  const { t, i18n } = useTranslation('library');
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [sheet, setSheet] = useState<Sheet | undefined>();
  const def = topicDef(topic);
  // CONT-115: the lists hold the books in use (Sources); a link still opens an entry of any book.
  const everything = listedFor(def, installedPacks().packs);
  const inUse = usePacksInUse();
  // CONT-58: "prefer 2014" or "prefer 2024" leaves out the other copy; a link still opens it.
  const listed = preferred(listedFor(def, inUse), useSettings().preferEdition);
  const choices = choicesOf(params, def);
  const { sections, count } = sectionsOf(def, listed, choices);
  const narrowing = narrowedBy(choices);
  const say = ({ key, values }: TopicText) =>
    i18n.t(
      key as never,
      {
        ns: def.ns,
        ...shownValues(values, i18n.language),
      } as never,
    ) as unknown as string;

  /** Changes some choices; an empty value takes the choice out of the address. */
  function change(patch: Record<string, string>) {
    setParams(
      (before) => {
        const next = new URLSearchParams(before);
        for (const [key, value] of Object.entries(patch)) {
          if (value === '') next.delete(key);
          else next.set(key, value);
        }
        return next;
      },
      { replace: true },
    );
  }

  /** The address that opens `id` over the list as it is: every choice stays in it. */
  const entryHref = (id: string) => {
    const next = new URLSearchParams(params);
    next.set(ENTRY, id);
    return `?${next.toString()}`;
  };
  const openId = params.get(ENTRY) ?? '';
  const open = openId === '' ? undefined : everything.find((each) => each.entity.id === openId);
  /**
   * Closing steps back when the card pushed the window, so Back and the close button agree and
   * the history holds no copy of the list; a link that opened it straight replaces the address.
   */
  function closeEntry() {
    if ((location.state as { openedFromList?: boolean } | null)?.openedFromList === true) {
      navigate(-1);
    } else change({ [ENTRY]: '' });
    window.requestAnimationFrame(() =>
      document.querySelector<HTMLElement>(`[data-entry="${CSS.escape(openId)}"]`)?.focus(),
    );
  }

  const groupings = [
    ...(def.groupings ?? []).map(({ id, label }) => ({ id, label: say(label) })),
    { id: GROUP_SOURCE, label: t('groupings.source') },
    { id: GROUP_NONE, label: t('groupings.none') },
  ];
  const sorts = [
    { id: SORT_NAME, label: t('sorts.name') },
    ...(def.sorts ?? []).map(({ id, label }) => ({ id, label: say(label) })),
    { id: SORT_SOURCE, label: t('sorts.source') },
  ];
  const searching = choices.query.trim() !== '';
  const empty = listed.length === 0 ? 'noEntries' : narrowing > 0 && count === 0 ? 'noMatches' : '';

  return (
    <Page title={t(`topics.${topic}`)} back={paths.player}>
      <nav aria-label={t('picker')} className="flex gap-2 overflow-x-auto px-4 pb-2">
        {libraryTopics.map((each) => (
          <Part
            as={Link}
            key={each}
            name="chip"
            to={libraryPath(each)}
            replace
            aria-current={each === topic ? 'page' : undefined}
            className="flex h-control shrink-0 items-center bg-soft px-3 text-14 font-semibold text-muted aria-[current=page]:bg-strong aria-[current=page]:text-on-strong"
          >
            {t(`topics.${each}`)}
          </Part>
        ))}
      </nav>

      <div className="flex flex-col gap-2 px-4 pb-2">
        <Part as="label" name="field" className="flex h-control items-center gap-2 bg-surface px-3">
          <Search aria-hidden className="size-[18px] shrink-0 text-muted" />
          <input
            type="search"
            value={choices.query}
            placeholder={t('search', { topic: t(`topics.${topic}`) })}
            aria-label={t('search', { topic: t(`topics.${topic}`) })}
            autoComplete="off"
            onChange={(event) => change({ q: event.target.value })}
            className="min-w-0 grow bg-transparent text-16 text-text outline-none placeholder:text-muted [&::-webkit-search-cancel-button]:appearance-none"
          />
          {searching && (
            <button
              type="button"
              aria-label={t('clearSearch')}
              onClick={() => change({ q: '' })}
              className="flex size-control shrink-0 items-center justify-center text-muted"
            >
              <X aria-hidden className="size-[18px]" />
            </button>
          )}
        </Part>

        <div className="flex flex-wrap items-center gap-2">
          <Part
            as="button"
            type="button"
            name="chip"
            aria-haspopup="dialog"
            aria-label={narrowing > 0 ? t('filterActive', { count: narrowing }) : t('filter')}
            onClick={() => setSheet('filter')}
            className={`${control} ${narrowing > 0 ? 'bg-strong text-on-strong' : 'bg-soft text-text'}`}
          >
            <Funnel aria-hidden className="size-4" />
            {t('filter')}
          </Part>
          <Part
            as="button"
            type="button"
            name="chip"
            aria-haspopup="dialog"
            aria-label={t('sources')}
            onClick={() => setSheet('sources')}
            className={`${control} bg-soft text-text`}
          >
            <Library aria-hidden className="size-4" />
            {t('sources')}
          </Part>
        </div>

        <div className="flex flex-wrap gap-2">
          <Select
            label={t('group')}
            value={choices.group}
            options={groupings}
            disabled={searching}
            onChange={(value) => change({ group: value })}
          />
          <Select
            label={t('sort')}
            value={choices.sort}
            options={sorts}
            disabled={searching}
            onChange={(value) => change({ sort: value })}
          />
        </div>

        {(def.markers?.length ?? 0) > 0 && (
          <ul
            aria-label={t('legend')}
            className="flex flex-wrap gap-x-3 gap-y-1 text-12 text-muted"
          >
            {def.markers?.map((marker) => (
              <li key={marker.id} className="flex items-center gap-1">
                <Part
                  as="span"
                  name="chip"
                  className="flex h-5 items-center bg-soft px-2 text-11 font-bold text-text"
                >
                  {say(marker.symbol)}
                </Part>
                {say(marker.label)}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex grow flex-col gap-3 px-4 pb-10">
        <p aria-live="polite" className="text-12 text-muted">
          {t('count', { count })}
        </p>
        {empty !== '' && <p className="text-15 text-muted">{t(empty)}</p>}
        {empty === '' && count === 0 && (
          <p className="text-15 text-muted">{t('noResults', { query: choices.query.trim() })}</p>
        )}
        {sections.map((section) => (
          <section key={section.key} className="flex flex-col gap-2">
            {section.heading !== undefined && (
              <h2 className="font-heading text-18 font-bold">
                {'title' in section.heading ? section.heading.title : say(section.heading)}
              </h2>
            )}
            <ul className="flex flex-col gap-2">
              {section.items.map((each) => (
                <li key={each.entity.id}>
                  <Card each={each} def={def} say={say} to={entryHref(each.entity.id)} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      {openId !== '' && (
        <EntryWindow key={openId} entry={open} def={def} say={say} onClose={closeEntry} />
      )}

      {sheet === 'filter' && (
        <FilterSheet
          def={def}
          listed={listed}
          choices={choices}
          say={say}
          change={change}
          onClose={() => setSheet(undefined)}
        />
      )}
      {sheet === 'sources' && (
        <SourcesSheet listed={everything} inUse={inUse} onClose={() => setSheet(undefined)} />
      )}
    </Page>
  );
}

function Select({
  label,
  value,
  options,
  disabled,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly { id: string; label: string }[];
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <Part
      as="label"
      name="field"
      className="flex h-control items-center gap-2 bg-surface px-3 text-14 has-disabled:opacity-disabled"
    >
      <span className="font-semibold text-muted">{label}</span>
      <select
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className="bg-transparent text-14 font-semibold text-text"
      >
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
    </Part>
  );
}

function Card({
  each,
  def,
  say,
  to,
}: {
  each: Listed;
  def: TopicDef;
  say: (text: TopicText) => string;
  to: string;
}) {
  const { entity, pack } = each;
  const Icon = def.icon(entity);
  const second = def.secondLine?.(entity, lookupFor(pack));
  const carried = new Set(def.markersOf?.(entity) ?? []);
  const marks = (def.markers ?? []).filter((marker) => carried.has(marker.id));
  return (
    <Part
      as={Link}
      to={to}
      state={OPENED_FROM_LIST}
      name="card"
      fill="card"
      data-entry={entity.id}
      className="flex min-h-control items-center gap-3 px-3.5 py-3"
    >
      <Part
        as="span"
        name="chip"
        aria-hidden
        className="flex size-10 shrink-0 items-center justify-center bg-soft text-muted"
      >
        <Icon className="size-5" />
      </Part>
      <span className="flex min-w-0 grow flex-col gap-0.5">
        <span className="flex items-center gap-2">
          <b className="truncate text-17 font-bold">{nameOf(entity)}</b>
          <SourceBadge pack={pack} />
        </span>
        {(second !== undefined || marks.length > 0) && (
          <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-13 text-muted">
            {second !== undefined && <span>{say(second)}</span>}
            {marks.map((marker) => (
              <Part
                as="span"
                key={marker.id}
                name="chip"
                className="flex h-5 items-center bg-soft px-2 text-11 font-bold text-text"
              >
                {say(marker.symbol)}
              </Part>
            ))}
          </span>
        )}
      </span>
    </Part>
  );
}

function FilterSheet({
  def,
  listed,
  choices,
  say,
  change,
  onClose,
}: {
  def: TopicDef;
  listed: readonly Listed[];
  choices: Choices;
  say: (text: TopicText) => string;
  change: (patch: Record<string, string>) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation('library');
  const editions = editionsOf(listed);
  const reset: Record<string, string> = { edition: '' };
  for (const filter of def.filters ?? []) reset[`f.${filter.id}`] = '';
  return (
    <BottomSheet title={t('filterTitle')} onClose={onClose}>
      <div className="flex flex-col gap-5 pb-2">
        {editions.length > 1 && (
          <Choice
            name="edition"
            legend={t('edition')}
            value={choices.edition}
            options={[
              { value: '', label: t('editionBoth') },
              ...editions.map((edition) => ({ value: edition, label: edition })),
            ]}
            onChange={(value) => change({ edition: value })}
          />
        )}
        {(def.filters ?? []).map((filter) => {
          const values = new Map<string, TopicText>();
          for (const { entity, pack } of listed) {
            for (const has of filterValues(filter, entity, lookupFor(pack)))
              values.set(has.value, has.label);
          }
          return (
            <Choice
              key={filter.id}
              name={filter.id}
              legend={say(filter.label)}
              value={choices.filters[filter.id] ?? ''}
              options={[
                { value: '', label: t('anyValue') },
                ...[...values].map(([value, label]) => ({ value, label: say(label) })),
              ]}
              onChange={(value) => change({ [`f.${filter.id}`]: value })}
            />
          );
        })}
        <div className="flex gap-2">
          <Part
            as="button"
            type="button"
            name="button-secondary"
            onClick={() => change(reset)}
            className="flex h-control-lg grow items-center justify-center bg-soft px-4 text-15 font-semibold text-text"
          >
            {t('reset')}
          </Part>
          <Part
            as="button"
            type="button"
            name="button"
            onClick={onClose}
            className="flex h-control-lg grow items-center justify-center bg-strong px-4 text-15 font-semibold text-on-strong"
          >
            {t('done')}
          </Part>
        </div>
      </div>
    </BottomSheet>
  );
}

function Choice({
  name,
  legend,
  value,
  options,
  onChange,
}: {
  name: string;
  legend: string;
  value: string;
  options: readonly { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-13 font-semibold text-muted">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <Part
            as="label"
            key={option.value}
            name="chip"
            className="flex min-h-control cursor-pointer items-center bg-soft px-4 text-14 font-semibold text-muted has-checked:bg-strong has-checked:text-on-strong has-focus-visible:outline-2 has-focus-visible:outline-strong"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </Part>
        ))}
      </div>
    </fieldset>
  );
}

/** CONT-115: the same switches as the Sources page; the lists follow them at once. */
function SourcesSheet({
  listed,
  inUse,
  onClose,
}: {
  listed: readonly Listed[];
  inUse: readonly InstalledPack[];
  onClose: () => void;
}) {
  const { t } = useTranslation('library');
  const packs = installedPacks().packs;
  return (
    <BottomSheet title={t('sourcesTitle')} onClose={onClose}>
      <div className="flex flex-col gap-3 pb-2">
        <p className="text-13 text-muted">{t('sourcesHint')}</p>
        <ul className="flex flex-col gap-2">
          {packs.map(({ pack }) => {
            const on = inUse.some((each) => each.pack.id === pack.id);
            const entries = listed.filter((each) => each.pack.pack.id === pack.id).length;
            return (
              <li key={pack.id}>
                <Part
                  as="label"
                  name="card"
                  fill="card"
                  className="flex min-h-control cursor-pointer items-center gap-3 px-3.5 py-2 has-focus-visible:outline-2 has-focus-visible:outline-strong"
                >
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={(event) =>
                      savePackInUse(pack.id, event.target.checked).catch((error: unknown) =>
                        console.error(error),
                      )
                    }
                    className="size-5 shrink-0"
                  />
                  <span className="flex min-w-0 grow flex-col">
                    <span className="truncate text-15 font-semibold">
                      {nameIn(pack.title) || pack.id}
                    </span>
                    <span className="text-12 text-muted">
                      {t('sourceEntries', { count: entries })}
                    </span>
                  </span>
                </Part>
              </li>
            );
          })}
        </ul>
        <Part
          as="button"
          type="button"
          name="button"
          onClick={onClose}
          className="flex h-control-lg items-center justify-center bg-strong px-4 text-15 font-semibold text-on-strong"
        >
          {t('done')}
        </Part>
      </div>
    </BottomSheet>
  );
}

export function LibraryPage() {
  const { topic } = useParams();
  // `/library` and a topic that is not one open the first topic.
  if (!isTopic(topic)) return <Navigate replace to={libraryPath(libraryTopics[0])} />;
  return <Topic key={topic} topic={topic} />;
}
