// RU-26: the badge of SPEC §9: this entry has no text in the app's language, the English one shows.
import { useTranslation } from 'react-i18next';
import { Part } from '../theme/Part';

export function EnBadge() {
  const { t } = useTranslation('libEntry');
  return (
    <Part
      as="span"
      name="chip"
      data-en-badge=""
      title={t('enBadgeHint')}
      className="flex h-5 shrink-0 items-center bg-soft px-2 text-12 font-semibold text-muted"
    >
      <span aria-hidden>{t('enBadge')}</span>
      <span className="sr-only">{t('enBadgeHint')}</span>
    </Part>
  );
}
