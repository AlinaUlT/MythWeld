import { parseRoll } from '@grimoire/engine';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import i18n from '../src/i18n';
import { Faces } from '../src/shared/DicePanel';
import { rollWith, typedDie } from '../src/shared/dice';

void i18n;

describe('CONT-198 the dice show the face a reroll replaced', () => {
  it('writes "was 2" under the die that was rerolled, and nothing under the others', () => {
    const parsed = parseRoll('2d6');
    if (!parsed.ok) throw new Error('parse');
    const { record } = rollWith({
      formula: parsed.formula,
      read: () => undefined,
      die: typedDie([5, 4]),
      roller: { name: 'Wren' },
      id: '6ba7b810-9dad-41d1-80b4-00c04fd430c8',
      now: new Date('2026-10-01T18:30:00Z'),
    });
    const [entry] = record.breakdown;
    const [term] = entry?.dice ?? [];
    if (!entry || !term) throw new Error('no term');
    const marked = {
      ...record,
      breakdown: [{ ...entry, dice: [{ ...term, replaced: [{ die: 1, face: 2 }] }] }],
    };
    const html = renderToStaticMarkup(<Faces record={marked} />);
    expect(html.match(/data-testid="die-was"/g)).toHaveLength(1);
    expect(html).toContain('data-was="2"');
    expect(html).toContain('was 2');
    expect(renderToStaticMarkup(<Faces record={record} />)).not.toContain('die-was');
  });
});
