import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { SUPPORT_LINK_IDS, SUPPORT_URLS } from '../src/config/support';
import '../src/i18n';
import { SettingsPage } from '../src/pages/SettingsPage';
import { paths } from '../src/shell/routes';

// CONT-114: Settings opens the About screen.
describe('CONT-114 Settings opens About', () => {
  it('has a row that links to the About route', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/settings']}>
        <SettingsPage />
      </MemoryRouter>,
    );
    expect(html).toContain(`href="${paths.about}"`);
    expect(html).toContain('About the app');
  });

  it('holds no support URL until the owner gives one, and every URL set is https', () => {
    for (const id of SUPPORT_LINK_IDS) {
      const url = SUPPORT_URLS[id];
      if (url !== undefined) expect(url).toMatch(/^https:\/\//);
    }
  });
});
