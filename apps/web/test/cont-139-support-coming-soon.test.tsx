import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { startPacks } from '../src/content/packs';
import '../src/i18n';

// CONT-139: the Support section says "Coming soon" while no URL is set, and shows each set URL as a
// link that opens in a new tab (CONT-114's links).
const urls = vi.hoisted(() => ({
  patreon: undefined as string | undefined,
  tips: undefined as string | undefined,
}));
vi.mock('../src/config/support', () => ({
  SUPPORT_LINK_IDS: ['patreon', 'tips'],
  SUPPORT_URLS: urls,
}));

async function render(): Promise<string> {
  const { AboutPage } = await import('../src/pages/AboutPage');
  startPacks();
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={['/about']}>
      <AboutPage />
    </MemoryRouter>,
  );
}

describe('CONT-139 the Support section', () => {
  it('says "Coming soon" under the Support heading while no URL is set', async () => {
    const html = await render();
    expect(html).toContain('>Support<');
    expect(html).toContain('>Coming soon<');
    expect(html).not.toContain('>Patreon<');
  });

  it('shows each set URL as a link that opens in a new tab, and no "Coming soon"', async () => {
    urls.patreon = 'https://example.org/patreon';
    urls.tips = 'https://example.org/tips';
    const html = await render();
    expect(html).not.toContain('Coming soon');
    for (const [url, name] of [
      [urls.patreon, 'Patreon'],
      [urls.tips, 'One-time tip'],
    ] as const) {
      const anchor = html.match(new RegExp(`<a [^>]*href="${url}"[^>]*>${name}</a>`));
      expect(anchor?.[0]).toContain('target="_blank"');
      expect(anchor?.[0]).toContain('rel="noopener noreferrer"');
    }
  });
});
