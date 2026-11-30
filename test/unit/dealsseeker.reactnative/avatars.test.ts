import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { Avatar, Text as PaperText, TouchableRipple } from 'react-native-paper';
import { AvatarPicker } from '../../../src/DealsSeeker.ReactNative/src/components/AvatarPicker';
import { platformTouchFloor } from '../../../src/DealsSeeker.ReactNative/src/utils/layout';
import {
  AVATAR_OPTIONS,
  DEFAULT_AVATAR_ID,
  avatarEmoji,
} from '../../../src/DealsSeeker.ReactNative/src/utils/avatars';

jest.mock('../../../src/DealsSeeker.ReactNative/src/hooks/useApp', () => ({
  useApp: () => ({
    palette: {
      accent: '#b85c38',
      accentMuted: '#e9c9b8',
      border: '#d7c9b5',
      card: '#fffdf8',
    },
    t: (key: string) => key,
  }),
}));

function findComponents(node: any, component: unknown): any[] {
  const found: any[] = [];
  const visit = (fiber: any): void => {
    if (!fiber) {
      return;
    }
    if (fiber.type === component) {
      found.push(fiber);
    }
    visit(fiber.child);
    visit(fiber.sibling);
  };
  let top = node.unstable_fiber;
  while (top?.return) {
    top = top.return;
  }
  visit(top);
  return found;
}

function hasComponent(node: any, component: unknown): boolean {
  return findComponents(node, component).length > 0;
}

describe('avatar utilities', () => {
  it('exposes ten unique avatars including the default', () => {
    expect(AVATAR_OPTIONS).toHaveLength(10);
    expect(AVATAR_OPTIONS[0].avatarId).toBe(DEFAULT_AVATAR_ID);
    expect(new Set(AVATAR_OPTIONS.map((option) => option.avatarId)).size).toBe(10);
  });

  it('returns the emoji of a known avatar', () => {
    expect(avatarEmoji('cat')).toBe('🐱');
  });

  it.each([undefined, null, '', 'unknown'])(
    'falls back to the default emoji for %p',
    (avatarId) => {
      expect(avatarEmoji(avatarId)).toBe(AVATAR_OPTIONS[0].emoji);
    }
  );

  it('renders avatar options with Material 3 ripple and text primitives', async () => {
    const view = await render(
      React.createElement(AvatarPicker, {
        onSelect: jest.fn(),
        selectedAvatarId: AVATAR_OPTIONS[0].avatarId,
      })
    );
    expect(hasComponent(view.root, TouchableRipple)).toBe(true);
    expect(hasComponent(view.root, PaperText)).toBe(true);
  });

  it('renders each emoji as Paper avatar artwork sized by the avatar (APP.SYMBOL.VOCABULARY.001-R5)', async () => {
    const onSelect = jest.fn();
    const view = await render(
      React.createElement(AvatarPicker, {
        onSelect,
        selectedAvatarId: AVATAR_OPTIONS[1].avatarId,
      })
    );

    const avatars = findComponents(view.root, Avatar.Text);
    expect(avatars).toHaveLength(AVATAR_OPTIONS.length);
    expect(avatars.map((avatar) => avatar.memoizedProps.label)).toEqual(
      AVATAR_OPTIONS.map((option) => option.emoji)
    );
    expect(
      avatars.every(
        (avatar) =>
          typeof avatar.memoizedProps.size === 'number' && avatar.memoizedProps.labelStyle === undefined
      )
    ).toBe(true);

    const cat = view.getByRole('button', { name: 'settings.avatar cat' });
    expect(cat.props.accessibilityState).toMatchObject({ selected: true });
    expect(StyleSheet.flatten(cat.props.style).height).toBeGreaterThanOrEqual(platformTouchFloor);
    expect(StyleSheet.flatten(cat.props.style).width).toBeGreaterThanOrEqual(platformTouchFloor);
    await fireEvent.press(view.getByLabelText('settings.avatar smile'));
    expect(onSelect).toHaveBeenCalledWith('smile');
  });
});
