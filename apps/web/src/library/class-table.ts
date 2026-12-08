// CONT-45: a class's level table, as the library's class window draws it. Pure: the class and the
// entries of its pack go in; the columns and rows come out. The class's own columns are its
// `levels[].table` keys, in the order they first appear; the spellcasting columns are what its
// `spellcasting` holds. Nothing here names a game's class, column or spell level.
import type { AppEntity } from '../content/packs';
import { nameIn } from '../sheet/names';
import { proficiencyBonusAt } from '../systems';
import type { TopicText } from './topic';

export type ClassEntity = Extract<AppEntity, { type: 'class' }>;
export type SubclassEntity = Extract<AppEntity, { type: 'subclass' }>;

/** What a cell holds when its level has no value. */
export const NO_VALUE = '–';

export interface TableColumn {
  readonly id: string;
  readonly label: TopicText;
}

/** A feature a level gives: its entry's name, or none when the pack does not hold the entry. */
export interface LevelFeature {
  readonly id: string;
  readonly name: string | undefined;
}

export interface TableRow {
  readonly level: number;
  readonly features: readonly LevelFeature[];
  /** The cell of each column except the features, by column id. */
  readonly cells: Readonly<Record<string, string>>;
}

export interface ClassTable {
  readonly columns: readonly TableColumn[];
  readonly rows: readonly TableRow[];
}

/** `secondWindUses` as a header: "Second Wind Uses". */
export const headerOf = (key: string): string =>
  key.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/^./, (char) => char.toUpperCase());

const nameOfEntity = (entity: AppEntity): string => nameIn(entity.name);

/** The spell levels that have a slot in some row of the table, or the one a pact row names. */
function slotColumns(table: readonly (readonly number[])[]): number {
  return Math.max(0, ...table.map((row) => row.reduce((top, n, at) => (n > 0 ? at + 1 : top), 0)));
}

/** The level table of a class: proficiency bonus, features, its own columns, its spellcasting. */
export function classTableOf(cls: ClassEntity, pack: readonly AppEntity[]): ClassTable {
  const byId = new Map<string, AppEntity>(pack.map((entity) => [entity.id, entity]));
  const featureIdsAt = (level: number): string[] =>
    (cls.grants ?? []).flatMap((grant) =>
      grant.kind === 'entity' && grant.atLevel === level ? (grant.fixed ?? []) : [],
    );

  const own: string[] = [];
  for (const row of cls.levels ?? []) {
    for (const key of Object.keys(row.table ?? {})) if (!own.includes(key)) own.push(key);
  }

  const casting = cls.spellcasting;
  const slots = casting?.slotsTable;
  const pact = casting?.progression === 'pact';
  const spellLevels = slots === undefined || pact ? 0 : slotColumns(slots);
  const prepared = Array.isArray(casting?.preparedCount) ? casting.preparedCount : undefined;
  const columns: TableColumn[] = [
    { id: 'proficiencyBonus', label: { key: 'proficiencyBonus' } },
    ...own.map((key) => ({
      id: `own.${key}`,
      label: { key: 'column', values: { name: headerOf(key) } },
    })),
  ];
  const spellColumn = (id: string, label: TopicText) => columns.push({ id, label });
  if (casting?.cantripsKnown !== undefined) spellColumn('cantripsKnown', { key: 'cantripsKnown' });
  if (casting?.spellsKnown !== undefined) spellColumn('spellsKnown', { key: 'spellsKnown' });
  if (prepared !== undefined) spellColumn('prepared', { key: 'prepared' });
  if (pact && slots !== undefined) {
    spellColumn('pactSlots', { key: 'pactSlots' });
    spellColumn('pactLevel', { key: 'pactLevel' });
  }
  for (let spellLevel = 1; spellLevel <= spellLevels; spellLevel += 1) {
    spellColumn(`slots.${spellLevel}`, { key: 'slotLevel', values: { level: spellLevel } });
  }

  const count = (value: number | undefined): string =>
    value === undefined || value === 0 ? NO_VALUE : String(value);
  const levels = Array.from({ length: 20 }, (_, at) => at + 1);
  const rows = levels.map((level): TableRow => {
    const cells: Record<string, string> = { proficiencyBonus: `+${proficiencyBonusAt(level)}` };
    const given = cls.levels?.find((row) => row.level === level)?.table ?? {};
    for (const key of own)
      cells[`own.${key}`] = given[key] === undefined ? NO_VALUE : String(given[key]);
    const at = level - 1;
    if (casting?.cantripsKnown !== undefined)
      cells.cantripsKnown = count(casting.cantripsKnown[at]);
    if (casting?.spellsKnown !== undefined) cells.spellsKnown = count(casting.spellsKnown[at]);
    if (prepared !== undefined) cells.prepared = count(prepared[at]);
    const row = slots?.[at] ?? [];
    if (pact && slots !== undefined) {
      cells.pactSlots = count(row.reduce((sum, n) => sum + n, 0));
      cells.pactLevel = count(row.reduce((top, n, index) => (n > 0 ? index + 1 : top), 0));
    }
    for (let spellLevel = 1; spellLevel <= spellLevels; spellLevel += 1) {
      cells[`slots.${spellLevel}`] = count(row[spellLevel - 1]);
    }
    const features = featureIdsAt(level).map((id) => {
      const found = byId.get(id);
      return { id, name: found === undefined ? undefined : nameOfEntity(found) };
    });
    return { level, features, cells };
  });
  return { columns, rows };
}

/** The subclasses of a class in its own pack and ruleset, in the pack's order. */
export function subclassesOf(cls: ClassEntity, pack: readonly AppEntity[]): SubclassEntity[] {
  return pack.filter(
    (entity): entity is SubclassEntity =>
      entity.type === 'subclass' && entity.classKey === cls.key && entity.ruleset === cls.ruleset,
  );
}
