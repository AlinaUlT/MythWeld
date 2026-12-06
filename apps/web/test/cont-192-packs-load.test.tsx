// CONT-192: the layout draws at once, a line in place of the page until the built packs are open.
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import '../src/i18n';
import { packsAreReady, startPacks } from '../src/content/packs';
import { AppLayout } from '../src/shell/AppLayout';

function layout(): string {
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<p>the page</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('CONT-192 the layout waits for the packs, not the first frame', () => {
  it('draws the line before the packs open, and the page after', () => {
    expect(packsAreReady()).toBe(false);
    const before = layout();
    expect(before).toContain('Opening the rules…');
    expect(before).not.toContain('the page');
    startPacks();
    expect(packsAreReady()).toBe(true);
    const after = layout();
    expect(after).toContain('the page');
    expect(after).not.toContain('Opening the rules');
  });
});
