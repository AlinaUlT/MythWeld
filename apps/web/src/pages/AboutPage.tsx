// CONT-03: the About page's route and frame.
// CONT-59: the attribution of both SRDs. Each built-in pack carries the statement of its SRD's legal
// page word for word (SPEC §3.5, SHEET-09), so the page reads it from the pack and never writes it
// again. CONT-114: the thanks to ITS Theme (ADR 005 item 4) and the support links, which show only
// once the owner's URL is set (config/support.ts).
// CONT-139: while no URL is set the Support section says "Coming soon" instead of hiding. The only phrase for the edition is "5E compatible"; no other mention of the publisher.
import { useTranslation } from 'react-i18next';
import { SUPPORT_LINK_IDS, SUPPORT_URLS } from '../config/support';
import { installedPacks } from '../content/packs';
import { SourceBadge } from '../library/SourceBadge';
import { nameIn } from '../sheet/names';
import { Page } from '../shell/Page';
import { paths } from '../shell/routes';
import { Part } from '../theme/Part';

const link = 'text-strong underline underline-offset-2';
const ITS_THEME_URL = 'https://github.com/SlRvb/Obsidian--ITS-Theme';

export function AboutPage() {
  const { t } = useTranslation('aboutApp');
  const packs = installedPacks().packs.filter((each) => each.origin === 'builtIn');
  const support = SUPPORT_LINK_IDS.flatMap((id) => {
    const url = SUPPORT_URLS[id];
    return url === undefined ? [] : [{ id, url }];
  });
  return (
    <Page title={t('title')} back={paths.settings}>
      <div className="flex flex-col gap-6 px-4 pt-2 pb-10">
        <p className="text-14 text-muted">{t('compatible')}</p>
        <section className="flex flex-col gap-2">
          <h2 className="px-1 text-13 font-semibold text-muted">{t('licenses')}</h2>
          {packs.map((each) => {
            const license = each.pack.license;
            return (
              <Part
                as="article"
                key={each.pack.id}
                name="card"
                fill="card"
                data-pack={each.pack.id}
                className="flex flex-col gap-2 px-4 py-3"
              >
                <header className="flex items-center gap-2">
                  <h3 className="grow text-15 font-semibold">
                    {nameIn(each.pack.title) || each.pack.id}
                  </h3>
                  <SourceBadge pack={each} />
                </header>
                {license.attribution !== undefined && (
                  <p className="text-14 break-words">{license.attribution}</p>
                )}
                <p className="text-13 text-muted">
                  {license.url === undefined ? (
                    license.name
                  ) : (
                    <a
                      href={license.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={link}
                    >
                      {license.name}
                    </a>
                  )}
                </p>
              </Part>
            );
          })}
        </section>
        <section className="flex flex-col gap-2">
          <h2 className="px-1 text-13 font-semibold text-muted">{t('thanks.title')}</h2>
          <Part as="article" name="card" fill="card" className="flex flex-col gap-1 px-4 py-3">
            <p className="text-14">
              {t('thanks.itsTheme.before')}
              <a href={ITS_THEME_URL} target="_blank" rel="noopener noreferrer" className={link}>
                {t('thanks.itsTheme.name')}
              </a>
              {t('thanks.itsTheme.after')}
            </p>
            <p className="text-13 text-muted">{t('thanks.itsTheme.note')}</p>
          </Part>
        </section>
        <section className="flex flex-col gap-2">
          <h2 className="px-1 text-13 font-semibold text-muted">{t('support.title')}</h2>
          <Part name="card" fill="card" className="flex flex-col divide-y divide-line">
            {support.length === 0 && (
              <p className="px-4 py-3 text-14 text-muted" data-support="coming-soon">
                {t('support.comingSoon')}
              </p>
            )}
            {support.map(({ id, url }) => (
              <a
                key={id}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className={`flex min-h-control items-center px-4 py-2.5 text-15 ${link}`}
              >
                {t(`support.${id}`)}
              </a>
            ))}
          </Part>
        </section>
      </div>
    </Page>
  );
}
