// CONT-03: the About page's route and frame.
// CONT-59: the attribution of both SRDs. Each built-in pack carries the statement of its SRD's legal
// page word for word (SPEC §3.5, SHEET-09), so the page reads it from the pack and never writes it
// again. The only phrase for the edition is "5E compatible"; no other mention of the publisher.
import { useTranslation } from 'react-i18next';
import { installedPacks } from '../content/packs';
import { SourceBadge } from '../library/SourceBadge';
import { Page } from '../shell/Page';
import { paths } from '../shell/routes';
import { Part } from '../theme/Part';

const link = 'text-strong underline underline-offset-2';

export function AboutPage() {
  const { t } = useTranslation('aboutApp');
  const packs = installedPacks().packs.filter((each) => each.origin === 'builtIn');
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
                    {each.pack.title.en ?? each.pack.id}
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
      </div>
    </Page>
  );
}
