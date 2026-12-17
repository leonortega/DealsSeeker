import {
  AVATAR_OPTIONS,
  DEFAULT_AVATAR_ID,
  FACE_EMOJIS,
  avatarEmoji,
} from '../../../src/DealsSeeker.ReactNative/src/utils/avatars';

describe('avatar utilities', () => {
  it('offers every face emoji as a unique avatar', () => {
    expect(AVATAR_OPTIONS.length).toBeGreaterThan(100);
    expect(AVATAR_OPTIONS).toHaveLength(FACE_EMOJIS.length);
    expect(new Set(AVATAR_OPTIONS.map((option) => option.avatarId)).size).toBe(AVATAR_OPTIONS.length);
    expect(avatarEmoji(DEFAULT_AVATAR_ID)).toBe('🙂');
  });

  it('includes human and animal faces', () => {
    expect(FACE_EMOJIS).toContain('😀');
    expect(FACE_EMOJIS).toContain('🐱');
    expect(FACE_EMOJIS).toContain('🐼');
    expect(FACE_EMOJIS).toContain('🦊');
  });

  it('shows an emoji avatar as itself', () => {
    expect(avatarEmoji('🐱')).toBe('🐱');
  });

  it('keeps showing an avatar saved by an earlier build', () => {
    expect(avatarEmoji('cat')).toBe('🐱');
    expect(avatarEmoji('smile')).toBe('🙂');
  });

  it.each([undefined, null, '', 'unknown', '🚀'])(
    'falls back to the default emoji for %p',
    (avatarId) => {
      expect(avatarEmoji(avatarId)).toBe('🙂');
    }
  );
});
