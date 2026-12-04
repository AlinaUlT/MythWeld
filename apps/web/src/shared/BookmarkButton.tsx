// CONT-55: the button that keeps an entry or a rule in Bookmarks, in the entry window and the rule
// window (ADR 013 items 6 and 17). A tap marks the id or unmarks it; the mark is a row on the
// device (`db/bookmarks.ts`). The button shows the stored state, never a guess: it reads the row
// when it opens and changes only after a write succeeds. A write that fails leaves it as it was and
// says so. Its text: the `bookmarkButton` namespace.
import { Bookmark } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { addBookmark, isBookmarked, removeBookmark } from '../db/bookmarks';
import type { BookmarkKind } from '../db/db';
import { Part } from '../theme/Part';

export interface BookmarkButtonProps {
  /** The id of the entry or rule to mark. */
  id: string;
  kind: BookmarkKind;
}

export function BookmarkButton({ id, kind }: BookmarkButtonProps) {
  const { t } = useTranslation('bookmarkButton');
  const [marked, setMarked] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let current = true;
    setFailed(false);
    isBookmarked(id).then(
      (found) => {
        if (current) setMarked(found);
      },
      () => {
        if (current) setMarked(false);
      },
    );
    return () => {
      current = false;
    };
  }, [id]);

  async function toggle() {
    const next = !marked;
    try {
      if (next) await addBookmark(id, kind);
      else await removeBookmark(id);
      setMarked(next);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }

  return (
    <>
      <Part
        as="button"
        type="button"
        name="icon-button"
        aria-label={t(marked ? 'remove' : 'add')}
        aria-pressed={marked}
        data-bookmark={marked ? 'on' : 'off'}
        onClick={toggle}
        className="flex size-control shrink-0 items-center justify-center text-text"
      >
        <Bookmark aria-hidden className={`size-5 ${marked ? 'fill-current' : ''}`} />
      </Part>
      {failed && (
        <span role="status" className="sr-only">
          {t('failed')}
        </span>
      )}
    </>
  );
}
