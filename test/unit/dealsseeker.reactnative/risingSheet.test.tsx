import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { M3eRisingSheet } from '../../../src/DealsSeeker.ReactNative/src/m3e/M3eRisingSheet.android';

const palette = {
  mode: 'light',
  accent: '#b85c38',
  background: '#ffffff',
  border: '#d7c9b5',
  card: '#fffdf8',
  ink: '#1f3128',
  inkMuted: '#5f6d63',
  panel: '#fff9f0',
} as never;

describe('M3eRisingSheet', () => {
  const onClose = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  async function renderSheet(footer?: React.ReactNode) {
    await render(
      <M3eRisingSheet
        closeLabel="Close"
        footer={footer}
        onClose={onClose}
        palette={palette}
        testIDPrefix="m3e-panel"
        title="Comments"
      >
        <Text>Panel body</Text>
      </M3eRisingSheet>
    );
  }

  it('shows the title, the grabber and the close action', async () => {
    await renderSheet();

    expect(screen.getByText('Comments')).toBeTruthy();
    expect(screen.getByText('Panel body')).toBeTruthy();
    expect(screen.getByTestId('m3e-panel-grabber')).toBeTruthy();
    expect(screen.getByTestId('m3e-panel-close')).toBeTruthy();
  });

  it('closes only once the exit animation has finished', async () => {
    await renderSheet();

    fireEvent.press(screen.getByTestId('m3e-panel-close'));

    // The reanimated mock completes `withTiming` immediately, so the finish
    // callback is what reports the panel as closed.
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('keeps a footer pinned under the content', async () => {
    await renderSheet(<Text>Footer band</Text>);

    expect(screen.getByText('Panel body')).toBeTruthy();
    expect(screen.getByText('Footer band')).toBeTruthy();
  });
});
