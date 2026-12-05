import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { startPacks } from '../src/content/packs';
import '../src/i18n';
import { AboutPage } from '../src/pages/AboutPage';

// CONT-59: the About screen's attribution. The expected texts are the statements of the legal
// page of each SRD PDF (page 1 of SRD_CC_v5.1.pdf and of SRD_CC_v5.2.1.pdf), read with pdftotext
// on 2026-12-03 with the line breaks joined; the second PDF's hyphenated line end ("pro-vided",
// "https://www.creativecommons.org/…/ legalcode" split) is joined back into the URL.
const SRD_51 =
  'This work includes material taken from the System Reference Document 5.1 (“SRD 5.1”) by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode.';
const SRD_521 =
  'This work includes material from the System Reference Document 5.2.1 (“SRD 5.2.1”) by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.';

startPacks();
const html = renderToStaticMarkup(
  <MemoryRouter initialEntries={['/about']}>
    <AboutPage />
  </MemoryRouter>,
);
const text = html.replace(/<[^>]+>/g, '\n').replace(/&amp;/g, '&');
const paragraphs = [...html.matchAll(/<p(?:\s[^>]*)?>(.*?)<\/p>/g)].map((m) =>
  m[1]?.replace(/<[^>]+>/g, ''),
);

describe('CONT-59 the About screen', () => {
  it('shows the attribution of SRD 5.1 and of SRD 5.2.1, each word for word, once', () => {
    expect(paragraphs.filter((each) => each === SRD_51)).toHaveLength(1);
    expect(paragraphs.filter((each) => each === SRD_521)).toHaveLength(1);
  });

  it('puts one card on each SRD, with its edition badge and a link to the license', () => {
    expect([...html.matchAll(/data-pack="([^"]+)"/g)].map((m) => m[1])).toEqual([
      'srd-2014',
      'srd-2024',
    ]);
    const links = [...html.matchAll(/<a [^>]*href="([^"]+)"[^>]*>([^<]+)<\/a>/g)];
    expect(links.map((m) => [m[1], m[2]])).toEqual([
      [
        'https://creativecommons.org/licenses/by/4.0/legalcode',
        'Creative Commons Attribution 4.0 International',
      ],
      [
        'https://creativecommons.org/licenses/by/4.0/legalcode',
        'Creative Commons Attribution 4.0 International',
      ],
      ['https://github.com/SlRvb/Obsidian--ITS-Theme', 'ITS Theme'],
    ]);
    expect(html.match(/target="_blank"[^>]*rel="noopener noreferrer"/g)).toHaveLength(3);
    expect(html).toContain('>2014<');
    expect(html).toContain('>2024<');
  });

  it('thanks ITS Theme, and the Support section says "Coming soon" while no URL is set', () => {
    expect(paragraphs.join(' ')).toContain('by SlRvb.');
    expect(html).toContain('>Support<');
    expect(html).toContain('>Coming soon<');
    expect(html).not.toContain('Patreon');
    expect(html).not.toContain('One-time tip');
  });

  it('says "5E compatible" and names no game, no logo, no other mention of the publisher', () => {
    expect(paragraphs).toContain('5E compatible.');
    expect(text).not.toMatch(/D&D|Dungeons|Dragons/);
    // "Wizards of the Coast" appears only inside the two attribution statements.
    const outside = text.replace(SRD_51, '').replace(SRD_521, '');
    expect(outside).not.toMatch(/Wizards/);
  });
});
