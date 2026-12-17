/**
 * The compact "time ago" label shown beside a comment author
 * (OFFERS.COMMENTS.001-R5). Labels come from the app translations so they stay
 * localized; only dates older than a week fall back to the locale's date format.
 */
export function relativeTime(
  createdAtUtc: string,
  language: string,
  t: (key: string) => string,
  now = Date.now()
): string {
  const then = Date.parse(createdAtUtc);
  if (Number.isNaN(then)) {
    return '';
  }

  const seconds = Math.max(0, Math.round((now - then) / 1000));
  if (seconds < 60) {
    return t('comments.time.justNow');
  }

  const minutes = Math.round(seconds / 60);
  if (minutes < 60) {
    return t('comments.time.minutes').replace('{count}', String(minutes));
  }

  const hours = Math.round(minutes / 60);
  if (hours < 24) {
    return t('comments.time.hours').replace('{count}', String(hours));
  }

  const days = Math.round(hours / 24);
  if (days < 7) {
    return t('comments.time.days').replace('{count}', String(days));
  }

  return new Date(then).toLocaleDateString(language, { day: 'numeric', month: 'short' });
}
