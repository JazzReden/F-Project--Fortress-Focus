// Icon files live in /public/icons (served from the site root).
//   /icons/buildings/{code}.png   one per building code from the backend (keep, housing, quarry, ...)
//   /icons/ui/{name}.png          interface icons and resource icons

/** Interface icons drawn in white: they are recolored with CSS (currentColor), so they fit both themes. */
export const MASK_ICONS = ['chevron', 'chevron-down', 'back', 'theme', 'logout', 'lock', 'upgrade'];

/** Full-color resource icons, keyed by the cost / balance names the app uses. */
export const RESOURCE_ICONS = {
  coins: 'coins',
  knowledge: 'knowledge',
  stones: 'stone',
  woods: 'wood',
  diamonds: 'diamond',
};

/** URL of a building's image, e.g. buildingIcon('quarry'). */
export function buildingIcon(code) {
  return `/icons/buildings/${code}.png`;
}

/** URL of an interface or resource icon file, e.g. uiIcon('coins'). */
export function uiIcon(name) {
  return `/icons/ui/${name}.png`;
}
