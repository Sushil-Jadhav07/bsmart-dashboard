import { displayColorName } from './colorNames';

// Turns a chosen/snapshotted product variant into a display string, e.g.
// "Color: Red / Size: M". Handles both the generic shape
// ({variant_type, value, dependent_type, dependent_value}) product variants
// and orders use from here on, and the old flat {color, size} shape still
// present on historical order records from before this system existed —
// those were never migrated (migrating live order history is out of scope),
// so display code must keep understanding both. Mirrors b-smart's
// src/utils/variantLabel.js — kept as a small duplicate since this is a
// separate repo/bundle. A Color axis's value may be a raw hex (picked via
// the seller's ColorPicker) — it always resolves to its nearest preset name
// here, so a hex code never shows up in admin views either.
export const variantLabel = (variant) => {
  if (!variant) return '';
  if (variant.variant_type) {
    const value = variant.variant_type === 'Color' ? displayColorName(variant.value) : variant.value;
    const dependentValue = variant.dependent_type === 'Color' ? displayColorName(variant.dependent_value) : variant.dependent_value;
    const parts = [
      value ? `${variant.variant_type}: ${value}` : '',
      dependentValue ? `${variant.dependent_type}: ${dependentValue}` : '',
    ].filter(Boolean);
    return parts.join(' / ');
  }
  return [variant.color, variant.size].filter(Boolean).join(' / ');
};
