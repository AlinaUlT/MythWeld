// CONT-19: the window an entry opens in over its list (ADR 012 items 1 and 4, ADR 013 item 6, board
// `V3-Entry`), top to bottom: the name, the name in the other language under it, the source badge,
// Share and Close; a small top part with the type line and the properties box (the topic gives
// both); the full text, where each die ("1d10") is tappable and rolls (SHEET-39's dialog, for no
// character); "See full description" with the text's source named (ADR 011). There is no "Damage
// dice" list: the text already says how an entry grows. The list under the window is not touched, so
// closing it returns to the same place. CONT-55: the bookmark button sits next to Share. CONT-42: a
// word whose entry or rule exists is a link (`LinkedText`). The homebrew copy and edit
// in "⋯" are phase 5. CONT-45: a topic may add a part of its own under the text (`extra`). Its text: the `libEntry` namespace.
import { Share2, X } from 'lucide-react';
import { type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { descriptionOf, type EntryDescription, translationOf } from '../../content/descriptions';
import { useOverlay } from '../../content/overlays';
import type { AppEntity } from '../../content/packs';
import { BookmarkButton } from '../../shared/BookmarkButton';
import { Chevron } from '../../shared/Chevron';
import { sourceLine } from '../../shared/Description';
import { useEscapeClose } from '../../shared/escape';
import { SwitchRow } from '../../sheet/SwitchRow';
import { Part } from '../../theme/Part';
import { EnBadge } from '../EnBadge';
import { LinkedText } from '../LinkedText';
import { type Listed, lookupFor, nameOf } from '../list';
import { SourceBadge } from '../SourceBadge';
import type { TopicDef, TopicText } from '../topic';
import { FormulaRoll } from './FormulaRoll';

/** The name in a language other than the app's, when the entry has one. */
function otherName(name: Readonly<Partial<Record<string, string>>>, language: string) {
  const shown = name[language] !== undefined ? language : 'en';
  return Object.entries(name).find(([key, value]) => key !== shown && value !== undefined)?.[1];
}

/** The entry's text: a paragraph for each line, each die tappable. */
function Text({
  text,
  onRoll,
  entity,
}: {
  text: string;
  onRoll: (formula: string) => void;
  entity?: AppEntity;
}) {
  return (
    <div className="flex flex-col gap-3">
      {text
        .split('\n')
        .filter((line) => line.trim() !== '')
        .map((line, at) => (
          <LinkedText
            // biome-ignore lint/suspicious/noArrayIndexKey: the lines never change order.
            key={at}
            text={line}
            onRoll={onRoll}
            {...(entity !== undefined && { ownId: entity.id, ruleset: entity.ruleset })}
            className="text-16 leading-relaxed"
          />
        ))}
    </div>
  );
}

/** The text of the entry, and "See full description": the source it was taken from, named. */
function Body({
  description,
  onRoll,
  entity,
}: {
  description: EntryDescription;
  onRoll: (formula: string) => void;
  entity?: AppEntity;
}) {
  const { t } = useTranslation('description');
  const [full, setFull] = useState(true);
  const id = useId();
  const { summary, text, source } = description;
  return (
    <div className="flex flex-col gap-3">
      {summary !== undefined && text !== undefined && (
        <Text text={summary} onRoll={onRoll} {...(entity !== undefined && { entity })} />
      )}
      {text === undefined && summary !== undefined && (
        <Text text={summary} onRoll={onRoll} {...(entity !== undefined && { entity })} />
      )}
      {text === undefined && summary === undefined && (
        <p className="text-14 text-muted">{t('noText')}</p>
      )}
      <button
        type="button"
        aria-expanded={full}
        aria-controls={id}
        onClick={() => setFull(!full)}
        className="flex min-h-control items-center gap-3 bg-soft px-4 text-left text-15 font-semibold"
      >
        <span className="grow">{t('seeFull')}</span>
        <Chevron open={full} />
      </button>
      <div id={id} className="flex flex-col gap-3">
        {full && text !== undefined && (
          <Text text={text} onRoll={onRoll} {...(entity !== undefined && { entity })} />
        )}
        {full && (
          <>
            <p className="text-12 text-muted">{sourceLine(source, t)}</p>
            {source.kind === 'pack' && source.attribution !== undefined && (
              <p className="wrap-anywhere text-12 text-muted">{source.attribution}</p>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export interface EntryWindowProps {
  /** The entry; none when the address names one the library does not hold (SPEC §8.2). */
  entry: Listed | undefined;
  def: TopicDef;
  say: (text: TopicText) => string;
  onClose: () => void;
}

export function EntryWindow({ entry, def, say, onClose }: EntryWindowProps) {
  const { t, i18n } = useTranslation('libEntry');
  const { t: tCommon } = useTranslation();
  const titleId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [rolling, setRolling] = useState<string>();
  const [shared, setShared] = useState<'' | 'copied' | 'failed'>('');
  // RU-26: "Show original" is for this window only; it is not stored.
  const [original, setOriginal] = useState(false);
  useEscapeClose(onClose, rolling === undefined);
  useEffect(() => rootRef.current?.querySelector<HTMLElement>('[data-close]')?.focus(), []);

  useOverlay(i18n.language, [entry?.entity.id]);
  const description =
    entry === undefined ? undefined : descriptionOf(entry.entity, i18n.language, [entry.pack]);
  const translation = entry === undefined ? undefined : translationOf(entry.entity, i18n.language);
  const english =
    entry !== undefined && original && translation?.translated
      ? descriptionOf(entry.entity, 'en', [entry.pack])
      : undefined;
  // Only the two texts change: the name and the source line stay in the app's language.
  const shown =
    description === undefined || english === undefined
      ? description
      : {
          ...description,
          ...(english.summary !== undefined && { summary: english.summary }),
          ...(english.text !== undefined && { text: english.text }),
        };
  const name = entry === undefined ? t('notFoundTitle') : nameOf(entry.entity);
  const other = entry === undefined ? undefined : otherName(entry.entity.name, i18n.language);
  const typeLine =
    entry === undefined ? undefined : def.typeLine?.(entry.entity, lookupFor(entry.pack));
  const properties =
    entry === undefined ? [] : (def.properties?.(entry.entity, lookupFor(entry.pack)) ?? []);

  async function share() {
    const data = { title: name, url: window.location.href };
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share(data);
        setShared('');
      } else {
        await navigator.clipboard.writeText(data.url);
        setShared('copied');
      }
    } catch (error) {
      // Closing the share sheet is a choice, not a failure.
      setShared(error instanceof DOMException && error.name === 'AbortError' ? '' : 'failed');
    }
  }

  const button = (label: string, icon: ReactNode, onClick: () => void, closes = false) => (
    <Part
      as="button"
      type="button"
      name="icon-button"
      data-close={closes ? '' : undefined}
      aria-label={label}
      onClick={onClick}
      className="flex size-control shrink-0 items-center justify-center text-text"
    >
      {icon}
    </Part>
  );

  return (
    <div ref={rootRef} className="fixed inset-0 z-10 flex flex-col justify-end">
      <button
        type="button"
        aria-label={tCommon('close')}
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 bg-scrim"
      />
      <Part
        name="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-testid="entry-window"
        className="relative flex max-h-[calc(100dvh-3.5rem)] min-h-[calc(100dvh-3.5rem)] flex-col bg-surface"
      >
        <header className="flex shrink-0 items-start gap-0.5 py-2 pr-1 pl-5">
          <span className="flex min-w-0 grow flex-col gap-0.5 pt-1">
            <h2 id={titleId} className="font-heading text-28 leading-tight font-bold">
              {name}
            </h2>
            {other !== undefined && <span className="text-14 text-muted">{other}</span>}
            {entry !== undefined && (
              <span className="mt-1 flex gap-1.5">
                <SourceBadge pack={entry.pack} />
                {translation?.untranslated && <EnBadge />}
              </span>
            )}
          </span>
          {entry !== undefined &&
            button(t('share'), <Share2 aria-hidden className="size-5" />, share)}
          {entry !== undefined && <BookmarkButton id={entry.entity.id} kind="entry" />}
          {button(tCommon('close'), <X aria-hidden className="size-[22px]" />, onClose, true)}
        </header>

        <div className="flex min-h-0 grow flex-col gap-4 overflow-y-auto px-5 pt-1 pb-6">
          {shared !== '' && (
            <p role="status" className="text-13 text-muted">
              {t(shared === 'copied' ? 'linkCopied' : 'shareFailed')}
            </p>
          )}
          {entry === undefined && <p className="text-15 text-muted">{t('notFound')}</p>}

          {(typeLine !== undefined || properties.length > 0) && (
            <Part name="card" fill="card" className="flex flex-col overflow-hidden bg-soft">
              {typeLine !== undefined && (
                <p className="px-3 py-2 text-14 italic">{say(typeLine)}</p>
              )}
              {properties.length > 0 && (
                <dl className="grid grid-cols-2 border-t border-line">
                  {properties.map((property, at) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: a topic's properties are a fixed list.
                    <div key={at} className="flex flex-col px-3 py-1.5">
                      <dt className="text-11 tracking-wide text-muted uppercase">
                        {say(property.label)}
                      </dt>
                      <dd className="text-14 font-semibold">{say(property.value)}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </Part>
          )}

          {translation?.translated && (
            <SwitchRow label={t('showOriginal')} on={original} onChange={setOriginal} />
          )}
          {shown !== undefined && (
            <Body
              description={shown}
              onRoll={setRolling}
              {...(entry !== undefined && { entity: entry.entity })}
            />
          )}
          {entry !== undefined && def.extra !== undefined && <def.extra entry={entry} />}
        </div>
      </Part>

      {rolling !== undefined && (
        <FormulaRoll formula={rolling} label={name} onClose={() => setRolling(undefined)} />
      )}
    </div>
  );
}
