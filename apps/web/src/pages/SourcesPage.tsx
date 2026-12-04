// CONT-03: the Sources page's route and frame.
// CONT-57: the board `Sources` (ADR 010 item 2, ADR 013 item 17): every book on the device with its
// edition, its license and a switch for whether it is in use. Both SRDs are built in and on from the
// first start. The switch is stored in the pack's row (`content/sources.ts`) and shows at once; a
// save that fails is logged and the switch still holds until the app closes. The person's own packs
// join the list with phase 5.
import { BookOpen } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { installedPacks } from '../content/packs';
import { readPacksInUse, type SourceRow, savePackInUse, sourceRows } from '../content/sources';
import { Page } from '../shell/Page';
import { paths } from '../shell/routes';
import { Part } from '../theme/Part';

function SourceItem({ row, onSwitch }: { row: SourceRow; onSwitch: (on: boolean) => void }) {
  const { t } = useTranslation('sources');
  const id = useId();
  const license = row.spdx ?? row.licenseName;
  return (
    <li data-pack={row.id} className="flex min-h-16 items-center gap-3 px-3.5 py-1.5">
      <BookOpen aria-hidden className="size-5 shrink-0 text-muted" />
      <span className="flex min-w-0 grow flex-col gap-0.5">
        <b id={id} className="truncate text-16 font-bold">
          {row.title}
        </b>
        <span className="text-12 text-muted">
          {t('line', { ruleset: row.ruleset, version: row.version })}
        </span>
        <span className="text-12 text-muted">
          {t('licenseLine', { license })}
          {row.licenseUrl !== undefined && (
            <a
              href={row.licenseUrl}
              target="_blank"
              rel="noreferrer"
              className="ml-2 text-text underline"
            >
              {t('licenseLink')}
            </a>
          )}
        </span>
      </span>
      <Part
        as="span"
        name="chip"
        className="flex h-5 shrink-0 items-center bg-soft px-2 text-12 font-semibold text-muted"
      >
        {t('badgeBuiltIn')}
      </Part>
      <button
        type="button"
        role="switch"
        aria-checked={row.inUse}
        aria-labelledby={id}
        onClick={() => onSwitch(!row.inUse)}
        className="group flex h-control w-12 shrink-0 items-center"
      >
        <Part
          as="span"
          name="chip"
          aria-hidden
          className="flex h-7 w-12 items-center bg-track p-0.5 group-aria-checked:justify-end group-aria-checked:bg-strong group-focus-visible:outline-2 group-focus-visible:outline-strong"
        >
          <span className="size-6 rounded-full bg-muted group-aria-checked:bg-on-strong" />
        </Part>
      </button>
    </li>
  );
}

export function SourcesPage() {
  const { t } = useTranslation('sources');
  const [inUse, setInUse] = useState<Record<string, boolean>>({});
  const rows = sourceRows(installedPacks().packs, inUse);

  useEffect(() => {
    let current = true;
    readPacksInUse()
      .then((stored) => {
        // A switch tapped before the read landed is the newer word.
        if (current) setInUse((now) => ({ ...stored, ...now }));
      })
      .catch((error: unknown) => console.error(error));
    return () => {
      current = false;
    };
  }, []);

  const change = (id: string, on: boolean) => {
    setInUse((now) => ({ ...now, [id]: on }));
    savePackInUse(id, on).catch((error: unknown) => console.error(error));
  };

  return (
    <Page title={t('title')} back={paths.player}>
      <div className="flex grow flex-col gap-2.5 px-4 pb-10">
        <p className="text-13 text-muted">{t('intro')}</p>
        {rows.length === 0 ? (
          <p className="text-15 text-muted">{t('noSources')}</p>
        ) : (
          <Part as="ul" name="card" fill="card" aria-label={t('title')} className="overflow-hidden">
            {rows.map((row) => (
              <SourceItem key={row.id} row={row} onSwitch={(on) => change(row.id, on)} />
            ))}
          </Part>
        )}
      </div>
    </Page>
  );
}
