import { relativeTime } from '../../../src/DealsSeeker.ReactNative/src/utils/relativeTime';

const t = (key: string) =>
  ({
    'comments.time.justNow': 'Just now',
    'comments.time.minutes': '{count} min ago',
    'comments.time.hours': '{count} h ago',
    'comments.time.days': '{count} d ago',
  })[key] ?? key;

const at = (iso: string) => Date.parse(iso);

describe('relativeTime', () => {
  const now = at('2026-12-09T12:00:00Z');

  it('reads as just now within the first minute', () => {
    expect(relativeTime('2026-12-09T11:59:30Z', 'en', t, now)).toBe('Just now');
  });

  it('counts minutes, hours and days', () => {
    expect(relativeTime('2026-12-09T11:55:00Z', 'en', t, now)).toBe('5 min ago');
    expect(relativeTime('2026-12-09T09:00:00Z', 'en', t, now)).toBe('3 h ago');
    expect(relativeTime('2026-12-07T12:00:00Z', 'en', t, now)).toBe('2 d ago');
  });

  it('falls back to a localized date after a week', () => {
    expect(relativeTime('2026-11-01T12:00:00Z', 'en', t, now)).toBe('Nov 1');
  });

  it('stays empty for an unreadable timestamp', () => {
    expect(relativeTime('not-a-date', 'en', t, now)).toBe('');
  });
});
