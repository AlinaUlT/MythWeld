import {
  baseOf,
  type Importer,
  type ImportInput,
  keyOf,
  type SourceEntry,
  slugOf,
} from './frame.ts';

// CONT-69: the alignments of both SRDs and the poisons of SRD 5.2.1 (`Alignments`, `Poisons`).
// No entity names an alignment by key (a monster's and a character's alignment are text, SHEET-53),
// and no field holds a poison's kind, so neither gets a type of its own:
// - an alignment is a `rule` of the topic `origins` (alignment is a step of making a character);
//   its abbreviation is a labelled line of its words, so a search for "LG" finds it;
// - a poison is an `item` of the category `consumable`, with its price and its kind (contact,
//   ingested, inhaled, injury) as a tag and as a labelled line of its words.
// SRD 5.1 prints its sample poisons inside its rules, which CONT-15 imports; it has no file.

/** The topic every alignment goes under (the `ruleTopic` the rules importer makes). */
const ALIGNMENT_TOPIC = 'origins';

/** The four kinds of poison, as SRD 5.2.1 names them, and how its text prints each one. */
const POISON_KINDS: Readonly<Record<string, string>> = {
  contact: 'Contact',
  ingested: 'Ingested',
  inhaled: 'Inhaled',
  injury: 'Injury',
};

/** A labelled line before an entry's words, as the species importer writes its fields. */
const withLabel = (label: string, value: string, words: string | undefined): string =>
  words === undefined ? `**${label}.** ${value}` : `**${label}.** ${value}\n\n${words}`;

function alignments(input: ImportInput) {
  return (input.files.Alignments ?? []).map((entry) => {
    const base = baseOf(input, 'rule', entry);
    const words = base.text?.en;
    return {
      ...base,
      text: { en: withLabel('Abbreviation', String(entry.abbreviation), words) },
      topic: ALIGNMENT_TOPIC,
    };
  });
}

function poisons(input: ImportInput) {
  return (input.files.Poisons ?? []).map((entry: SourceEntry) => {
    const kind = String(entry.type);
    const label = POISON_KINDS[kind];
    if (label === undefined) throw new Error(`The poison "${entry.index}" has the kind "${kind}".`);
    const base = baseOf(input, 'item', entry);
    return {
      ...base,
      text: { en: withLabel('Type', `${label} poison`, base.text?.en) },
      key: keyOf(slugOf(entry.index)),
      category: 'consumable',
      tags: ['poison', kind],
      // SRD 5.2.1 prices a dose in gold pieces ("Midnight Tears (1,500 GP)").
      cost: { amount: Number(entry.cost), unit: 'gp' },
    };
  });
}

export const alignmentsPoisons: Importer = {
  types: ['rule', 'item'],
  files: { '2014': ['Alignments'], '2024': ['Alignments', 'Poisons'] },
  run: (input) => [...alignments(input), ...poisons(input)],
};
