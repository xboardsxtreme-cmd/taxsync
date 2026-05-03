/** POS and delivery options; business type filters which appear in steps 2–3. */

export const POS_OPTIONS = [
  { id: 'toast', labelKey: 'posToast' },
  { id: 'clover', labelKey: 'posClover' },
  { id: 'square', labelKey: 'posSquare' },
  { id: 'lightspeed', labelKey: 'posLightspeed' },
  { id: 'revel', labelKey: 'posRevel' },
  { id: 'touchbistro', labelKey: 'posTouchbistro' },
  { id: 'other', labelKey: 'posOther' },
];

export const PLATFORM_OPTIONS = [
  { id: 'doordash', labelKey: 'platDoorDash', cdtfaDirectRemit: false },
  { id: 'ubereats', labelKey: 'platUberEats', cdtfaDirectRemit: true },
  { id: 'grubhub', labelKey: 'platGrubhub', cdtfaDirectRemit: false },
  { id: 'slice', labelKey: 'platSlice', cdtfaDirectRemit: true },
  { id: 'paytronix', labelKey: 'platPaytronix', cdtfaDirectRemit: false },
  { id: 'other', labelKey: 'platOther', cdtfaDirectRemit: false },
];

export const BUSINESS_TYPES = [
  { id: 'restaurant', labelKey: 'bizRestaurant' },
  { id: 'retail', labelKey: 'bizRetail' },
  { id: 'salon_spa', labelKey: 'bizSalonSpa' },
  { id: 'food_truck', labelKey: 'bizFoodTruck' },
  { id: 'ecommerce', labelKey: 'bizEcommerce' },
  { id: 'cannabis', labelKey: 'bizCannabis' },
  { id: 'other', labelKey: 'bizOther' },
];

/** Which POS ids each business type may pick (fiscal logic unchanged). */
const POS_BY_BIZ = {
  restaurant: ['toast', 'clover', 'square', 'lightspeed', 'revel', 'touchbistro', 'other'],
  retail: ['clover', 'square', 'lightspeed', 'revel', 'other'],
  salon_spa: ['square', 'clover', 'lightspeed', 'other'],
  food_truck: ['square', 'toast', 'clover', 'other'],
  ecommerce: ['square', 'lightspeed', 'other'],
  cannabis: ['clover', 'square', 'other'],
  other: ['toast', 'clover', 'square', 'lightspeed', 'revel', 'touchbistro', 'other'],
};

/** Which delivery platform ids each business type may pick. */
const PLAT_BY_BIZ = {
  restaurant: ['doordash', 'ubereats', 'grubhub', 'slice', 'paytronix', 'other'],
  retail: ['doordash', 'ubereats', 'grubhub', 'slice', 'paytronix', 'other'],
  salon_spa: ['slice', 'paytronix', 'other'],
  food_truck: ['doordash', 'ubereats', 'grubhub', 'slice', 'other'],
  ecommerce: ['ubereats', 'grubhub', 'slice', 'other'],
  cannabis: ['other'],
  other: ['doordash', 'ubereats', 'grubhub', 'slice', 'paytronix', 'other'],
};

export function posChoicesForBusiness(businessTypeId) {
  const ids = POS_BY_BIZ[businessTypeId] || POS_BY_BIZ.other;
  return POS_OPTIONS.filter((p) => ids.includes(p.id));
}

export function platformChoicesForBusiness(businessTypeId) {
  const ids = PLAT_BY_BIZ[businessTypeId] || PLAT_BY_BIZ.other;
  return PLATFORM_OPTIONS.filter((p) => ids.includes(p.id));
}
