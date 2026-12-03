// CONT-45: the part of a class's window under its text: the subclasses it has in its own ruleset,
// then the level table (ADR 013: a class is one entry per ruleset). The table is as wide as its
// columns need, so it scrolls sideways inside its own box and the level stays in view; the page
// never scrolls sideways. Its text: the `libClass` namespace.
import { useTranslation } from 'react-i18next';
import { Part } from '../../theme/Part';
import { type ClassEntity, classTableOf, subclassesOf } from '../class-table';
import { type Listed, nameOf } from '../list';
import type { TopicText } from '../topic';

export function ClassWindow({ entry }: { entry: Listed }) {
  const { t } = useTranslation('libClass');
  const say = ({ key, values }: TopicText) => t(key as never, values as never) as unknown as string;
  if (entry.entity.type !== 'class') return null;
  const cls: ClassEntity = entry.entity;
  const pack = entry.pack.pack.entities;
  const table = classTableOf(cls, pack);
  const subclasses = subclassesOf(cls, pack);
  const head = 'px-2 py-1.5 text-left text-11 font-semibold tracking-wide text-muted uppercase';
  const cell = 'px-2 py-1.5 align-top text-13';

  return (
    <>
      <section className="flex flex-col gap-2" aria-labelledby="class-subclasses">
        <h3 id="class-subclasses" className="font-heading text-18 font-bold">
          {t('subclasses')}
        </h3>
        {subclasses.length === 0 ? (
          <p className="text-14 text-muted">{t('noSubclasses')}</p>
        ) : (
          <ul className="flex flex-col gap-1" data-testid="class-subclasses">
            {subclasses.map((subclass) => (
              <li key={subclass.id} className="text-15">
                {nameOf(subclass)}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-2" aria-labelledby="class-levels">
        <h3 id="class-levels" className="font-heading text-18 font-bold">
          {t('levelTable')}
        </h3>
        <Part name="card" fill="card" className="overflow-x-auto bg-soft">
          <table className="w-full border-collapse" data-testid="class-table">
            <thead>
              <tr className="border-b border-line">
                <th scope="col" className={`${head} sticky left-0 bg-soft`}>
                  {t('level')}
                </th>
                {table.columns.slice(0, 1).map((column) => (
                  <th key={column.id} scope="col" className={head}>
                    {say(column.label)}
                  </th>
                ))}
                <th scope="col" className={`${head} min-w-40`}>
                  {t('features')}
                </th>
                {table.columns.slice(1).map((column) => (
                  <th key={column.id} scope="col" className={head}>
                    {say(column.label)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row) => (
                <tr key={row.level} className="border-b border-line last:border-b-0">
                  <th scope="row" className={`${cell} sticky left-0 bg-soft font-bold`}>
                    {row.level}
                  </th>
                  <td className={cell}>{row.cells.proficiencyBonus}</td>
                  <td className={cell}>
                    {row.features.length === 0
                      ? t('noValue')
                      : row.features
                          .map((feature) => feature.name ?? t('missing', { id: feature.id }))
                          .join(', ')}
                  </td>
                  {table.columns.slice(1).map((column) => (
                    <td key={column.id} className={cell}>
                      {row.cells[column.id]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </Part>
      </section>
    </>
  );
}
