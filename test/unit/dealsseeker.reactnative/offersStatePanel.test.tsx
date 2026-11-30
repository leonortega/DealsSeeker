import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { Button, Card, MD3LightTheme, Text as PaperText } from 'react-native-paper';
import { OffersStatePanel } from '../../../src/DealsSeeker.ReactNative/src/components/OffersStatePanel';

function componentProps(node: any, component: unknown): any {
  const visit = (fiber: any): any => {
    if (!fiber) {
      return null;
    }
    if (fiber.type === component) {
      return fiber.memoizedProps;
    }
    return visit(fiber.child) ?? visit(fiber.sibling);
  };
  let top = node.unstable_fiber;
  while (top?.return) {
    top = top.return;
  }
  return visit(top);
}

function hasComponent(node: any, component: unknown): boolean {
  const visit = (fiber: any): boolean => {
    if (!fiber) {
      return false;
    }
    if (fiber.type === component) {
      return true;
    }
    return visit(fiber.child) || visit(fiber.sibling);
  };
  let top = node.unstable_fiber;
  while (top?.return) {
    top = top.return;
  }
  return visit(top);
}
import type { Palette } from '../../../src/DealsSeeker.ReactNative/src/utils/theme';

const palette = {
  mode: 'light',
  background: '#f4efe6',
  backgroundRaised: '#efe5d8',
  panel: '#fff9f0',
  panelAlt: '#e6f0e6',
  card: '#fffdf8',
  border: '#d7c9b5',
  ink: '#1f3128',
  inkMuted: '#5f6d63',
  accent: '#b85c38',
  accentMuted: '#e9c9b8',
  success: '#2f6e46',
  danger: '#8d2f2f',
  shadow: 'rgba(31, 49, 40, 0.14)',
  overlay: 'rgba(22, 30, 28, 0.52)',
} as Palette;

describe('OffersStatePanel', () => {
  it('renders the message and its supporting hint', async () => {
    await render(<OffersStatePanel hint="Try another tag" palette={palette} title="No offers matched" />);

    expect(screen.getByText('No offers matched')).toBeTruthy();
    expect(screen.getByText('Try another tag')).toBeTruthy();
  });

  it('calls the recovery action when the action is pressed', async () => {
    const onAction = jest.fn();
    await render(
      <OffersStatePanel
        actionLabel="Clear filters"
        hint="Try another tag"
        onAction={onAction}
        palette={palette}
        title="No offers matched"
      />
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Clear filters' }));

    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('omits the action when no recovery action is provided', async () => {
    await render(<OffersStatePanel hint="Check your connection" palette={palette} title="Search failed" />);

    expect(screen.queryByRole('button')).toBeNull();
  });

  it('exposes the action label to assistive technology', async () => {
    await render(
      <OffersStatePanel
        actionLabel="Retry"
        hint="Check your connection"
        onAction={() => undefined}
        palette={palette}
        title="Search failed"
      />
    );

    expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();
  });

  it('uses Material 3 card and button surfaces (OFFERS.FAVORITES.001-R15)', async () => {
    await render(
      <OffersStatePanel
        actionLabel="Retry"
        hint="Check your connection"
        onAction={() => undefined}
        palette={palette}
        title="Search failed"
      />
    );

    expect(hasComponent(screen.root, Card)).toBe(true);
    expect(hasComponent(screen.root, Button)).toBe(true);
  });

  it('maps the panel caption and hint to Material 3 text variants', async () => {
    await render(<OffersStatePanel hint="Try another tag" palette={palette} title="No offers matched" />);

    expect(hasComponent(screen.root, PaperText)).toBe(true);
  });

  it('maps every panel string to an M3 type role without hand-picked typography', async () => {
    await render(
      <OffersStatePanel
        actionLabel="Retry"
        hint="Check your connection"
        onAction={() => undefined}
        palette={palette}
        title="Search failed"
      />
    );

    const title = StyleSheet.flatten(screen.getByText('Search failed').props.style);
    expect(title.fontSize).toBe(MD3LightTheme.fonts.titleMedium.fontSize);
    expect(title.fontWeight).toBe(MD3LightTheme.fonts.titleMedium.fontWeight);

    const hint = StyleSheet.flatten(screen.getByText('Check your connection').props.style);
    expect(hint.fontSize).toBe(MD3LightTheme.fonts.bodyMedium.fontSize);
    expect(hint.fontWeight).toBe(MD3LightTheme.fonts.bodyMedium.fontWeight);

    const action = within(screen.getByRole('button', { name: 'Retry' })).getByText('Retry');
    const actionStyle = StyleSheet.flatten(action.props.style);
    expect(actionStyle.fontSize).toBe(MD3LightTheme.fonts.labelLarge.fontSize);
    expect(actionStyle.fontWeight).toBe(MD3LightTheme.fonts.labelLarge.fontWeight);
  });

  it('uses Card.Title and Card.Actions for the caption, hint and recovery action', async () => {
    await render(
      <OffersStatePanel
        actionLabel="Retry"
        hint="Check your connection"
        onAction={() => undefined}
        palette={palette}
        title="Search failed"
      />
    );

    expect(hasComponent(screen.root, Card.Title)).toBe(true);
    expect(hasComponent(screen.root, Card.Actions)).toBe(true);
    expect(screen.getByText('Search failed')).toBeTruthy();
    expect(screen.getByText('Check your connection')).toBeTruthy();

    expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();
    const actionStyle = componentProps(screen.root, Button).style;
    expect(StyleSheet.flatten(actionStyle).minHeight).toBeGreaterThanOrEqual(44);
  });
});
