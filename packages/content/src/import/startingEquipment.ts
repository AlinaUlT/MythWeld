import { entityIdOf, type ImportInput } from './frame.ts';

// CONT-71: the starting equipment of a class or a background as `startingEquipment` slots. The
// source gives one choice (`starting_equipment_options` of SRD 5.1's classes, `equipment_options`
// of SRD 5.2.1's backgrounds, `starting_equipment_options` of its classes) as `choose` of a list of
// options, each a counted item, a category to pick from, a package (`multiple`) or money. The words
// of the entity keep every line; this is the same lines as data.

interface Ref {
  index: string;
}

/** One element of an option, or the option itself, in the source's shape. */
interface Piece {
  option_type: string;
  count?: number;
  unit?: string;
  of?: Ref & { url?: string; note?: string };
  items?: Piece[];
  choice?: { choose: number; from: ChoiceFrom };
}

/** What a `choice` picks from: one category, or a list of pieces that are each a pick or an item. */
interface ChoiceFrom {
  option_set_type: string;
  equipment_category?: Ref;
  options?: Piece[];
}

/** One choice of the source: a list of options, or one category to pick from. */
export interface SourceChoice {
  choose: number;
  from: {
    option_set_type: string;
    options?: Piece[];
    equipment_category?: Ref;
  };
}

type Item = { id: string; qty: number; note?: string };
type Pick = { from: string[]; qty: number };
type Gold = { amount: number; unit: string };

/** The ids of the items an equipment category lists, in the source's order. */
function categoryItems(input: ImportInput, category: string, packId: string): string[] {
  const listed = (input.files['Equipment-Categories'] ?? []).find((c) => c.index === category);
  if (listed === undefined) throw new Error(`The equipment category "${category}" is missing.`);
  return ((listed.equipment as Ref[] | undefined) ?? []).map((item) =>
    entityIdOf(packId, 'item', item.index),
  );
}

/**
 * The items a choice picks from: a category's, or, for a list (SRD 5.2.1's Monk: "Artisan's Tools
 * or Musical Instrument"), the items of each of its pieces together.
 */
function choiceItems(input: ImportInput, from: ChoiceFrom): string[] {
  if (from.option_set_type === 'equipment_category') {
    return categoryItems(input, (from.equipment_category as Ref).index, input.packId);
  }
  if (from.option_set_type !== 'options_array') {
    throw new Error(`A choice of "${from.option_set_type}" is not read.`);
  }
  const ids = (from.options ?? []).flatMap((piece) => {
    if (piece.option_type === 'choice') {
      return choiceItems(input, (piece.choice as NonNullable<Piece['choice']>).from);
    }
    if (piece.option_type === 'counted_reference' && piece.count === 1 && piece.of !== undefined) {
      return piece.of.url?.includes('/equipment-categories/') === true
        ? categoryItems(input, piece.of.index, input.packId)
        : [entityIdOf(input.packId, 'item', piece.of.index)];
    }
    throw new Error(`A piece of type "${piece.option_type}" in a choice is not read.`);
  });
  return [...new Set(ids)];
}

/** What one option gives, built piece by piece. */
function optionOf(input: ImportInput, id: string, pieces: readonly Piece[]) {
  const items: Item[] = [];
  const any: Pick[] = [];
  let gold: Gold | undefined;
  const add = (piece: Piece): void => {
    switch (piece.option_type) {
      case 'multiple':
        for (const inner of piece.items ?? []) add(inner);
        return;
      case 'money':
        if (gold !== undefined && gold.unit !== piece.unit) {
          throw new Error(`An option of "${id}" has money of two coins.`);
        }
        gold = { amount: (gold?.amount ?? 0) + Number(piece.count), unit: String(piece.unit) };
        return;
      case 'choice': {
        const { choose, from } = piece.choice as NonNullable<Piece['choice']>;
        for (let n = 0; n < choose; n += 1) {
          any.push({ from: choiceItems(input, from), qty: 1 });
        }
        return;
      }
      case 'counted_reference': {
        const of = piece.of as NonNullable<Piece['of']>;
        const count = Number(piece.count);
        if (of.url?.includes('/equipment-categories/') === true) {
          // "Any simple weapon": one pick for each of the count, of one each.
          for (let n = 0; n < count; n += 1) {
            any.push({ from: categoryItems(input, of.index, input.packId), qty: 1 });
          }
          return;
        }
        const itemId = entityIdOf(input.packId, 'item', of.index);
        const had = items.find((item) => item.id === itemId);
        // CONT-129: the source's note on the item ("Prayers" after a book) is kept on the item.
        const note = of.note;
        if (had === undefined) items.push({ id: itemId, qty: count, ...(note && { note }) });
        else had.qty += count;
        return;
      }
      default:
        throw new Error(`The starting equipment option type "${piece.option_type}" is not read.`);
    }
  };
  for (const piece of pieces) add(piece);
  return {
    id,
    ...(items.length > 0 && { items }),
    ...(any.length > 0 && { any }),
    ...(gold !== undefined && { gold }),
  };
}

/** `a`, `b`, `c`: an option's id, from its place in the choice. */
const LETTERS = 'abcdefghij';

/** The slots of `choices`: a choice of options each, or one category to pick from. */
export function startingSlotsOf(input: ImportInput, choices: readonly SourceChoice[]) {
  return choices.map((choice, index) => {
    const id = choices.length > 1 ? `choice-${index + 1}` : 'choice';
    if (choice.from.option_set_type === 'equipment_category') {
      const category = choice.from.equipment_category as Ref;
      const piece: Piece = {
        option_type: 'choice',
        choice: {
          choose: choice.choose,
          from: { option_set_type: 'equipment_category', equipment_category: category },
        },
      };
      return { id, options: [optionOf(input, 'a', [piece])] };
    }
    if (choice.from.option_set_type !== 'options_array' || choice.choose !== 1) {
      throw new Error(`A starting equipment choice of "${id}" is not read.`);
    }
    return {
      id,
      options: (choice.from.options ?? []).map((piece, at) =>
        optionOf(input, LETTERS[at] as string, [piece]),
      ),
    };
  });
}

/** The `startingEquipment` grant of an entry's choices, or none when it has none. */
export function startingEquipmentGrant(
  input: ImportInput,
  choices: readonly SourceChoice[] | undefined,
  gold?: { quantity: number; unit: string },
): Record<string, unknown>[] {
  const slots: Record<string, unknown>[] = [
    ...startingSlotsOf(input, choices ?? []),
    // SRD 5.1's Acolyte: a fixed amount, a slot of one option.
    ...(gold === undefined
      ? []
      : [{ id: 'gold', options: [{ id: 'a', gold: { amount: gold.quantity, unit: gold.unit } }] }]),
  ];
  return slots.length === 0 ? [] : [{ id: 'starting-equipment', kind: 'startingEquipment', slots }];
}
