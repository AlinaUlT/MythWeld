// CONT-114: where the About screen sends a person who wants to support the app (ADR 005, the
// Patreon and one-time tips item). The URLs are the owner's. Each is empty until she gives it, and
// the screen shows a link only for a URL that is set, so no placeholder address ever ships.
export type SupportLinkId = 'patreon' | 'tips';
export const SUPPORT_LINK_IDS: readonly SupportLinkId[] = ['patreon', 'tips'];
export const SUPPORT_URLS: Readonly<Record<SupportLinkId, string | undefined>> = {
  patreon: undefined,
  tips: undefined,
};
