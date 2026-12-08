// CONT-19: the source badge of ADR 009 item 12, for the list's cards and the entry's window: a
// built-in pack's edition, "Pack" for any other.
import { useTranslation } from 'react-i18next';
import type { InstalledPack } from '../content/packs';
import { nameIn } from '../sheet/names';
import { Part } from '../theme/Part';

export function SourceBadge({ pack, className }: { pack: InstalledPack; className?: string }) {
  const { t } = useTranslation('library');
  return (
    <Part
      as="span"
      name="chip"
      title={nameIn(pack.pack.title) || pack.pack.id}
      className={`flex h-5 shrink-0 items-center bg-soft px-2 text-12 font-semibold text-muted ${className ?? ''}`}
    >
      {pack.origin === 'builtIn' ? pack.pack.ruleset : t('badgePack')}
    </Part>
  );
}
