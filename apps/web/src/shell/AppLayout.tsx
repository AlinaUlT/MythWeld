// SHEET-11: the layout every page sits in. No bottom bar (ADR 008 item 1): each page draws its own
// header, with a back arrow and, where it needs one, the gear. The toasts sit over every page.
// CONT-192: the packs load apart from the first script, so the layout draws its frame at once and
// a line in place of the page until they are open.
import { useTranslation } from 'react-i18next';
import { Outlet } from 'react-router';
import { usePacksReady } from '../content/packs';
import { ToastHost } from '../shared/ToastHost';
import { Slot } from '../theme/Slot';

export function AppLayout() {
  const { t } = useTranslation();
  const packsReady = usePacksReady();
  return (
    <Slot name="app" className="min-h-dvh text-text">
      {packsReady ? (
        <Outlet />
      ) : (
        <p role="status" className="p-6">
          {t('openingRules')}
        </p>
      )}
      <ToastHost />
    </Slot>
  );
}
