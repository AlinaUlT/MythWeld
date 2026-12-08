import {
  LOCALE_OVERLAY_SCHEMA_VERSION,
  type LocaleOverlay,
  localeOverlaySchema,
  parseEntityId,
} from '@grimoire/schema';

// RU-24: the source of a Russian overlay and the check that builds it. A source file is
// `overlays/ru/<pack>/<group>.json`: entity id -> field -> Russian text (the `texts` of a
// `LocaleOverlay`). Pure: `files.ts` reads and writes, this file only decides.

/** The top-level fields an overlay may text, until RU-58 lets it key a nested text. */
export const OVERLAY_FIELDS = ['text', 'summary'] as const;

/** The entity fields the check needs: its type and the fields that hold a text. */
export interface OverlayEntity {
  readonly id: string;
  readonly type: string;
  readonly [field: string]: unknown;
}

/** One thing the check refused. `id` and `field` are set when the problem is one text's. */
export interface OverlayProblem {
  readonly id?: string;
  readonly field?: string;
  readonly message: string;
}

/**
 * A check of one Russian text against its English one, returned as messages. RU-02's glossary check
 * is one (`glossaryTextCheck`); `runOverlays` runs it on every file.
 */
export type TextCheck = (
  id: string,
  field: string,
  text: string,
  english: string,
) => readonly string[];

export interface OverlayBuild {
  /** The built overlay, or `undefined` when there are problems. */
  readonly overlay: LocaleOverlay | undefined;
  readonly problems: OverlayProblem[];
}

function hasEnglishText(entity: OverlayEntity, field: string): boolean {
  const value = entity[field];
  if (typeof value !== 'object' || value === null) return false;
  const en = (value as { en?: unknown }).en;
  return typeof en === 'string' && /\S/.test(en);
}

function englishOf(entity: OverlayEntity, field: string): string {
  return ((entity[field] as { en?: string } | undefined)?.en ?? '').toString();
}

/**
 * Checks one source file against its pack's entities and builds the overlay. Every id is an
 * entity of the pack, every field is one of `OVERLAY_FIELDS` the entity has an English text for,
 * no text is empty, and `textCheck` has nothing to say about it.
 */
export function buildOverlay(
  packId: string,
  source: unknown,
  entities: readonly OverlayEntity[],
  textCheck?: TextCheck,
): OverlayBuild {
  const problems: OverlayProblem[] = [];
  if (typeof source !== 'object' || source === null || Array.isArray(source)) {
    return { overlay: undefined, problems: [{ message: 'The file is not an object of ids.' }] };
  }
  const byId = new Map(entities.map((entity) => [entity.id, entity]));
  const texts: Record<string, Record<string, string>> = {};
  for (const [id, fields] of Object.entries(source)) {
    if (parseEntityId(id)?.pack !== packId || !byId.has(id)) {
      problems.push({ id, message: `Is not an entity of the pack "${packId}".` });
      continue;
    }
    if (typeof fields !== 'object' || fields === null || Array.isArray(fields)) {
      problems.push({ id, message: 'Is not an object of fields.' });
      continue;
    }
    const entity = byId.get(id) as OverlayEntity;
    const kept: Record<string, string> = {};
    for (const [field, text] of Object.entries(fields)) {
      if (!(OVERLAY_FIELDS as readonly string[]).includes(field)) {
        problems.push({ id, field, message: `Is not a field an overlay may text.` });
      } else if (!hasEnglishText(entity, field)) {
        problems.push({ id, field, message: `The ${entity.type} has no "${field}" text.` });
      } else if (typeof text !== 'string' || !/\S/.test(text)) {
        problems.push({ id, field, message: 'The text is empty.' });
      } else {
        for (const message of textCheck?.(id, field, text, englishOf(entity, field)) ?? []) {
          problems.push({ id, field, message });
        }
        kept[field] = text;
      }
    }
    if (Object.keys(kept).length === 0 && Object.keys(fields).length === 0) {
      problems.push({ id, message: 'Has no field.' });
    }
    if (Object.keys(kept).length > 0) texts[id] = kept;
  }
  if (problems.length > 0) return { overlay: undefined, problems };
  const parsed = localeOverlaySchema.safeParse({
    schemaVersion: LOCALE_OVERLAY_SCHEMA_VERSION,
    packId,
    locale: 'ru',
    texts,
  });
  if (!parsed.success) {
    return {
      overlay: undefined,
      problems: parsed.error.issues.map((issue) => ({
        message: `${issue.path.join('.')}: ${issue.message}`,
      })),
    };
  }
  return { overlay: parsed.data, problems };
}

/** A built overlay as file text: the header on top, then one entity to a line, for a clean diff. */
export function overlayFileText(overlay: LocaleOverlay): string {
  const { texts, ...header } = overlay;
  const top = JSON.stringify(header).slice(0, -1);
  const lines = Object.entries(texts).map(
    ([id, fields]) => `${JSON.stringify(id)}:${JSON.stringify(fields)}`,
  );
  return `${top},"texts":{${lines.length > 0 ? `\n${lines.join(',\n')}\n` : ''}}}\n`;
}

/** One type's count: entities that have an English text, and how many have a Russian one. */
export interface TypeCoverage {
  readonly type: string;
  readonly withText: number;
  readonly without: number;
}

/** Coverage per type of one pack: an entity counts when it has a `text`; the overlays' ids tell. */
export function overlayCoverage(
  entities: readonly OverlayEntity[],
  overlays: readonly LocaleOverlay[],
): TypeCoverage[] {
  const done = new Set(overlays.flatMap((overlay) => Object.keys(overlay.texts)));
  const byType = new Map<string, { withText: number; without: number }>();
  for (const entity of entities) {
    if (!hasEnglishText(entity, 'text')) continue;
    const row = byType.get(entity.type) ?? { withText: 0, without: 0 };
    if (done.has(entity.id)) row.withText += 1;
    else row.without += 1;
    byType.set(entity.type, row);
  }
  return [...byType]
    .map(([type, row]) => ({ type, ...row }))
    .sort((a, b) => a.type.localeCompare(b.type));
}

/** The coverage as one line: "srd-2014: 0 / 1234 entities with a Russian text (spell 0 / 319, ...)". */
export function coverageLine(packId: string, rows: readonly TypeCoverage[]): string {
  const done = rows.reduce((n, row) => n + row.withText, 0);
  const all = rows.reduce((n, row) => n + row.withText + row.without, 0);
  const parts = rows.map((row) => `${row.type} ${row.withText} / ${row.withText + row.without}`);
  return `${packId}: ${done} / ${all} entities with a Russian text (${parts.join(', ')})`;
}
