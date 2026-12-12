import { render, screen } from '@testing-library/react-native';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const palette = {
  mode: 'light' as const,
  background: '#FFF8F8',
  panel: '#F3E5E9',
  panelAlt: '#F6DDE4',
  card: '#FFFBFE',
  border: '#847377',
  ink: '#201A1B',
  inkMuted: '#524346',
  accent: '#984061',
  accentMuted: '#FFD9E2',
  accentText: '#3E001D',
  onAccent: '#FFFFFF',
  success: '#2E6B3A',
  danger: '#B3261E',
  onDanger: '#FFFFFF',
};

describe('APP.M3E.001 frame renderer', () => {
  it('keeps an exact copy of the approved design document', () => {
    const inApp = readFileSync(join(__dirname, '../../../src/DealsSeeker.ReactNative/src/m3e/design.json'), 'utf8');
    const source = readFileSync(join(__dirname, '../../../m3e-build/design.json'), 'utf8');

    expect(inApp).toBe(source);
  });

  it('draws every designed item of the immersive feed frame', async () => {
    const { M3eFrame } = require('../../../src/DealsSeeker.ReactNative/src/m3e/frame.android');

    await render(<M3eFrame frameId="of_feed" palette={palette} />);

    expect(screen.getByText('Within 1.5 km')).toBeTruthy();
    expect(screen.getByText('Favorites only')).toBeTruthy();
    expect(screen.getByText('Promoted')).toBeTruthy();
    expect(screen.getByText('Taco Tuesday · 30% off')).toBeTruthy();
    expect(screen.getByText('Casa Taco · 1200 m · Open until 22:00')).toBeTruthy();
    expect(screen.getByText('Offer saved')).toBeTruthy();
  });

  it('binds real data over the designed placeholders', async () => {
    const { M3eFrame } = require('../../../src/DealsSeeker.ReactNative/src/m3e/frame.android');

    await render(
      <M3eFrame
        frameId="of_feed"
        palette={palette}
        bindings={{
          'of_feed:i15_0': { label: 'Casa Taco — 2 for 1' },
          'of_feed:i13_0': { hidden: true },
        }}
      />
    );

    expect(screen.getByText('Casa Taco — 2 for 1')).toBeTruthy();
    expect(screen.queryByText('Taco Tuesday — 30% off')).toBeNull();
    expect(screen.queryByText('Promoted')).toBeNull();
  });

  it('draws the authored backdrop behind every view but the immersive feed (APP.THEME.001-R21)', async () => {
    const { M3eFrame } = require('../../../src/DealsSeeker.ReactNative/src/m3e/frame.android');

    await render(<M3eFrame frameId="ac_settings" palette={palette} />);
    expect(screen.getByTestId('ac_settings-backdrop', { includeHiddenElements: true })).toBeTruthy();

    await render(<M3eFrame frameId="of_feed" palette={palette} />);
    expect(screen.queryByTestId('of_feed-backdrop', { includeHiddenElements: true })).toBeNull();
  });

  it('rejects a frame id that is not part of the approved design', async () => {
    const { M3eFrame } = require('../../../src/DealsSeeker.ReactNative/src/m3e/frame.android');

    await expect(render(<M3eFrame frameId="of_unknown" palette={palette} />)).rejects.toThrow(
      'APP.M3E.001: unknown frame of_unknown'
    );
  });

  it('covers every approved frame with at least one designed group', () => {
    const { m3eDesign } = require('../../../src/DealsSeeker.ReactNative/src/m3e/frame.android');

    expect(m3eDesign.frames).toHaveLength(48);
    for (const frame of m3eDesign.frames) {
      const groups = m3eDesign.groups.filter((group: { id: string }) => group.id.startsWith(`${frame.id}:`));
      expect({ frame: frame.id, groups: groups.length }).toEqual({ frame: frame.id, groups: expect.any(Number) });
      expect(groups.length).toBeGreaterThan(0);
    }
  });
});
