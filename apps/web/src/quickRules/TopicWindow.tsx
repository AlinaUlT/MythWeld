// CONT-54: a Quick rules topic opens in a floating window (ADR 013 item 18, board `QuickRule`):
// its name, share and close; its short introduction; its rules as cards, each with an icon, its
// name and its source. `RulesWindow` is the shell both windows draw: a floating panel that
// leaves a strip of the screen above it, over a dimmed screen. Its text: the `rulesTopic`
// namespace.
import {
  BookOpen,
  Boxes,
  ChevronRight,
  Cloud,
  Dices,
  Footprints,
  Hand,
  Heart,
  Layers,
  type LucideIcon,
  Paperclip,
  ScrollText,
  Share2,
  ShieldAlert,
  Shirt,
  Sparkles,
  Star,
  Swords,
  Timer,
  User,
  X,
  Zap,
} from 'lucide-react';
import { type ReactNode, useId } from 'react';
import { useTranslation } from 'react-i18next';
import { type Described, descriptionOf } from '../content/descriptions';
import { useOverlay } from '../content/overlays';
import { type InstalledPack, installedPacks } from '../content/packs';
import { useEscapeClose } from '../shared/escape';
import { Part } from '../theme/Part';

/** A rule as a window needs it: its words and source, the topic it sits under, an icon key. */
export type RuleItem = Described & { topic: string; icon?: string };

/**
 * CONT-118: the picture of each icon key a rule carries (the importer's `RULE_ICON_OF_TOPIC`). A
 * key not listed here, or a rule with none, draws the generic scroll.
 */
const RULE_ICONS: Readonly<Record<string, LucideIcon>> = {
  move: Footprints,
  action: Zap,
  bonusAction: Timer,
  reaction: Hand,
  combat: Swords,
  interaction: Boxes,
  environment: Cloud,
  damage: Dices,
  health: Heart,
  ability: Star,
  origin: User,
  condition: ShieldAlert,
  feature: Sparkles,
  spell: BookOpen,
  multiclass: Layers,
  equipment: Shirt,
  appendix: Paperclip,
  glossary: ScrollText,
};

/** The icon of a rule's key. */
export function ruleIcon(key: string | undefined): LucideIcon {
  return (key !== undefined && RULE_ICONS[key]) || ScrollText;
}

/** The source of an entry as a small marker: the book it names, as the pack words it. */
export function SourceBadge({
  entity,
  packs = installedPacks().packs,
}: {
  entity: Described;
  packs?: readonly InstalledPack[];
}) {
  const { i18n } = useTranslation();
  const { source } = descriptionOf(entity, i18n.language, packs);
  const label = source.kind === 'pack' ? source.book : entity.source.pack;
  return (
    <Part
      as="span"
      name="chip"
      className="inline-flex h-5 shrink-0 items-center border border-muted px-[7px] text-12 font-semibold text-muted"
    >
      {label}
    </Part>
  );
}

function RuleGlyph({ icon }: { icon: string | undefined }) {
  const Icon = ruleIcon(icon);
  return <Icon className="size-[18px]" />;
}

export interface RulesWindowProps {
  title: string;
  onClose: () => void;
  /** The buttons between the title and Close: share, bookmark. */
  actions?: ReactNode;
  /** Dims the screen harder, for a window over another window. */
  over?: boolean;
  children: ReactNode;
}

export function RulesWindow({ title, onClose, actions, over = false, children }: RulesWindowProps) {
  const { t } = useTranslation();
  const titleId = useId();
  useEscapeClose(onClose);
  return (
    <div className={`fixed inset-0 ${over ? 'z-20' : 'z-10'}`}>
      <button
        type="button"
        aria-label={t('close')}
        tabIndex={-1}
        onClick={onClose}
        className={`absolute inset-0 ${over ? 'bg-scrim-high' : 'bg-scrim-mid'}`}
      />
      <Part
        name="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="absolute inset-x-0 top-10 bottom-0 flex flex-col gap-2 bg-surface px-4 pt-2 pb-3"
      >
        <header className="flex shrink-0 items-center">
          <h2 id={titleId} className="min-w-0 grow font-heading text-28 leading-tight font-bold">
            {title}
          </h2>
          {actions}
          <Part
            as="button"
            type="button"
            name="icon-button"
            aria-label={t('close')}
            onClick={onClose}
            className="flex size-control shrink-0 items-center justify-center text-text"
          >
            <X aria-hidden className="size-5" />
          </Part>
        </header>
        <div className="flex min-h-0 grow flex-col gap-2 overflow-y-auto">{children}</div>
      </Part>
    </div>
  );
}

export interface TopicWindowProps {
  topic: Described;
  /** The topic's rules, in the order the pack lists them. */
  rules: readonly RuleItem[];
  packs?: readonly InstalledPack[];
  onClose: () => void;
  onOpenRule: (rule: RuleItem) => void;
}

export function TopicWindow({ topic, rules, packs, onClose, onOpenRule }: TopicWindowProps) {
  const { t, i18n } = useTranslation('rulesTopic');
  useOverlay(i18n.language, [topic.id]);
  const name = descriptionOf(topic, i18n.language, packs).name;
  const intro = descriptionOf(topic, i18n.language, packs).text;
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const share = () => {
    navigator.share({ title: name, ...(intro !== undefined && { text: intro }) }).catch(() => {
      // The person closed the share sheet: nothing to do.
    });
  };
  return (
    <RulesWindow
      title={name}
      onClose={onClose}
      actions={
        canShare && (
          <Part
            as="button"
            type="button"
            name="icon-button"
            aria-label={t('share')}
            onClick={share}
            className="flex size-control shrink-0 items-center justify-center text-text"
          >
            <Share2 aria-hidden className="size-5" />
          </Part>
        )
      }
    >
      {intro !== undefined && <p className="text-15 leading-22 text-muted">{intro}</p>}
      {rules.length === 0 ? (
        <p className="text-14 text-muted">{t('empty')}</p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {rules.map((rule) => (
            <li key={rule.id}>
              <Part
                as="button"
                type="button"
                name="card"
                fill="card"
                onClick={() => onOpenRule(rule)}
                className="flex h-[54px] w-full items-center gap-3 px-3 text-left"
              >
                <span
                  aria-hidden
                  className="flex size-[34px] shrink-0 items-center justify-center rounded-pill bg-soft"
                >
                  <RuleGlyph icon={rule.icon} />
                </span>
                <b className="min-w-0 grow truncate">
                  {descriptionOf(rule, i18n.language, packs).name}
                </b>
                <SourceBadge entity={rule} packs={packs} />
                <ChevronRight aria-hidden className="size-[18px] shrink-0 text-muted" />
              </Part>
            </li>
          ))}
        </ul>
      )}
    </RulesWindow>
  );
}
