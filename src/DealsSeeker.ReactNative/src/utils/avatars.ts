export interface AvatarOption {
  avatarId: string;
  emoji: string;
}

/**
 * Every face emoji the avatar picker offers, human and animal faces included
 * (ACCOUNT.PROFILE.AVATAR.001). The emoji itself is the avatar id, so the same
 * value persists on the profile and renders on every device.
 */
export const FACE_EMOJIS: readonly string[] = [
  '🙂', '😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣', '🥲',
  '😊', '😇', '🙃', '😉', '😌', '😍', '🥰', '😘', '😗', '😙',
  '😚', '😋', '😛', '😝', '😜', '🤪', '🤨', '🧐', '🤓', '😎',
  '🥸', '🤩', '🥳', '😏', '😒', '😞', '😔', '😟', '😕', '🙁',
  '☹️', '😣', '😖', '😫', '😩', '🥺', '😢', '😭', '😤', '😠',
  '😡', '🤬', '🤯', '😳', '🥵', '🥶', '😱', '😨', '😰', '😥',
  '😓', '🤗', '🤔', '🫣', '🤭', '🫢', '🫡', '🤫', '🫠', '🤥',
  '😶', '🫥', '😐', '🫤', '😑', '😬', '🙄', '😯', '😦', '😧',
  '😮', '😲', '🥱', '😴', '🤤', '😪', '😮💨', '😵', '😵💫', '🤐',
  '🥴', '🤢', '🤮', '🤧', '😷', '🤒', '🤕', '🤠', '😈', '👿',
  '👹', '👺', '🤡', '💩', '👻', '💀', '☠️', '👽', '👾', '🤖',
  '🎃',
  '😺', '😸', '😹', '😻', '😼', '😽', '🙀', '😿', '😾',
  '🙈', '🙉', '🙊',
  '🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯',
  '🦁', '🐮', '🐷', '🐸', '🐵', '🐔', '🐧', '🐦', '🐤', '🐣',
  '🐥', '🦆', '🦅', '🦉', '🦇', '🐺', '🐗', '🐴', '🦄', '🐝',
  '🐛', '🦋', '🐌', '🐞', '🐜', '🦟', '🦗', '🕷️', '🦂', '🐢',
  '🐍', '🦎', '🦖', '🦕', '🐙', '🦑', '🦐', '🦞', '🦀', '🐡',
  '🐠', '🐟', '🐬', '🐳', '🐋', '🦈', '🦭', '🐊', '🐅', '🐆',
  '🦓', '🦍', '🦧', '🐘', '🦛', '🦏', '🐪', '🐫', '🦒', '🦘',
  '🦬', '🐃', '🐂', '🐄', '🐎', '🐖', '🐏', '🐑', '🦙', '🐐',
  '🦌', '🐕', '🐩', '🦮', '🐈', '🐓', '🦃', '🦚', '🦜', '🦢',
  '🦩', '🕊️', '🐇', '🦝', '🦨', '🦡', '🦫', '🦦', '🦥', '🐁',
  '🐀', '🐿️', '🦔',
];

export const AVATAR_OPTIONS: readonly AvatarOption[] = FACE_EMOJIS.map((emoji) => ({
  avatarId: emoji,
  emoji,
}));

export const DEFAULT_AVATAR_ID = '🙂';

/**
 * Ids stored by earlier builds, kept readable so a saved avatar still shows
 * until the user picks a new one. The API normalizes them on read.
 */
const LEGACY_AVATAR_EMOJIS: Record<string, string> = {
  smile: '🙂',
  cat: '🐱',
  dog: '🐶',
  fox: '🦊',
  panda: '🐼',
  robot: '🤖',
  alien: '👽',
  ghost: '👻',
};

export function avatarEmoji(avatarId?: string | null): string {
  if (!avatarId) {
    return DEFAULT_AVATAR_ID;
  }
  const match = AVATAR_OPTIONS.find((option) => option.avatarId === avatarId);
  if (match) {
    return match.emoji;
  }
  return LEGACY_AVATAR_EMOJIS[avatarId] ?? DEFAULT_AVATAR_ID;
}
