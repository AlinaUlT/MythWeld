// SETUP-01: the app name lives here and nowhere else. Rename the app by editing these two lines.
// OPS-44 (ADR 026): the name is HaldRune. The short name is the label under the icon on a phone's
// home screen, where about 12 characters fit; the name is 8, so it is used whole.
export const APP_NAME = 'HaldRune';
export const APP_SHORT_NAME = 'HaldRune';
// The base theme's dark `color-bg` (src/theme/colors.ts), for the manifest and the icons. A manifest
// holds only a fixed value, so this one does not follow a skin (ADR 015 item 13).
export const APP_BACKGROUND_COLOR = '#131417';
// SETUP-08: the path the app is served under. OPS-44 (ADR 026): the app is served at the root of
// haldrune.com, so the path is '/'. (A project site on github.io would need '/<repository>/'.)
export const APP_BASE_PATH = '/';
