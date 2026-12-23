/** Current time without milliseconds, so it survives a MySQL DATETIME round trip unchanged. */
export function archiveTimestamp(): Date {
  const now = new Date();
  now.setMilliseconds(0);
  return now;
}
