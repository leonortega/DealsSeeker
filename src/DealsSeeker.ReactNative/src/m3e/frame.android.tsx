/**
 * APP.M3E.001 frame renderer.
 *
 * `design.json` is the single source of truth for the finished design: the
 * renderer walks the frame's groups in canvas order and draws each item at its
 * designed position with a real Jetpack Compose primitive. A screen only
 * supplies data/behaviour per item id (`bindings`) and a press fallback; the
 * visual structure stays an exact copy of the frame.
 */
import { useRef, useState, type ReactElement, type ReactNode } from 'react';
import { Image as RNImage, StyleSheet, View, useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RNHostView, Shape } from '@expo/ui/jetpack-compose';
import { background, clickable, clip, padding as paddingModifier } from '@expo/ui/jetpack-compose/modifiers';
import {
  Box,
  Column,
  Icon,
  Image,
  M3eBottomNav,
  M3eButton,
  M3eCard,
  M3eChip,
  M3eExtendedFab,
  M3eIconButton,
  M3eListItem,
  M3eLoading,
  M3eProgress,
  M3eRadioRow,
  M3eSearchInput,
  M3eSnackbar,
  M3eSwitchRow,
  M3eTabs,
  M3eText,
  M3eTheme,
  M3E_SHAPE,
  Row,
  Surface,
  fillMaxSize,
  fillMaxWidth,
  height as heightModifier,
  m3eAndroidIconSource,
  m3eClipShape,
  offset as offsetModifier,
  semantics,
  size,
  testIdModifier,
  verticalScroll,
  width as widthModifier,
  type M3eAndroidIconName,
} from './kit.android';
import { zIndex as zIndexModifier } from '@expo/ui/jetpack-compose/modifiers';
import { mapBackdropUriFor, referenceColorsForMode, referenceLeadingChipForMode, topChipColorsForMode } from './referenceDesign';
import designDocument from './design.json';
import { withAlpha } from '../utils/theme';

export interface M3eDesignItem {
  id: string;
  label: string;
  icon: M3eAndroidIconName | null;
  icon2?: M3eAndroidIconName | null;
  /** Position badge drawn in place of the leading icon (map offer list). */
  leadingNumber?: number;
  variant: 'filled' | 'tonal' | 'peach' | 'text' | 'outlined';
  kind: string;
  size?: number;
  size2?: number;
  /** Designed width in dp, when it differs from the remaining column width. */
  width?: number;
  supporting?: string;
  bold?: boolean;
  /** Text alignment inside the item's designed width (for example a counter). */
  align?: 'left' | 'center' | 'right';
  checked?: boolean;
  selected?: number;
  tabs?: Array<{ icon?: M3eAndroidIconName; label: string }>;
  fill?: string;
  radiusTop?: number;
  radiusBottom?: number;
  value?: number;
}

export interface M3eDesignGroup {
  id: string;
  x: number;
  y: number;
  /** Canvas flow direction for a group with more than one item. */
  axis?: 'x' | 'y';
  items: M3eDesignItem[];
}

export interface M3eDesignFrame {
  id: string;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  note: string;
}

interface DesignDocument {
  frames: M3eDesignFrame[];
  groups: M3eDesignGroup[];
}

const design = designDocument as unknown as DesignDocument;

/**
 * Frames that do not take the shared authored backdrop (APP.THEME.001-R21): the
 * immersive feed frames, whose full-bleed offer photo is the background; the
 * views whose host already draws the authored backdrop itself; and the scrim
 * overlays and status surfaces, which keep showing the view beneath them.
 */
const BACKDROP_SKIP_FRAMES = new Set([
  'ac_avatar_picker',
  'ac_login',
  'ac_register',
  'of_detail_status',
  'of_feed',
  'of_map',
  'of_sign_in_guard',
  'of_undo_status',
  'sh_fav_empty',
  'sh_fav_error',
  'sh_favorites',
  'sh_help',
  'sh_onboarding',
  'st_comments',
  'st_loading_immersive',
]);

const backdropStyles = StyleSheet.create({
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
});

/** Real data and behaviour for one designed item. */
export interface M3eFrameBinding {
  label?: string;
  supporting?: string;
  icon?: M3eAndroidIconName | null;
  /** Trailing top app bar action the frame does not draw itself (APP.HELP.001-R1 via APP.M3E.001-R9). */
  icon2?: M3eAndroidIconName | null;
  /** Trailing affordance of a list row (for example the selected check mark). */
  trailingIcon?: M3eAndroidIconName | null;
  /** Handler for a list row's trailing affordance; defaults to the row press. */
  onTrailingPress?: () => void;
  imageUri?: string | null;
  color?: string;
  /** Overrides the designed button/chip emphasis (for example a toggled favorite). */
  variant?: 'filled' | 'tonal' | 'peach' | 'text' | 'outlined';
  /** Blocks a control until the screen allows it (for example an empty comment). */
  disabled?: boolean;
  selected?: number;
  checked?: boolean;
  /** Position badge drawn in place of a list row's leading icon. */
  leadingNumber?: number;
  /** Offer photo drawn as the list row's leading visual instead of an icon. */
  leadingImageUri?: string | null;
  /** Full-bleed image: extend the designed height through the bottom system inset. */
  bleedToEdge?: boolean;
  /** Localized labels/icons for tabs, bottom navigation and nav rail items. */
  tabs?: Array<{ icon?: M3eAndroidIconName; label: string }>;
  /** Track color drawn behind a segmented tabs row (the reference segmented pill). */
  trackColor?: string;
  /** Progress 0-100 for linear progress items. */
  value?: number;
  /** Editable text state for search bars and text fields. */
  inputValue?: string;
  onInputChange?: (value: string) => void;
  onInputSubmit?: () => void;
  /** Focuses the editable item when it mounts (first offending field, ADD.OFFER.UX.001-R11). */
  autoFocus?: boolean;
  maxLength?: number;
  /** Draws the field's outline in the danger role while the value is invalid. */
  isError?: boolean;
  hidden?: boolean;
  testID?: string;
  onPress?: () => void;
  /** Secondary action of a top app bar (its trailing icon). */
  onActionPress?: () => void;
  /** Accessible name of the top app bar's trailing action. */
  actionLabel?: string;
  onCheckedChange?: (checked: boolean) => void;
  /** Index callback for tabs, bottom navigation and segmented controls. */
  onSelect?: (index: number) => void;
  /** Outer-corner treatment of a row inside a grouped list. */
  groupPosition?: 'first' | 'middle' | 'last' | 'single';
  /** Full replacement; used for map, camera and other React Native views. */
  render?: () => ReactNode;
}

/** Required control that the approved frame does not draw itself. */
export interface M3eFrameExtra {
  id: string;
  /** Position in frame canvas dp. */
  x: number;
  y: number;
  width?: number;
  height?: number;
  /** Stacking order above designed groups; status surfaces use 2 to cover floating actions (zIndex 1). */
  zIndex?: number;
  render: () => ReactNode;
}

export interface M3eFramePalette {
  mode: 'light' | 'dark';
  background: string;
  panel: string;
  panelAlt: string;
  card: string;
  border: string;
  ink: string;
  inkMuted: string;
  accent: string;
  accentMuted: string;
  accentText: string;
  onAccent: string;
  success: string;
  danger: string;
  onDanger: string;
  inverseSurface: string;
  inverseOnSurface: string;
}

export interface M3eFrameProps {
  frameId: string;
  palette: M3eFramePalette;
  bindings?: Record<string, M3eFrameBinding>;
  /** Required controls placed in frame canvas coordinates. */
  extras?: M3eFrameExtra[];
  /** Fallback press handler for items the screen did not bind. */
  onItemPress?: (item: M3eDesignItem, group: M3eDesignGroup) => void;
  /** Canvas width in dp. Defaults to the window width. */
  width?: number;
  /**
   * Available height in dp. When the frame is taller than the space the screen
   * gives it, vertical positions compress just enough to keep the last row (the
   * shared footer) on screen instead of spilling under the system gesture bar.
   */
  height?: number;
  /**
   * Set to `false` for frames that intentionally run behind a real native bar
   * (APP.M3E.001 O1): geometry stays at the design's proportions.
   */
  fit?: boolean;
  /**
   * Which bar provides the frame's footer. `native` (the default under the tab
   * navigator) skips the designed bottom navigation and reserves its 80dp band,
   * so the real native tab bar is the only footer on screen.
   */
  footer?: 'frame' | 'native';
  /**
   * Design-space height treated as the content area. Overrides the footer
   * reservation for surfaces that draw no footer of their own (a sheet that
   * covers the screen): the whole canvas scales into the space it is given.
   */
  contentHeight?: number;
  /** Scroll frames that are taller than the device. */
  scroll?: boolean;
  testID?: string;
  /**
   * Canvas background. Overlays (sheets) leave it transparent so the content behind
   * shows through the design's scrim area.
   */
  canvasBackground?: string;
  /** Overlays (dialogs, sheets) that must share the frame's Compose host. */
  children?: ReactNode;
}

/** Item width in design dp, before scaling; `undefined` keeps intrinsic size. */
/**
 * Item width in design dp, before scaling; `undefined` keeps intrinsic size.
 * `availWidth` is the frame width left after the item's own group offset, so a
 * frame whose content column starts further in (the wide place frame) keeps the
 * design's 16dp right margin instead of running to the canvas edge.
 */
function designedWidth(
  item: M3eDesignItem,
  frame: M3eDesignFrame,
  availWidth: number
): number | undefined {
  switch (item.kind) {
    case 'topAppBar':
    case 'bottomNav':
      return frame.w;
    case 'image':
    case 'map':
    case 'camera':
    case 'box':
      return item.size;
    case 'button':
      return item.size ?? availWidth;
    case 'tabs':
      return item.size ?? availWidth;
    case 'searchBar':
      return availWidth;
    case 'listItem':
    case 'switch':
    case 'select':
    case 'textField':
    case 'linearProgress':
      return availWidth;
    case 'snackbar':
      return 344;
    case 'dialog':
      return 312;
    case 'card':
      return item.size ?? availWidth;
    case 'navRail':
      return 220;
    default:
      return undefined;
  }
}

/** The height the approved design gives an item; interactive kinds meet the 48dp floor. */
export function m3eDesignedHeight(item: M3eDesignItem, frame: M3eDesignFrame): number | undefined {
  switch (item.kind) {
    case 'topAppBar':
      return 64;
    case 'bottomNav':
      return 80;
    case 'image':
    case 'map':
    case 'camera':
    case 'box':
      return item.size2 ?? item.size;
    case 'button':
      return 48;
    case 'tabs':
      return 48;
    case 'searchBar':
      return 56;
    case 'listItem':
      return item.supporting?.includes('\n') ? 88 : 72;
    case 'switch':
      return 56;
    case 'select':
      return 72;
    case 'radio':
      return 48;
    case 'snackbar':
      return 48;
    case 'linearProgress':
      return 8;
    case 'navRail':
      return item.size2 ?? frame.h - 100;
    default:
      return undefined;
  }
}

export function M3eFrame({ frameId, palette, bindings, extras, onItemPress, width, height, fit = true, footer = 'frame', contentHeight: contentHeightOverride, scroll, testID, canvasBackground, children }: M3eFrameProps) {
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // Seeded from the window so the first presentation already carries the
  // settled scale for full-window hosts instead of painting at a provisional
  // one and resizing once layout lands (APP.M3E.001-R12). The first real
  // layout below replaces the seed (panel hosts are shorter than the window).
  const [measured, setMeasured] = useState<{ width: number; height: number }>(() => ({
    width: window.width,
    height: window.height,
  }));
  const measuredFromLayout = useRef(false);
  // Content is not painted until the host has actually been measured: the
  // seed above still serves hosts that pass both dimensions explicitly, but
  // a host shorter than the window (a tab scene under the footer) would
  // otherwise paint once at the seed scale and resize when layout lands
  // (APP.M3E.001-R12). The backdrop above paints immediately either way.
  const [layoutReady, setLayoutReady] = useState(width !== undefined && height !== undefined);
  const frame = design.frames.find((candidate) => candidate.id === frameId);

  if (!frame) {
    throw new Error(`APP.M3E.001: unknown frame ${frameId}`);
  }

  // Hoisted helpers below cannot see the narrowing above; capture the frame.
  const designFrame = frame;

  // Every view but the immersive feed presents the authored backdrop behind its
  // canvas (APP.THEME.001-R21); the canvas goes transparent so it shows through.
  const showBackdrop = !BACKDROP_SKIP_FRAMES.has(frameId);
  const effectiveCanvasBackground = showBackdrop ? 'transparent' : (canvasBackground ?? palette.background);

  const canvasWidth = width ?? measured?.width ?? window.width;
  const groups = design.groups.filter((group) => group.id.startsWith(`${frameId}:`));
  // The designed footer is a bottom navigation bar at the canvas' last 80dp.
  const hasDesignedFooter =
    footer === 'frame' && groups.some((group) => group.items.some((item) => item.kind === 'bottomNav'));
  const contentHeight = contentHeightOverride ?? (hasDesignedFooter ? frame.h : frame.h - 80);
  // A frame that draws its own footer has to stay above the system gesture bar.
  const hostHeight = height ?? measured?.height;
  const availableHeight = hostHeight ? hostHeight - (hasDesignedFooter ? insets.bottom : 0) : undefined;
  const scale = canvasWidth / frame.w;
  // Uniform scale keeps the design's proportions; the vertical factor only tightens
  // when the host gives the frame less height than the canvas needs (APP.M3E.001-R2).
  const vScale =
    availableHeight && !scroll && fit ? Math.min(scale, availableHeight / contentHeight) : scale;
  const canvasHeight = contentHeight * scale;
  const dp = (value: number) => Math.round(value * scale);
  const dpY = (value: number) => Math.round(value * vScale);

  function renderGroupNode(group: M3eDesignGroup): ReactNode {
    if (!hasDesignedFooter && group.items.some((item) => item.kind === 'bottomNav')) {
      return null;
    }

    const x = dp(group.x - designFrame.x);
    const y = dpY(group.y - designFrame.y);
    const availWidth = designFrame.w - (group.x - designFrame.x) - 16;

    const items = group.items.map((item) => {
      const binding = bindings?.[item.id];
      if (binding?.hidden) {
        return null;
      }

      const designedW =
        item.kind === 'text' ? (item.width ?? availWidth) : designedWidth(item, designFrame, availWidth);
      const designedH = m3eDesignedHeight(item, designFrame);
      // A full-bleed photo keeps going through the system navigation inset, so
      // the page has no uncovered strip under the floating footer.
      const heightPx =
        designedH !== undefined
          ? dpY(designedH) + (item.kind === 'image' && binding?.bleedToEdge ? insets.bottom : 0)
          : undefined;
      const onPress = binding?.onPress ?? (() => onItemPress?.(item, group));

      return (
        <Box
          key={item.id}
          modifiers={[
            ...(designedW !== undefined ? [widthModifier(dp(designedW))] : []),
            ...(heightPx !== undefined ? [heightModifier(heightPx)] : []),
          ]}
        >
          {renderItem({
            item,
            binding,
            onPress,
            scale,
            availWidth,
            palette,
          })}
        </Box>
      );
    });

    if (items.length === 0) {
      return null;
    }

    // The create action and the status surface float above app-drawn list bands.
    const floats = group.items.some((item) => item.kind === 'extendedFab' || item.kind === 'snackbar');

    if (group.items.length === 1) {
      return (
        <Box key={group.id} modifiers={[offsetModifier(x, y), ...(floats ? [zIndexModifier(1)] : [])]}>
          {items[0]}
        </Box>
      );
    }

    // The design canvas flows a group's items along its axis; spacing is 8dp.
    return (
      <Box key={group.id} modifiers={[offsetModifier(x, y), ...(floats ? [zIndexModifier(1)] : [])]}>
        {group.axis === 'y' ? (
          <Column verticalArrangement={{ spacedBy: 0 }}>{items}</Column>
        ) : (
          <Row horizontalArrangement={{ spacedBy: dp(8) }} verticalAlignment="center">
            {items}
          </Row>
        )}
      </Box>
    );
  }

  const content = groups.map(renderGroupNode);

  const extraContent = (extras ?? []).map((extra) => (
    <Box
      key={extra.id}
      modifiers={[
        offsetModifier(dp(extra.x), dpY(extra.y)),
        ...(extra.width !== undefined ? [widthModifier(dp(extra.width))] : []),
        ...(extra.height !== undefined ? [heightModifier(dpY(extra.height))] : []),
        testIdModifier(extra.id),
        ...(extra.zIndex !== undefined ? [zIndexModifier(extra.zIndex)] : []),
      ]}
    >
      {extra.render()}
    </Box>
  ));

  function onLayout(event: LayoutChangeEvent) {
    const { width: nextWidth, height: nextHeight } = event.nativeEvent.layout;
    // The first real layout always replaces the window seed above; only
    // layout changes after it may keep the taller box. The keyboard resizes
    // the host: tracking the tallest box seen keeps the design's geometry
    // stable while typing instead of compressing every row into the shrunken
    // viewport and letting fields overlap (APP.M3E.001-R2, keyboard-safe layout).
    if (!measuredFromLayout.current) {
      measuredFromLayout.current = true;
      setMeasured({ width: nextWidth, height: nextHeight });
      setLayoutReady(true);
      return;
    }
    setMeasured((previous) =>
      previous && previous.width === nextWidth && previous.height >= nextHeight
        ? previous
        : { width: nextWidth, height: nextHeight }
    );
  }

  return (
    <View style={{ flex: 1 }} onLayout={onLayout}>
      {showBackdrop ? (
        <RNImage
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          source={{ uri: mapBackdropUriFor(palette.mode) }}
          resizeMode="stretch"
          style={backdropStyles.backdrop}
          testID={`${frameId}-backdrop`}
        />
      ) : null}
      <M3eTheme palette={palette} testID={testID}>
        {layoutReady ? (
          scroll ? (
            <Column modifiers={[fillMaxSize(), verticalScroll()]}>
              <Box modifiers={[widthModifier(canvasWidth), heightModifier(Math.max(canvasHeight, window.height)), background(effectiveCanvasBackground)]}>
                {content}
                {extraContent}
              </Box>
            </Column>
          ) : (
            <Box modifiers={[fillMaxSize(), background(effectiveCanvasBackground)]}>
              {content}
              {extraContent}
            </Box>
          )
        ) : null}
        {children}
      </M3eTheme>
    </View>
  );
}

interface RenderItemArgs {
  item: M3eDesignItem;
  binding?: M3eFrameBinding;
  onPress: () => void;
  scale: number;
  availWidth: number;
  palette: M3eFramePalette;
}

function renderItem({ item, binding, onPress, scale, availWidth, palette }: RenderItemArgs): ReactNode {
  // The map and camera slots host the real React Native view (the native Google
  // Maps renderer of OFFERS.MAP.001-R4) inside the Compose tree at the designed
  // slot geometry (APP.M3E.001 edge cases).
  if ((item.kind === 'map' || item.kind === 'camera') && binding?.render) {
    return (
      <RNHostView modifiers={[fillMaxSize()]}>
        {binding.render() as ReactElement}
      </RNHostView>
    );
  }

  if (binding?.render) {
    const rendered = binding.render();
    // A replacement view keeps the designed behaviour: the item stays pressable
    // and keeps the handle the screen gave it.
    const modifiers = [
      ...(binding.onPress ? [clickable(binding.onPress)] : []),
      ...(binding.testID ? [testIdModifier(binding.testID)] : []),
    ];
    return modifiers.length > 0 ? <Box modifiers={modifiers}>{rendered}</Box> : rendered;
  }

  const label = binding?.label ?? item.label;
  const supporting = binding?.supporting ?? item.supporting;
  const icon = binding?.icon !== undefined ? binding.icon : item.icon;
  const color = binding?.color;
  // design.json dp ? Compose `sp` (the kit maps Text sizes to sp), so the system
  // font scale already grows every label; `scale` only adapts the 412dp canvas.
  const type = (designSize = 14) => Math.max(11, Math.round(designSize * scale));

  switch (item.kind) {
    case 'topAppBar': {
      // The frame may carry no trailing action of its own; the screen can offer
      // one the approved behavior requires (APP.M3E.001-R9, APP.HELP.001-R1).
      // Help controls wear the pale-blue filled circular chip and back/close
      // controls the rose one (APP.M3E.001-R11), in both slots.
      const actionIcon = binding?.icon2 !== undefined ? binding.icon2 : item.icon2;
      const topChips = topChipColorsForMode(palette.mode);
      const withTopChip = (button: ReactNode, iconName: M3eAndroidIconName): ReactNode => (
        <Surface
          color={iconName === 'help' ? topChips.help.container : topChips.rose.container}
          contentColor={iconName === 'help' ? topChips.help.content : topChips.rose.content}
          shape={Shape.Circle({ radius: 1 })}
          modifiers={[size(iconName === 'help' ? 48 : 40, iconName === 'help' ? 48 : 40), offsetModifier(0, 6)]}
        >
          <Box contentAlignment="center" modifiers={[fillMaxSize()]}>
            {button}
          </Box>
        </Surface>
      );
      return (
        <Row
          modifiers={[fillMaxSize(), paddingModifier(4, 8, 4, 8)]}
          verticalAlignment="center"
          horizontalArrangement="spaceBetween"
        >
          {icon ? (
            withTopChip(
              <M3eIconButton
                icon={icon}
                label={label || 'Back'}
                variant="standard"
                onClick={onPress}
                testID={`m3e-${item.id}`}
              />,
              icon
            )
          ) : (
            <M3eText size={type(14)} color={color}>
              {label}
            </M3eText>
          )}
          {actionIcon
            ? withTopChip(
                <M3eIconButton
                  icon={actionIcon}
                  label={binding?.actionLabel ?? label ?? String(actionIcon)}
                  variant="standard"
                  onClick={binding?.onActionPress ?? onPress}
                  testID={`m3e-${item.id}-action`}
                />,
                actionIcon
              )
            : null}
        </Row>
      );
    }

    case 'bottomNav':
      return (
        <M3eBottomNav
          items={(binding?.tabs ?? item.tabs ?? []).map((tab) => ({ icon: tab.icon ?? 'explore', label: tab.label }))}
          selected={binding?.selected ?? item.selected ?? 0}
          onSelect={(index) => (binding?.onSelect ? binding.onSelect(index) : onPress())}
          testID={`m3e-${item.id}`}
        />
      );

    case 'navRail':
      return (
        <Column modifiers={[fillMaxSize(), paddingModifier(8, 8, 8, 8)]} verticalArrangement={{ spacedBy: 8 }}>
          {(binding?.tabs ?? item.tabs ?? []).map((tab, index) => (
            <Row
              key={tab.label}
              modifiers={[paddingModifier(8, 8, 8, 8)]}
              verticalAlignment="center"
              horizontalArrangement={{ spacedBy: 12 }}
            >
              <Icon source={m3eAndroidIconSource(tab.icon ?? 'explore')} />
              <M3eText size={type(14)} bold={index === (binding?.selected ?? item.selected ?? 0)}>
                {tab.label}
              </M3eText>
            </Row>
          ))}
        </Column>
      );

    case 'tabs':
      return (
        <M3eTabs
          labels={(binding?.tabs ?? item.tabs ?? []).map((tab) => tab.label)}
          icons={(binding?.tabs ?? item.tabs ?? []).map((tab) => tab.icon ?? null)}
          trackColor={binding?.trackColor}
          selected={binding?.selected ?? item.selected ?? 0}
          onSelect={(index) => (binding?.onSelect ? binding.onSelect(index) : onPress())}
          testID={`m3e-${item.id}`}
        />
      );

    case 'searchBar': {
      const { inputValue, onInputChange, onInputSubmit } = binding ?? {};
      return (
        <Surface
          color={referenceColorsForMode(palette.mode).fieldFill}
          border={binding?.isError ? { width: 1, color: palette.danger } : undefined}
          shape={Shape.RoundedCorner({ cornerRadii: { topStart: 28, topEnd: 28, bottomStart: 28, bottomEnd: 28 } })}
          modifiers={[fillMaxSize()]}
        >
          <Row
            modifiers={[fillMaxSize(), paddingModifier(16, 4, 16, 4)]}
            verticalAlignment="center"
            horizontalArrangement={{ spacedBy: 12 }}
          >
            <Surface
              color={referenceLeadingChipForMode(palette.mode).container}
              contentColor={referenceLeadingChipForMode(palette.mode).content}
              shape={Shape.Circle({ radius: 1 })}
              modifiers={[size(44, 44)]}
            >
              <Box contentAlignment="center" modifiers={[fillMaxSize()]}>
                <Icon source={m3eAndroidIconSource('search')} />
              </Box>
            </Surface>
            {onInputChange ? (
              <M3eSearchInput
                autoFocus={binding?.autoFocus}
                maxLength={binding?.maxLength}
                onImeAction={onInputSubmit}
                onValueChange={onInputChange}
                placeholder={label}
                testID={`m3e-${item.id}`}
                value={inputValue ?? ''}
              />
            ) : (
              <M3eText size={type(16)} color={color} maxLines={1}>
                {label}
              </M3eText>
            )}
          </Row>
        </Surface>
      );
    }

    case 'text': {
      const text = (
        <M3eText
          size={type(item.size ?? 14)}
          bold={item.bold}
          align={item.align}
          color={color}
          maxLines={1}
          testID={`m3e-${item.id}`}
        >
          {label}
        </M3eText>
      );
      // A Text wraps its content, so an aligned label (a counter under its
      // button) needs the slot to place it: center it across the full width.
      return item.align ? (
        <Box contentAlignment="center" modifiers={[fillMaxWidth()]}>
          {text}
        </Box>
      ) : (
        text
      );
    }

    case 'button': {
      // `peach` is a chip-only emphasis; a button falls back to the filled one.
      const buttonVariant = binding?.variant ?? item.variant;
      return (
        <M3eButton
          disabled={binding?.disabled}
          icon={icon}
          label={label}
          onClick={onPress}
          variant={buttonVariant === 'peach' ? 'filled' : buttonVariant}
          width={Math.round((item.size ?? availWidth) * scale)}
          testID={`m3e-${item.id}`}
        />
      );
    }

    case 'iconButton':
      return (
        <M3eIconButton
          icon={icon ?? 'add'}
          label={label || String(icon ?? '')}
          variant={binding?.variant === 'filled' ? 'filled' : 'tonal'}
          disabled={binding?.disabled}
          onClick={onPress}
          testID={`m3e-${item.id}`}
        />
      );

    case 'chip': {
      const chipVariant = binding?.variant ?? item.variant;
      return (
        <M3eChip
          label={label}
          icon={icon}
          variant={chipVariant === 'tonal' || chipVariant === 'peach' ? chipVariant : 'filled'}
          selected={binding?.checked ?? item.checked}
          onClick={onPress}
          testID={`m3e-${item.id}`}
        />
      );
    }

    case 'card':
      return (
        <M3eCard
          title={label}
          supporting={supporting}
          icon={icon}
          imageUri={binding?.imageUri}
          onClick={onPress}
          width={Math.round((item.size ?? availWidth) * scale)}
          testID={`m3e-${item.id}`}
        />
      );

    case 'listItem':
      return (
        <M3eListItem
          title={label}
          supporting={supporting}
          icon={icon}
          leading={
            binding?.leadingImageUri ? (
              <Image
                source={{ uri: binding.leadingImageUri }}
                contentScale="crop"
                // Cancel the list row's own content inset so the photo lines up
                // with the choice circles drawn at the frame's content edge.
                modifiers={[size(56, 56), offsetModifier(-16, 0), clip(m3eClipShape(M3E_SHAPE.card))]}
              />
            ) : undefined
          }
          leadingNumber={binding?.leadingNumber ?? item.leadingNumber}
          trailingIcon={binding?.trailingIcon !== undefined ? binding.trailingIcon : item.icon2 ?? null}
          trailingLabel={binding?.actionLabel ?? label}
          groupPosition={binding?.groupPosition}
          onClick={onPress}
          onTrailingClick={binding?.onTrailingPress}
          testID={`m3e-${item.id}`}
        />
      );

    case 'textField':
    case 'select':
      return (
        <Surface
          color="transparent"
          border={{ width: 1, color: withAlpha(palette.ink, '33') }}
          shape={Shape.RoundedCorner({ cornerRadii: { topStart: 8, topEnd: 8, bottomStart: 8, bottomEnd: 8 } })}
          modifiers={[
            fillMaxSize(),
            clickable(onPress),
            semantics({ contentDescription: label }),
            testIdModifier(`m3e-${item.id}`),
          ]}
        >
          <Row
            modifiers={[fillMaxSize(), paddingModifier(16, 4, 16, 4)]}
            verticalAlignment="center"
            horizontalArrangement={{ spacedBy: 12 }}
          >
            {icon ? <Icon source={m3eAndroidIconSource(icon)} /> : null}
            <Column>
              <M3eText size={type(12)} color={color}>
                {label}
              </M3eText>
              {supporting ? (
                <M3eText size={type(14)} color={color}>
                  {supporting}
                </M3eText>
              ) : null}
            </Column>
          </Row>
        </Surface>
      );

    case 'image': {
      const imageNode = binding?.imageUri ? (
        <Image
          source={{ uri: binding.imageUri }}
          contentScale="crop"
          modifiers={[
            fillMaxSize(),
            ...(label ? [semantics({ contentDescription: label })] : []),
            ...(binding.testID ? [testIdModifier(binding.testID)] : []),
          ]}
        />
      ) : (
        <Surface color={withAlpha(palette.ink, '38')} modifiers={[fillMaxSize()]}>
          <Box modifiers={[fillMaxSize(), paddingModifier(24, 24, 24, 24)]}>
            <M3eText size={type(14)} color={color}>
              {label}
            </M3eText>
          </Box>
        </Surface>
      );
      // A bound press makes the photo pressable; the detail image is a static
      // visual and binds no press (OFFERS.DETAIL.ACTIONS.001-R1).
      return binding?.onPress ? (
        <Box
          modifiers={[
            fillMaxSize(),
            clickable(binding.onPress),
            ...(binding.testID ? [testIdModifier(binding.testID)] : [testIdModifier(`m3e-${item.id}`)]),
          ]}
        >
          {imageNode}
        </Box>
      ) : (
        imageNode
      );
    }

    case 'map':
      return (
        <Surface color={withAlpha(palette.ink, '10')} modifiers={[fillMaxSize()]}>
          <Row modifiers={[fillMaxSize()]} horizontalArrangement="center" verticalAlignment="center">
            <M3eIconButton
              icon="near_me"
              label={label || item.kind}
              onClick={onPress}
              testID={`m3e-${item.id}`}
            />
          </Row>
        </Surface>
      );

    case 'camera':
      // The empty image area names its state in plain language instead of showing
      // a decorative glyph alone (ADD.OFFER.ICONOGRAPHY.001-R1/R2).
      return (
        <Surface color={withAlpha(palette.ink, '10')} modifiers={[fillMaxSize()]}>
          <Column
            modifiers={[fillMaxSize(), paddingModifier(16, 16, 16, 16)]}
            horizontalAlignment="center"
            verticalArrangement={{ spacedBy: 12 }}
          >
            <M3eIconButton
              icon="photo_camera"
              label={label || item.kind}
              onClick={onPress}
              testID={`m3e-${item.id}`}
            />
            <M3eText size={type(14)} color={color} testID={`m3e-${item.id}-label`}>
              {label}
            </M3eText>
          </Column>
        </Surface>
      );

    case 'box': {
      // A sheet container (rounded top, no explicit fill) is the sheet's surface;
      // a field container uses the highest surface container of the theme; a
      // skeleton box uses the strong gray placeholders of the loading frames.
      // Toned bands (tag suggestion groups) and step segments carry their own role.
      const fieldContainer = item.fill === 'surfaceContainerHighest';
      const skeleton = item.fill === 'skeleton';
      const fills: Record<string, string> = {
        accent: palette.accent,
        mint: palette.panelAlt,
        peach: palette.accentMuted,
        sky: referenceColorsForMode(palette.mode).helpChip,
        track: palette.border,
      };
      return (
        <Surface
          color={skeleton ? withAlpha(palette.ink, '73') : fieldContainer ? palette.panel : fills[item.fill ?? ''] ?? palette.card}
          shape={
            item.radiusTop || item.radiusBottom
              ? Shape.RoundedCorner({
                  cornerRadii: {
                    topStart: item.radiusTop ?? 0,
                    topEnd: item.radiusTop ?? 0,
                    bottomStart: item.radiusBottom ?? 0,
                    bottomEnd: item.radiusBottom ?? 0,
                  },
                })
              : undefined
          }
          modifiers={[fillMaxSize(), testIdModifier(`m3e-${item.id}`)]}
        >
          <Box modifiers={[fillMaxSize()]}>
            {label ? (
              <Box modifiers={[offsetModifier(16, 10)]}>
                <M3eText size={type(12)} color={color}>
                  {label}
                </M3eText>
              </Box>
            ) : null}
            {supporting ? (
              <Box modifiers={[offsetModifier(16, 34)]}>
                <M3eText size={type(16)} color={color}>
                  {supporting}
                </M3eText>
              </Box>
            ) : null}
          </Box>
        </Surface>
      );
    }

    case 'linearProgress':
      return <M3eProgress value={binding?.value ?? item.value} testID={`m3e-${item.id}`} />;

    case 'loadingIndicator':
      return (
        <Row modifiers={[fillMaxSize()]} horizontalArrangement={{ spacedBy: 12 }} verticalAlignment="center">
          <M3eLoading />
          {label ? (
            <M3eText size={type(14)} color={color}>
              {label}
            </M3eText>
          ) : null}
        </Row>
      );

    case 'snackbar':
      return (
        <M3eSnackbar
          message={label}
          action={supporting || undefined}
          onAction={onPress}
          containerColor={palette.inverseSurface}
          contentColor={palette.inverseOnSurface}
          testID={`m3e-${item.id}`}
        />
      );

    case 'extendedFab':
      return (
        <M3eExtendedFab
          label={label}
          icon={icon ?? 'add'}
          onClick={onPress}
          testID={`m3e-${item.id}`}
        />
      );

    case 'radio':
      return (
        <M3eRadioRow
          label={label}
          selected={binding?.checked ?? item.checked ?? false}
          onClick={onPress}
          testID={`m3e-${item.id}`}
        />
      );

    case 'switch':
      return (
        <M3eSwitchRow
          checked={binding?.checked ?? item.checked ?? false}
          label={label}
          onChange={(checked) => (binding?.onCheckedChange ? binding.onCheckedChange(checked) : onPress())}
          testID={`m3e-${item.id}`}
        />
      );

    case 'dialog':
      return (
        <Surface color={palette.panel} modifiers={[fillMaxSize()]}>
          <Column modifiers={[paddingModifier(24, 24, 24, 24)]} verticalArrangement={{ spacedBy: 12 }}>
            <M3eText size={type(20)} bold color={color}>
              {label}
            </M3eText>
            {supporting ? (
              <M3eText size={type(14)} color={color}>
                {supporting}
              </M3eText>
            ) : null}
          </Column>
        </Surface>
      );

    default:
      return (
        <M3eText size={type(14)} color={color}>
          {label}
        </M3eText>
      );
  }
}

export { design as m3eDesign };



