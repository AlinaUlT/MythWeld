// CONT-03: the Bookmarks page's route and frame.
// CONT-56: the page of ADR 013 item 17, newest first: one card for each bookmark (CONT-55) with its
// name, its source and its kind, opening the entry's or the rule's window; a button on the card
// removes the bookmark. The rows are watched, so a bookmark made or removed elsewhere shows at
// once. An id no installed pack holds stays listed as "Missing: <id>" so it can be removed.
import { liveQuery } from 'dexie';
import { ChevronRight, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { type BookmarkItem, itemsOf } from '../bookmarks/items';
import { installedPacks } from '../content/packs';
import { listBookmarks, removeBookmark } from '../db/bookmarks';
import { SourceBadge } from '../library/SourceBadge';
import { topicCards } from '../quickRules/topics';
import { Page } from '../shell/Page';
import { paths } from '../shell/routes';
import { Part } from '../theme/Part';

type State =
  | { status: 'loading' }
  | { status: 'failed' }
  | { status: 'ready'; rows: BookmarkItem[] };

export function BookmarksPage() {
  const { t, i18n } = useTranslation('bookmarks');
  const [state, setState] = useState<State>({ status: 'loading' });
  const [removeFailed, setRemoveFailed] = useState(false);
  const packs = installedPacks().packs;

  useEffect(() => {
    const watched = liveQuery(() => listBookmarks()).subscribe({
      next: (rows) => setState({ status: 'ready', rows: itemsOf(rows, installedPacks().packs) }),
      error: (error: unknown) => {
        console.error(error);
        setState({ status: 'failed' });
      },
    });
    return () => watched.unsubscribe();
  }, []);

  async function remove(id: string) {
    try {
      await removeBookmark(id);
      setRemoveFailed(false);
    } catch {
      setRemoveFailed(true);
    }
  }

  const topics = new Map(topicCards(packs).map((card) => [card.key, card.name]));
  /** The second line: the library topic of an entry, or "Quick rules" and the rule's topic. */
  const kindLine = ({ row, found }: BookmarkItem): string | undefined => {
    if (found === undefined) return undefined;
    if (row.kind === 'entry') return i18n.t(`library:topics.${found.topic}` as never);
    return `${t('rule')} · ${topics.get(found.topic) ?? found.topic}`;
  };

  return (
    <Page title={t('title')} back={paths.player}>
      <div className="flex grow flex-col gap-2 px-4 pb-10">
        {state.status === 'failed' && <p className="text-15 text-muted">{t('failed')}</p>}
        {state.status === 'ready' && state.rows.length === 0 && (
          <p className="text-15 text-muted">{t('empty')}</p>
        )}
        {state.status === 'ready' && state.rows.length > 0 && (
          <>
            <p aria-live="polite" className="text-12 text-muted">
              {t('count', { count: state.rows.length })}
            </p>
            <ul aria-label={t('list')} className="flex flex-col gap-2">
              {state.rows.map((item) => {
                const { row, found } = item;
                const name = found?.name ?? t('missing', { id: row.id });
                const line = kindLine(item);
                const body = (
                  <>
                    <span className="flex min-w-0 grow flex-col gap-0.5">
                      <span className="flex items-center gap-2">
                        <b className="truncate text-16 font-bold">{name}</b>
                        {found !== undefined && <SourceBadge pack={found.pack} />}
                      </span>
                      {line !== undefined && <span className="text-13 text-muted">{line}</span>}
                    </span>
                    {found !== undefined && (
                      <ChevronRight aria-hidden className="size-[18px] shrink-0 text-muted" />
                    )}
                  </>
                );
                return (
                  <li key={row.id} className="flex items-center gap-1" data-bookmark-id={row.id}>
                    {found === undefined ? (
                      <Part
                        as="div"
                        name="card"
                        fill="card"
                        data-missing
                        className="flex min-h-control min-w-0 grow items-center gap-3 px-3.5 py-3"
                      >
                        {body}
                      </Part>
                    ) : (
                      <Part
                        as={Link}
                        to={found.href}
                        name="card"
                        fill="card"
                        className="flex min-h-control min-w-0 grow items-center gap-3 px-3.5 py-3"
                      >
                        {body}
                      </Part>
                    )}
                    <Part
                      as="button"
                      type="button"
                      name="icon-button"
                      aria-label={t('remove', { name })}
                      onClick={() => remove(row.id)}
                      className="flex size-control shrink-0 items-center justify-center text-muted"
                    >
                      <X aria-hidden className="size-[18px]" />
                    </Part>
                  </li>
                );
              })}
            </ul>
          </>
        )}
        {removeFailed && (
          <p role="status" className="text-13 text-muted">
            {t('removeFailed')}
          </p>
        )}
      </div>
    </Page>
  );
}
