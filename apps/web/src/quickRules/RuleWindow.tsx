// CONT-54: a rule opens in a floating window over its topic's (ADR 013 item 18, board
// `QuickRule`): its name and close; a small box with its topic, a link back, and its source; a
// one-line summary; the full text. The screen behind, the topic's window included, is dimmed.
// CONT-55: the bookmark button sits before Close. CONT-42: a word in its text whose entry or rule
// exists is a link. Its text: the `rulesRule` namespace.
import { useTranslation } from 'react-i18next';
import { descriptionOf } from '../content/descriptions';
import { useOverlay } from '../content/overlays';
import type { InstalledPack } from '../content/packs';
import { LinkedText } from '../library/LinkedText';
import { BookmarkButton } from '../shared/BookmarkButton';
import { Part } from '../theme/Part';
import { type RuleItem, RulesWindow, SourceBadge } from './TopicWindow';

export interface RuleWindowProps {
  rule: RuleItem;
  /** The name of the rule's topic; a topic with no entry shows its key. */
  topicName: string;
  packs?: readonly InstalledPack[];
  onClose: () => void;
  /** The topic link: closes this window and leaves the topic's. */
  onBack: () => void;
}

export function RuleWindow({ rule, topicName, packs, onClose, onBack }: RuleWindowProps) {
  const { t, i18n } = useTranslation('rulesRule');
  useOverlay(i18n.language, [rule.id]);
  const { name, summary, text } = descriptionOf(rule, i18n.language, packs);
  return (
    <RulesWindow
      title={name}
      onClose={onClose}
      over
      actions={<BookmarkButton id={rule.id} kind="rule" />}
    >
      <Part
        name="chip"
        className="flex h-[34px] shrink-0 items-center gap-2 bg-soft px-2.5 text-14"
      >
        <i>{t('topic')}</i>
        <button
          type="button"
          onClick={onBack}
          className="font-semibold underline decoration-dotted underline-offset-[3px]"
        >
          {topicName}
        </button>
        <span className="grow" />
        <SourceBadge entity={rule} packs={packs} />
      </Part>
      {summary !== undefined && <p className="text-15 italic">{summary}</p>}
      {text === undefined ? (
        <p className="text-14 text-muted">{t('noText')}</p>
      ) : (
        <LinkedText
          text={text}
          ownId={rule.id}
          {...(packs !== undefined && { packs })}
          className="text-16 leading-26 whitespace-pre-line"
        />
      )}
    </RulesWindow>
  );
}
