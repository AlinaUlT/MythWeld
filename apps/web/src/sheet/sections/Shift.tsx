// CONT-199: the Main tab's move without provoking opportunity attacks, before the senses: one chip
// with the distance as `compute()` gives it at `speed.shift` (CONT-156). A character with no feature
// that grants it has no chip, and the section is not drawn. A long press opens the breakdown.
import { useTranslation } from 'react-i18next';
import { Part } from '../../theme/Part';
import { useSheet } from '../SheetContext';
import { SheetNumber } from '../SheetNumber';

export function Shift() {
  const { t } = useTranslation('checks');
  const { computed, system } = useSheet();
  const path = system.shift(computed);
  if (path === undefined) return null;
  return (
    <section aria-label={t('movement')}>
      <h2 className="mb-1.5 font-heading text-18 font-bold">{t('movement')}</h2>
      <ul className="grid grid-cols-3 gap-1.5">
        <Part as="li" name="chip" className="flex px-3">
          <SheetNumber
            path={path}
            label={t('shift')}
            format="distance"
            className="flex min-h-control grow flex-col items-center justify-center"
            labelClassName="text-12 text-muted"
            valueClassName="text-17 font-bold"
          />
        </Part>
      </ul>
    </section>
  );
}
