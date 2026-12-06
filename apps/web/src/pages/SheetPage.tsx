// SHEET-30: the sheet's frame (board V3-Sheet, SPEC §7.2): the header pinned above, the dock pinned
// below, the open tab scrolling between them. The stored character is watched, so each change and
// each undo shows at once; its packs load into its content index, and `compute()` runs once per
// stored version. Play mode is on each time the sheet opens. A character that does not open, and
// a pack it names that is not on the device, are said, never thrown (SPEC §8.2). The tab is kept
// in the address (`?tab=`), so going back returns to it; a sideways swipe on the tab changes it.
import { compute } from '@grimoire/engine';
import { liveQuery } from 'dexie';
import { type PointerEvent, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams, useSearchParams } from 'react-router';
import { contentOf } from '../content/packs';
import { type OpenedCharacter, openCharacter } from '../db/characters';
import { BreakdownSheet } from '../shared/BreakdownSheet';
import { RollDialog } from '../shared/RollDialog';
import { ActionsMenu } from '../sheet/panels/ActionsMenu';
import { AddPanel } from '../sheet/panels/AddPanel';
import { CastPanel } from '../sheet/panels/CastPanel';
import { ChoicesPanel } from '../sheet/panels/ChoicesPanel';
import { NumberPad, type NumberPadMode } from '../sheet/panels/NumberPad';
import { RestPanel } from '../sheet/panels/RestPanel';
import { SheetAdd } from '../sheet/SheetAdd';
import { SheetContext, type SheetValue } from '../sheet/SheetContext';
import { SheetDice } from '../sheet/SheetDice';
import { SheetDock } from '../sheet/SheetDock';
import { SheetHeader } from '../sheet/SheetHeader';
import type { NumberFormat } from '../sheet/SheetNumber';
import { SectionList } from '../sheet/sections/SectionList';
import { SHEET_TABS, type SheetTabId, tabIdsOf, tabOf } from '../sheet/tabs';
import { useSwitchTimers } from '../sheet/useSwitchTimers';
import { Page } from '../shell/Page';
import { paths } from '../shell/routes';
import { type AppCharacter, type SheetSystem, sheetSystemOf } from '../systems';
import { Part } from '../theme/Part';
import { Slot } from '../theme/Slot';

/** How far a sideways swipe goes, in pixels, before it changes the tab. */
export const SWIPE_PX = 56;

/** What the sheet has open over it, if anything. */
type Open =
  | { kind: 'roll'; path: string }
  | { kind: 'breakdown'; path: string; format: NumberFormat | undefined }
  | { kind: 'numberPad'; mode: NumberPadMode }
  | { kind: 'cast'; spell: string; part: string | undefined }
  | { kind: 'rest' | 'actions' | 'choices' | 'add' };

type Loaded = { status: 'loading' } | { status: 'failed' } | OpenedCharacter;

/** The tab a swipe from `from` by `dx` and `dy` pixels moves to; the same tab when it is no swipe. */
export function swipedTab(
  from: SheetTabId,
  dx: number,
  dy: number,
  ids: readonly SheetTabId[] = tabIdsOf(),
): SheetTabId {
  if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < 2 * Math.abs(dy)) return from;
  const at = ids.indexOf(from);
  return ids[at + (dx < 0 ? 1 : -1)] ?? from;
}

function Message({ text }: { text: string }) {
  const { t } = useTranslation('sheet');
  return (
    <Page title={t('title')} back={paths.characters}>
      <p className="px-5 py-2 text-15 text-muted">{text}</p>
    </Page>
  );
}

function Frame({ character, system }: { character: AppCharacter; system: SheetSystem }) {
  const { t } = useTranslation('sheet');
  const [search, setSearch] = useSearchParams();
  const tab = tabOf(search.get('tab'), character.sections);
  const tabIds = tabIdsOf(character.sections);
  const [editing, setEditing] = useState(false);
  const [open, setOpen] = useState<Open | undefined>(undefined);
  const close = () => setOpen(undefined);
  const start = useRef<{ x: number; y: number } | undefined>(undefined);

  // The index changes only with the packs; `compute()` only with the stored character.
  const packs = character.packs.join('\n');
  // biome-ignore lint/correctness/useExhaustiveDependencies: `packs` stands for `character.packs`.
  const content = useMemo(() => contentOf(character), [character.system, packs]);
  const computed = useMemo(
    () => compute(character, content.index, system.module),
    [character, content, system],
  );

  const sheet: SheetValue = {
    character,
    content,
    computed,
    system,
    editing,
    roll: (path) => setOpen({ kind: 'roll', path }),
    breakdown: (path, format) => setOpen({ kind: 'breakdown', path, format }),
    cast: (spell, part) => setOpen({ kind: 'cast', spell, part }),
  };

  useSwitchTimers(sheet);

  const showTab = (next: SheetTabId) => {
    if (next === tab) return;
    setSearch(next === 'main' ? {} : { tab: next }, { replace: true });
  };

  const sections = SHEET_TABS.find(({ id }) => id === tab)?.sections ?? [];
  const custom = character.sections.some(({ id }) => id === tab);

  return (
    <SheetContext value={sheet}>
      <Slot name="character-page" className="relative flex h-dvh flex-col overflow-hidden">
        <SheetHeader
          onChoices={() => setOpen({ kind: 'choices' })}
          onRest={() => setOpen({ kind: 'rest' })}
          onEdit={() => setEditing((on) => !on)}
          onActions={() => setOpen({ kind: 'actions' })}
        />
        <main
          id="sheet-tab-panel"
          role="tabpanel"
          aria-labelledby={`sheet-tab-${tab}`}
          className="flex min-h-0 grow touch-pan-y flex-col gap-3.5 overflow-y-auto px-4 py-3"
          onPointerDown={(event: PointerEvent) => {
            start.current = { x: event.clientX, y: event.clientY };
          }}
          onPointerUp={(event: PointerEvent) => {
            const from = start.current;
            start.current = undefined;
            if (from !== undefined) {
              showTab(swipedTab(tab, event.clientX - from.x, event.clientY - from.y, tabIds));
            }
          }}
          onPointerCancel={() => {
            start.current = undefined;
          }}
        >
          {content.notInstalled.map((id) => (
            <Part
              key={id}
              name="panel"
              role="alert"
              className="bg-warn-bg px-3 py-2 text-14 text-warn-text"
            >
              {t('notInstalled', { id })}
            </Part>
          ))}
          {custom && <SectionList id={tab} />}
          {sections.map((Section, at) => (
            // A tab's sections are fixed, so their place is their key.
            // biome-ignore lint/suspicious/noArrayIndexKey: the list never changes order.
            <Section key={at} />
          ))}
        </main>
        <SheetDock
          tab={tab}
          sections={character.sections}
          onTab={showTab}
          onNumberPad={(mode) => setOpen({ kind: 'numberPad', mode })}
        />
        <SheetDice />
        <SheetAdd onAdd={() => setOpen({ kind: 'add' })} />
        {open?.kind === 'roll' && <RollDialog path={open.path} onClose={close} />}
        {open?.kind === 'breakdown' && (
          <BreakdownSheet path={open.path} format={open.format} onClose={close} />
        )}
        {open?.kind === 'numberPad' && <NumberPad mode={open.mode} onClose={close} />}
        {open?.kind === 'cast' && <CastPanel spell={open.spell} part={open.part} onClose={close} />}
        {open?.kind === 'rest' && <RestPanel onClose={close} />}
        {open?.kind === 'actions' && <ActionsMenu onClose={close} />}
        {open?.kind === 'choices' && <ChoicesPanel onClose={close} />}
        {open?.kind === 'add' && <AddPanel onClose={close} />}
      </Slot>
    </SheetContext>
  );
}

export function SheetPage() {
  const { t } = useTranslation('sheet');
  const { id = '' } = useParams();
  const [loaded, setLoaded] = useState<Loaded>({ status: 'loading' });

  useEffect(() => {
    setLoaded({ status: 'loading' });
    const watched = liveQuery(() => openCharacter(id)).subscribe({
      next: setLoaded,
      error: (error: unknown) => {
        console.error(error);
        setLoaded({ status: 'failed' });
      },
    });
    return () => watched.unsubscribe();
  }, [id]);

  if ('status' in loaded) {
    // While the row is read, the frame of a page shows, with nothing in it.
    if (loaded.status === 'loading') return <Page title={t('title')} back={paths.characters} />;
    return <Message text={t('failed')} />;
  }
  if (!loaded.ok) {
    return (
      <Message text={t(loaded.code === 'notFound' ? 'notFound' : `unopened.${loaded.code}`)} />
    );
  }
  const system = sheetSystemOf(loaded.value);
  if (system === undefined) return <Message text={t('noSheet')} />;
  return <Frame character={loaded.value} system={system} />;
}
