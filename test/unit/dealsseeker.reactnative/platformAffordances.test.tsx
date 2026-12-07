import { render, screen } from '@testing-library/react-native';
import fs from 'fs';
import path from 'path';
import { Platform } from 'react-native';
import { CreateOfferFab } from '../../../src/DealsSeeker.ReactNative/src/components/CreateOfferFab';
import { touchFloor } from '../../../src/DealsSeeker.ReactNative/src/utils/layout';
import type { Palette } from '../../../src/DealsSeeker.ReactNative/src/utils/theme';

jest.mock('@expo/vector-icons', () => {
  const React = require('react');
  const { Text } = require('react-native');
  const glyph = (prefix: string) => ({ name, ...props }: { name: string }) =>
    React.createElement(Text, { ...props, testID: `${prefix}-${name}` });
  return { Ionicons: glyph('ionicon'), MaterialIcons: glyph('materialicon'), MaterialCommunityIcons: glyph('materialcommunityicon') };
});

const ReactNative = jest.requireActual<typeof import('react-native')>('react-native');
jest.spyOn(ReactNative, 'useWindowDimensions').mockReturnValue({
  width: 900,
  height: 700,
  fontScale: 1,
  scale: 2,
} as never);

jest.mock('../../../src/DealsSeeker.ReactNative/src/hooks/useApp', () => ({
  useApp: () => ({
    palette: {
      accent: '#b85c38',
      accentMuted: '#e9c9b8',
      accentText: '#8a5a00',
      backdrop: '#121417',
      border: '#d7c9b5',
      card: '#fffdf8',
      danger: '#8d2f2f',
      highlight: '#0d7a5f',
      ink: '#1f3128',
      inkMuted: '#5f6d63',
      onAccent: '#ffffff',
      onDanger: '#ffffff',
      onHighlight: '#ffffff',
      panel: '#fff9f0',
      panelAlt: '#e6f0e6',
    },
    t: (key: string) => key,
  }),
}));

jest.mock('../../../src/DealsSeeker.ReactNative/src/hooks/useOfferImageUri', () => ({
  useOfferImageUri: () => null,
}));

const palette = { accent: '#ce4719', border: '#8b857e', ink: '#18181b', onAccent: '#ffffff', panel: '#ffffff' } as Palette;

function setPlatform(os: 'ios' | 'android') {
  (Platform as unknown as { OS: string }).OS = os;
}

describe('platform-native touch affordances (APP.SHELL.002-R11)', () => {
  beforeEach(() => setPlatform('ios'));

  it('uses the larger touch floor on Android and the standard floor on iOS', () => {
    expect(touchFloor('android')).toBe(48);
    expect(touchFloor('ios')).toBe(44);
  });

  it('uses the one platform vocabulary for the Create action', async () => {
    await render(<CreateOfferFab label="Create" onPress={jest.fn()} palette={palette} />);
    expect(screen.getByRole('button', { name: 'Create' })).toBeTruthy();

    setPlatform('android');
    await render(<CreateOfferFab label="Create" onPress={jest.fn()} palette={palette} />);
    const source = fs.readFileSync(
      path.resolve(__dirname, '../../../src/DealsSeeker.ReactNative/src/components/CreateOfferFab.tsx'),
      'utf8'
    );
    expect(source).toMatch(/icon="plus"/);
  });
});
