/**
 * Shared filename sanitization and Excel theme utilities across pipeline steps.
 */
export function sanitizePropertyName(propertyName: string, deliverableLabel: string): string {
  const trimmed = propertyName.trim();
  if (!trimmed) {
    throw new Error(`Property name is required to build the ${deliverableLabel} filename.`);
  }

  return trimmed
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildDeliverableFilename(
  propertyName: string,
  suffix: string,
  ext: 'xlsx' | 'pptx' | 'pdf' = 'xlsx'
): string {
  const sanitized = sanitizePropertyName(propertyName, suffix);
  return `${sanitized} - ${suffix}.${ext}`;
}
