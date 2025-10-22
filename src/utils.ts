/**
 * Converts epoch timestamp (in seconds) to ISO date string
 */
export function getISODateStringFromEpoch(epochSeconds: number): string {
  return new Date(epochSeconds * 1000).toISOString();
}

/**
 * Generates a UUID v4
 */
export function generateUuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

