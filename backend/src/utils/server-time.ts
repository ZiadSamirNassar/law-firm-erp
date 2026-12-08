/** Date and time of "now" as seen in the configured server timezone. */
export interface ServerDateTime {
  /** Calendar date, format `YYYY-MM-DD`. */
  date: string;
  /** Wall-clock time, format `HH:mm:ss` (24h). */
  time: string;
}

/**
 * Resolves the IANA timezone used for attendance dates.
 *
 * Process: returns `configured` when it is a valid IANA zone, otherwise the
 * timezone the server process is running in.
 *
 * @param configured - Optional value of the APP_TIMEZONE env variable (e.g. 'Africa/Cairo').
 * @returns A valid IANA timezone name.
 * @throws Nothing: an invalid value silently falls back to the server timezone.
 */
export function resolveTimeZone(configured?: string): string {
  const fallback = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (!configured) return fallback;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: configured });
    return configured;
  } catch {
    return fallback;
  }
}

/**
 * Returns the current server date and time in the given timezone.
 *
 * Process: formats `now` with Intl using a 24h cycle and reads the parts.
 *
 * @param timeZone - A valid IANA timezone (see resolveTimeZone).
 * @param now - Instant to format (defaults to the current instant; injectable for tests).
 * @returns `{ date: 'YYYY-MM-DD', time: 'HH:mm:ss' }`.
 * @throws Nothing for a valid timezone.
 */
export function getServerDateTime(timeZone: string, now: Date = new Date()): ServerDateTime {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);

  const get = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find((p) => p.type === type)?.value ?? '00';

  return {
    date: `${get('year')}-${get('month')}-${get('day')}`,
    time: `${get('hour')}:${get('minute')}:${get('second')}`,
  };
}