// CONT-42: one paragraph of an entry's or a rule's text where a word whose entry or rule exists is
// a link (ADR 013 item 18). Tapping it opens that entry, or that rule, in a floating window over
// the screen; a window opened from a window's text opens its links the same way, one over the
// other. A word with no target stays plain. Dice are tappable when the caller gives `onRoll`
// (CONT-19). The windows are drawn in a portal over everything. Its text: the `libEntry` namespace.
import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { type AppEntity, type InstalledPack, installedPacks } from '../content/packs';
import { shownValues } from '../i18n/numbers';
import { RuleWindow } from '../quickRules/RuleWindow';
import type { RuleItem } from '../quickRules/TopicWindow';
import { nameIn } from '../sheet/names';
import { libraryTopics } from '../shell/routes';
import { Part } from '../theme/Part';
import { splitDice } from './dice-text';
import { type LinkTarget, splitLinks, termIndexOf } from './term-links';
import { type TopicText, topicDef } from './topic';
import { EntryWindow } from './windows/EntryWindow';

export interface LinkedTextProps {
  text: string;
  /** The entry the text belongs to: it never links to itself. */
  ownId?: string;
  ruleset?: string;
  /** Makes the dice tappable. */
  onRoll?: (formula: string) => void;
  packs?: readonly InstalledPack[];
  className?: string;
}

function find(packs: readonly InstalledPack[], id: string) {
  for (const pack of packs) {
    const entity = pack.pack.entities.find((each) => each.id === id);
    if (entity !== undefined) return { entity, pack };
  }
  return undefined;
}

/** The name of a rule's topic; a topic with no entry shows its key. */
function topicNameOf(packs: readonly InstalledPack[], pack: InstalledPack, key: string) {
  const own = pack.pack.entities.filter(
    (entity) => entity.type === 'ruleTopic' && entity.key === key,
  );
  const any = packs.flatMap(({ pack: each }) =>
    each.entities.filter((entity) => entity.type === 'ruleTopic' && entity.key === key),
  );
  const topic = own[0] ?? any[0];
  return topic === undefined ? key : nameIn(topic.name) || key;
}

/** The window a link opens: the entry's, or the rule's. */
export function TargetWindow({
  target,
  packs,
  onClose,
}: {
  target: LinkTarget;
  packs: readonly InstalledPack[];
  onClose: () => void;
}) {
  const { i18n } = useTranslation();
  const found = find(packs, target.id);
  if (target.kind === 'rule' && found !== undefined && found.entity.type === 'rule') {
    const rule: RuleItem = found.entity;
    return (
      <RuleWindow
        rule={rule}
        topicName={topicNameOf(packs, found.pack, rule.topic)}
        packs={packs}
        onClose={onClose}
        onBack={onClose}
      />
    );
  }
  const entity: AppEntity | undefined = found?.entity;
  const topic =
    entity === undefined
      ? undefined
      : libraryTopics.find((each) => topicDef(each).includes(entity));
  const def = topicDef(topic ?? libraryTopics[0]);
  const say = ({ key, values }: TopicText) =>
    i18n.t(
      key as never,
      {
        ns: def.ns,
        ...shownValues(values, i18n.language),
      } as never,
    ) as unknown as string;
  return <EntryWindow entry={found} def={def} say={say} onClose={onClose} />;
}

export function LinkedText({
  text,
  ownId,
  ruleset,
  onRoll,
  packs = installedPacks().packs,
  className,
}: LinkedTextProps) {
  const { t } = useTranslation('libEntry');
  const [open, setOpen] = useState<LinkTarget>();
  const opener = useRef<HTMLElement | null>(null);
  const pieces = splitLinks(text, termIndexOf(packs), {
    ...(ownId !== undefined && { ownId }),
    ...(ruleset !== undefined && { ruleset }),
  });

  function close() {
    setOpen(undefined);
    window.requestAnimationFrame(() => opener.current?.focus());
  }

  return (
    <p className={className}>
      {pieces.map((piece, at) => {
        if (piece.kind === 'link') {
          return (
            <Part
              as="button"
              type="button"
              // biome-ignore lint/suspicious/noArrayIndexKey: the pieces never change order.
              key={at}
              name="chip"
              data-link={piece.target.id}
              aria-haspopup="dialog"
              aria-label={t(piece.target.kind === 'rule' ? 'openRule' : 'openEntry', {
                name: piece.text,
              })}
              onClick={(event) => {
                opener.current = event.currentTarget;
                setOpen(piece.target);
              }}
              className="font-semibold underline decoration-dotted underline-offset-4"
            >
              {piece.text}
            </Part>
          );
        }
        return splitDice(piece.text).map((part, inner) =>
          part.kind === 'text' || onRoll === undefined ? (
            // biome-ignore lint/suspicious/noArrayIndexKey: the pieces never change order.
            <span key={`${at}.${inner}`}>{part.text}</span>
          ) : (
            <Part
              as="button"
              type="button"
              // biome-ignore lint/suspicious/noArrayIndexKey: the pieces never change order.
              key={`${at}.${inner}`}
              name="chip"
              aria-label={t('rollDice', { formula: part.kind === 'dice' ? part.formula : '' })}
              data-dice={part.kind === 'dice' ? part.formula : undefined}
              onClick={() => part.kind === 'dice' && onRoll(part.formula)}
              className="mx-0.5 bg-soft px-1.5 font-bold underline decoration-dashed underline-offset-4"
            >
              {part.text}
            </Part>
          ),
        );
      })}
      {open !== undefined &&
        createPortal(
          <div className="relative z-30">
            <TargetWindow target={open} packs={packs} onClose={close} />
          </div>,
          document.body,
        )}
    </p>
  );
}
