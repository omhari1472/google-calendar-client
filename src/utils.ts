/**
 * Converts epoch timestamp (in seconds) to ISO date string
 */
export function getISODateStringFromEpoch(epochSeconds: number): string {
  return new Date(epochSeconds * 1000).toISOString();
}

/**
 * Generates a UUID v4. Uses the platform's secure generator when there is one.
 */
export function generateUuid(): string {
  const secure = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  if (secure?.randomUUID) return secure.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/** A calendar or event id, safe to place in a URL path (calendar ids contain `@` and `#`). */
export function pathId(id: string): string {
  return encodeURIComponent(id);
}
