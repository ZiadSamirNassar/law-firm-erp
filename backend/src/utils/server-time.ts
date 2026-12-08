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


/**
 * Converts a 24-hour `HH:mm[:ss]` time into 12-hour format with an Arabic period.
 *
 * Process: reads hours and minutes, picks `صباحًا` (before 12:00) or `مساءً` (12:00 onward),
 * and maps hour 0 / 12 to 12. The input is already in the configured server timezone,
 * so no timezone conversion happens here.
 *
 * @param time - Time string such as '09:15:30' or '21:05:00'.
 * @returns e.g. '9:15 صباحًا' / '9:05 مساءً'; the input unchanged if it cannot be parsed.
 * @throws Nothing.
 */
export function formatTime12hArabic(time: string): string {
  const [hours, minutes] = time.split(':').map(Number);
  if (!Number.isInteger(hours) || !Number.isInteger(minutes)) return time;

  const period = hours >= 12 ? 'مساءً' : 'صباحًا';
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${String(minutes).padStart(2, '0')} ${period}`;
}