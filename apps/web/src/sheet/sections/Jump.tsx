// CONT-201: the Main tab's jump line, after the senses: the long and the high jump with a running
// start, and a leap when a trait gives one, as `compute()` gives them at `jump.*` (CONT-131). A
// standing jump is half of either, said in words. A long press opens the breakdown, as on every
// number of the sheet.
import { useTranslation } from 'react-i18next';
import { Part } from '../../theme/Part';
import { useSheet } from '../SheetContext';
import { SheetNumber } from '../SheetNumber';

export function Jump() {
  const { t } = useTranslation('checks');
  const { computed, system } = useSheet();
  const jumps = system.jump(computed);
  if (jumps.length === 0) return null;
  return (
    <section aria-label={t('jump.title')}>
      <h2 className="mb-1.5 font-heading text-18 font-bold">{t('jump.title')}</h2>
      <ul className="grid grid-cols-3 gap-1.5">
        {jumps.map(({ kind, path }) => (
          <Part as="li" key={kind} name="chip" className="flex px-3">
            <SheetNumber
              path={path}
              label={t(`jump.${kind}`)}
              format="distance"
              className="flex min-h-control grow flex-col items-center justify-center"
              labelClassName="text-12 text-muted"
              valueClassName="text-17 font-bold"
            />
          </Part>
        ))}
      </ul>
      <p className="mt-1.5 text-12 text-muted">{t('jump.standing')}</p>
    </section>
  );
}
