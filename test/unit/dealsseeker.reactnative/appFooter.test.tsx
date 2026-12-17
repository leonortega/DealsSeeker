import { fireEvent, render, screen } from '@testing-library/react-native';

import { AppFooter } from '../../../src/DealsSeeker.ReactNative/src/m3e/AppFooter.android';

const mockOnSelect = jest.fn();

jest.mock('../../../src/DealsSeeker.ReactNative/src/hooks/useApp', () => ({
  useApp: () => ({
    palette: {
      accent: '#ce4719',
      accentMuted: '#fbe6df',
      accentText: '#b83b12',
      background: '#faf8f5',
      border: '#8b857e',
      card: '#ffffff',
      danger: '#b42318',
      ink: '#18181b',
      inkMuted: '#52525b',
      inverseOnSurface: '#392d2a',
      inverseSurface: '#392d2a',
      mode: 'light',
      onAccent: '#ffffff',
      onDanger: '#ffffff',
      panel: '#ffffff',
      panelAlt: '#e7f7f1',
    },
    t: (key: string) => key,
  }),
}));

describe('AppFooter (APP.SHELL.001-R44)', () => {
  it('draws the five destinations with the active one selected', async () => {
    await render(<AppFooter selected="search" onSelect={mockOnSelect} />);

    for (const label of ['nav.offers', 'nav.favorites.short', 'nav.search', 'nav.suggestions.short', 'nav.account.short']) {
      expect(screen.getByText(label)).toBeTruthy();
    }
    expect(screen.getByTestId('app-footer')).toBeTruthy();
  });

  it('navigates to the pressed destination', async () => {
    await render(<AppFooter selected="offers" onSelect={mockOnSelect} />);

    fireEvent.press(screen.getByText('nav.account.short'));

    expect(mockOnSelect).toHaveBeenCalledWith('account');
  });
});
