// CONT-141: the Main tab's senses, after the passive checks: one chip for each sense the character
// has, with its range, as `compute()` gives it at `senses.<kind>` (CONT-103). A sense the character
// lacks has no chip, and with none the section is not drawn. A long press opens the breakdown, as
// on every number of the sheet.
import { useTranslation } from 'react-i18next';
import { Part } from '../../theme/Part';
import { useSheet } from '../SheetContext';
import { SheetNumber } from '../SheetNumber';

export function Senses() {
  const { t } = useTranslation('checks');
  const { computed, system } = useSheet();
  const senses = system.senses(computed);
  if (senses.length === 0) return null;
  return (
    <section aria-label={t('senses')}>
      <h2 className="mb-1.5 font-heading text-18 font-bold">{t('senses')}</h2>
      <ul className="grid grid-cols-3 gap-1.5">
        {senses.map(({ kind, path }) => (
          <Part as="li" key={kind} name="chip" className="flex px-3">
            <SheetNumber
              path={path}
              label={t(`sense.${kind}`)}
              format="distance"
              className="flex min-h-control grow flex-col items-center justify-center"
              labelClassName="text-12 text-muted"
              valueClassName="text-17 font-bold"
            />
          </Part>
        ))}
      </ul>
    </section>
  );
}
