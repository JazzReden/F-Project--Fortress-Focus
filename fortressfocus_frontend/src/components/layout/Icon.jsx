import React from 'react';
import { MASK_ICONS, RESOURCE_ICONS, uiIcon } from '../../data/icons';

/**
 * Interface icon. Names in MASK_ICONS (chevron, back, theme, ...) are white PNGs painted with the
 * current text color; resource names (coins, knowledge, stones, woods, diamonds) show their own colors.
 */
export default function Icon({ name, size = 14 }) {
  if (MASK_ICONS.includes(name)) {
    const url = `url(${uiIcon(name)})`;
    return <span className="icon" style={{ width: size, height: size, WebkitMaskImage: url, maskImage: url }} aria-hidden="true" />;
  }
  const file = RESOURCE_ICONS[name] || name;
  return <img className="icon icon--color" src={uiIcon(file)} width={size} height={size} alt="" aria-hidden="true" />;
}
