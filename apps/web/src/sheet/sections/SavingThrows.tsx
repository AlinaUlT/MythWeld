// SHEET-32: the Main tab's saving throws (board V3-Sheet): one chip for each stat that has a save,
// its proficiency dot and its total, `abilities.<key>.save`. A tap rolls it (SHEET-39). CONT-145: a
// save that fails on its own says "Fails" under its number, and a tap on that opens why.
import { useTranslation } from 'react-i18next';
import { Part } from '../../theme/Part';
import { nameIn } from '../names';
import { ProfDot } from '../ProfDot';
import { useSheet } from '../SheetContext';
import { numberAt, SheetNumber } from '../SheetNumber';

export function SavingThrows() {
  const { t } = useTranslation('checks');
  const { computed, system, breakdown } = useSheet();
  const saves = system
    .checks(computed)
    .stats.flatMap((stat) => (stat.save === undefined ? [] : [{ stat, save: stat.save }]));
  if (saves.length === 0) return null;
  return (
    <section aria-label={t('saves')}>
      <h2 className="mb-1.5 font-heading text-18 font-bold">{t('saves')}</h2>
      <ul className="grid grid-cols-3 items-start gap-1.5">
        {saves.map(({ stat, save }) => (
          <Part
            as="li"
            key={stat.key}
            name="chip"
            className="flex flex-wrap items-center gap-x-2 px-3"
          >
            <ProfDot level={numberAt(computed, save.prof) ?? 0} />
            <SheetNumber
              path={save.total}
              label={nameIn(stat.abbr)}
              format="signed"
              rolls
              className="flex min-h-control grow items-center justify-between gap-2"
              labelClassName="text-13 font-semibold text-muted"
              valueClassName="text-16 font-bold"
            />
            {save.fail !== undefined && (numberAt(computed, save.fail) ?? 0) > 0 && (
              <button
                type="button"
                data-path={save.fail}
                onClick={() => breakdown(save.fail ?? '', 'plain')}
                className="basis-full pb-1.5 text-left text-12 font-semibold text-warn-text"
              >
                {t('saveFails')}
              </button>
            )}
          </Part>
        ))}
      </ul>
    </section>
  );
}
