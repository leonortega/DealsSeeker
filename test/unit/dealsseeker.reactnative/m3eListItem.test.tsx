/**
 * APP.M3E.001: a grouped list rounds only its outer corners and tints its rows
 * from the Material 3 theme, so adjacent rows read as one container.
 */
import { render, screen } from '@testing-library/react-native';
import { M3eListItem } from '../../../src/DealsSeeker.ReactNative/src/m3e/kit.android';

describe('M3eListItem grouped list', () => {
  it('tints a grouped row with the theme container and its content roles', async () => {
    await render(<M3eListItem title="Fresh bakery box" supporting="800 m · Bakery" groupPosition="first" testID="row" />);

    const row = screen.getByTestId('row');
    expect(row.props.colors.containerColor).toBe('#fbe3b6FF');
    expect(row.props.colors.contentColor).toBe('#261a00FF');
    expect(row.props.colors.supportingContentColor).toBe('#261a00FF');
  });

  it('leaves an ungrouped row on the default list colors', async () => {
    await render(<M3eListItem title="Fresh bakery box" supporting="800 m · Bakery" testID="row" />);

    expect(screen.getByTestId('row').props.colors).toBeUndefined();
  });

  it('separates adjacent rows with a thin line and keeps the group ends clean', async () => {
    await render(
      <>
        <M3eListItem title="First" groupPosition="first" testID="first" />
        <M3eListItem title="Middle" groupPosition="middle" testID="middle" />
        <M3eListItem title="Last" groupPosition="last" testID="last" />
      </>
    );

    expect(screen.queryByTestId('first:separator')).toBeNull();
    expect(screen.getByTestId('middle:separator')).toBeTruthy();
    expect(screen.getByTestId('last:separator')).toBeTruthy();
  });
});
