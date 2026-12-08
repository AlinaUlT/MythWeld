// CONT-03: the Quick rules page's route and frame.
// CONT-53: the page of ADR 013 item 18, top to bottom: the title, a search field, the topics as cards.
// A card opens its topic's window (CONT-54, which reads `topic` and `rule` in the address;
// CONT-127 draws them here: the topic's window, and over it the rule's). The
// search is `q` in the address and lists the rules by name, best match first, instead of the topics.
import { ChevronRight, Search, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { installedPacks } from '../content/packs';
import { usePacksInUse } from '../content/usePacksInUse';
import { SourceBadge } from '../library/SourceBadge';
import { RuleWindow } from '../quickRules/RuleWindow';
import { type RuleItem, TopicWindow } from '../quickRules/TopicWindow';
import {
  ruleEntry,
  ruleHits,
  ruleHref,
  topicCards,
  topicEntry,
  topicHref,
  topicRules,
} from '../quickRules/topics';
import { useSettings } from '../settings/useSettings';
import { nameIn } from '../sheet/names';
import { Page } from '../shell/Page';
import { paths } from '../shell/routes';
import { Part } from '../theme/Part';

export function QuickRulesPage() {
  const { t } = useTranslation('quickRules');
  const [params, setParams] = useSearchParams();
  // CONT-115: the topics and the search hold the books in use; a link still opens a rule.
  const packs = usePacksInUse();
  const query = params.get('q') ?? '';
  const searching = query.trim() !== '';
  const topics = topicCards(packs);
  // CONT-126: the search leaves out the other edition's copy, as the library does (CONT-58).
  const hits = ruleHits(packs, query, useSettings().preferEdition);

  /** Changes the search; an empty one leaves the address. */
  const type = (value: string) =>
    setParams(
      (before) => {
        const next = new URLSearchParams(before);
        if (value === '') next.delete('q');
        else next.set('q', value);
        return next;
      },
      { replace: true },
    );

  // CONT-127: the windows. The topic's rules come from the books in use; a rule named in the
  // address opens from any installed book, as a link must. Closing leaves `topic` and `rule`.
  const topicKey = params.get('topic') ?? '';
  const ruleId = params.get('rule') ?? '';
  const edition = useSettings().preferEdition;
  const everyPack = installedPacks().packs;
  const topic = topicKey === '' ? undefined : topicEntry(everyPack, topicKey);
  const rule = ruleId === '' ? undefined : ruleEntry(everyPack, ruleId);
  const rulesHere = topicKey === '' ? [] : topicRules(packs, topicKey, edition);
  const ruleTopicKey = rule?.type === 'rule' ? rule.topic : topicKey;
  const ruleTopic = topicEntry(everyPack, ruleTopicKey);
  const change = (edit: (next: URLSearchParams) => void) =>
    setParams(
      (before) => {
        const next = new URLSearchParams(before);
        edit(next);
        return next;
      },
      { replace: true },
    );
  const closeAll = () =>
    change((next) => {
      next.delete('topic');
      next.delete('rule');
    });
  const closeRule = () => change((next) => next.delete('rule'));

  return (
    <Page title={t('title')} back={paths.player}>
      <div className="px-4 pb-2">
        <Part as="label" name="field" className="flex h-control items-center gap-2 bg-surface px-3">
          <Search aria-hidden className="size-[18px] shrink-0 text-muted" />
          <input
            type="search"
            value={query}
            placeholder={t('search')}
            aria-label={t('search')}
            autoComplete="off"
            onChange={(event) => type(event.target.value)}
            className="min-w-0 grow bg-transparent text-16 text-text outline-none placeholder:text-muted [&::-webkit-search-cancel-button]:appearance-none"
          />
          {searching && (
            <button
              type="button"
              aria-label={t('clearSearch')}
              onClick={() => type('')}
              className="flex size-control shrink-0 items-center justify-center text-muted"
            >
              <X aria-hidden className="size-[18px]" />
            </button>
          )}
        </Part>
      </div>

      <div className="flex grow flex-col gap-2 px-4 pb-10">
        {searching ? (
          <>
            <p aria-live="polite" className="text-12 text-muted">
              {t('count', { count: hits.length })}
            </p>
            {hits.length === 0 && (
              <p className="text-15 text-muted">{t('noResults', { query: query.trim() })}</p>
            )}
            <ul aria-label={t('title')} className="flex flex-col gap-2">
              {hits.map(({ entity, pack, topic }) => (
                <li key={entity.id}>
                  <Part
                    as={Link}
                    to={ruleHref(topic.key, entity.id)}
                    name="card"
                    fill="card"
                    data-rule={entity.id}
                    className="flex min-h-control items-center gap-3 px-3.5 py-3"
                  >
                    <span className="flex min-w-0 grow flex-col gap-0.5">
                      <span className="flex items-center gap-2">
                        <b className="truncate text-16 font-bold">{nameIn(entity.name)}</b>
                        <SourceBadge pack={pack} />
                      </span>
                      <span className="text-13 text-muted">
                        {t('inTopic', { topic: topic.name })}
                      </span>
                    </span>
                    <ChevronRight aria-hidden className="size-[18px] shrink-0 text-muted" />
                  </Part>
                </li>
              ))}
            </ul>
          </>
        ) : topics.length === 0 ? (
          <p className="text-15 text-muted">{t('noTopics')}</p>
        ) : (
          <ul aria-label={t('topics')} className="flex flex-col gap-2">
            {topics.map((topic) => (
              <li key={topic.key}>
                <Part
                  as={Link}
                  to={topicHref(topic.key)}
                  name="card"
                  fill="card"
                  data-topic={topic.key}
                  className="flex min-h-control items-center gap-3 px-3.5 py-3"
                >
                  <b className="grow truncate text-16 font-bold">{topic.name}</b>
                  <ChevronRight aria-hidden className="size-[18px] shrink-0 text-muted" />
                </Part>
              </li>
            ))}
          </ul>
        )}
      </div>

      {topic !== undefined && (
        <TopicWindow
          topic={topic}
          rules={rulesHere as RuleItem[]}
          packs={everyPack}
          onClose={closeAll}
          onOpenRule={(item) => change((next) => next.set('rule', item.id))}
        />
      )}
      {rule !== undefined && (
        <RuleWindow
          rule={rule as RuleItem}
          topicName={ruleTopic === undefined ? ruleTopicKey : nameIn(ruleTopic.name)}
          packs={everyPack}
          onClose={closeRule}
          onBack={() => {
            change((next) => {
              next.delete('rule');
              next.set('topic', ruleTopicKey);
            });
          }}
        />
      )}
    </Page>
  );
}
