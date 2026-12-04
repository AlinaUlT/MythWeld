import { ScrollText } from 'lucide-react';
import { describe, expect, it } from 'vitest';
import { ruleIcon } from '../src/quickRules/TopicWindow';

// CONT-118: the icon keys the rules importer sets (`RULE_ICON_OF_TOPIC`) each have a picture; a
// key the window does not know, or a rule with none, draws the generic scroll.
const KEYS = [
  'move',
  'action',
  'bonusAction',
  'reaction',
  'combat',
  'interaction',
  'environment',
  'damage',
  'health',
  'ability',
  'origin',
  'condition',
  'feature',
  'spell',
  'multiclass',
  'equipment',
  'appendix',
  'glossary',
];

describe('CONT-118 rule icons', () => {
  it('draws one picture for each of the 18 keys, no two the same but the glossary scroll', () => {
    const pictures = KEYS.map((key) => ruleIcon(key));
    expect(new Set(pictures).size).toBe(KEYS.length);
    expect(ruleIcon('glossary')).toBe(ScrollText);
  });

  it('draws the generic scroll for an unknown key or none', () => {
    expect(ruleIcon('nope')).toBe(ScrollText);
    expect(ruleIcon(undefined)).toBe(ScrollText);
  });
});
