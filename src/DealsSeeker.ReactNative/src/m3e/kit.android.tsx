/**
 * Android M3E Compose kit.
 *
 * Every component here is a real Jetpack Compose primitive from `@expo/ui`,
 * wrapped only with the shared DealsSeeker sizing, icon and localization
 * conventions. Screens compose these parts in the exact order of the matching
 * `m3e-build/design.json` frame (APP.M3E.001).
 */
import { Host } from '@expo/ui/jetpack-compose';
import {
  AlertDialog,
  AssistChip,
  BasicTextField,
  Box,
  Button,
  Card,
  Column,
  ContainedLoadingIndicator,
  ExtendedFloatingActionButton,
  FilledIconButton,
  FilledTonalButton,
  FilledTonalIconButton,
  FilterChip,
  InputChip,
  FlowRow,
  Icon,
  IconButton,
  Image,
  LinearProgressIndicator,
  ListItem,
  ModalBottomSheet,
  NavigationBar,
  NavigationBarItem,
  OutlinedButton,
  OutlinedTextField,
  RadioButton,
  Row,
  SegmentedButton,
  Shape,
  SingleChoiceSegmentedButtonRow,
  Surface,
  Switch,
  Text,
  TextButton,
  TextField,
  TopAppBar,
  useMaterialColors,
  useNativeState,
} from '@expo/ui/jetpack-compose';
import {
  clickable,
  clip,
  background,
  defaultMinSize,
  fillMaxSize,
  fillMaxWidth,
  height,
  horizontalScroll,
  offset,
  padding,
  paddingAll,
  semantics,
  size,
  testID as testIdModifier,
  tween,
  verticalScroll,
  weight,
  width,
} from '@expo/ui/jetpack-compose/modifiers';
import { useEffect, useRef, type ComponentProps, type ReactNode } from 'react';
import type { ModifierConfig } from '@expo/ui/jetpack-compose/modifiers';
import type { ColorSchemeName } from 'react-native';
import type { M3eAndroidIconName } from './m3eAndroidIcons.android';
import { m3eAndroidIconSource } from './m3eAndroidIcons.android';
import { REFERENCE_COLORS, referenceFieldColorsForMode, referenceFieldShape, referenceLeadingChipForMode } from './referenceDesign';
import { motion } from '../theme';

/**
 * The shared color tween for state-driven container colors (APP.MOTION.001-R5/R7): an
 * effect token, so it tweens with the emphasized easing and never overshoots. Applied via
 * the `background` modifier's animationSpec, which cross-tweens whenever the color changes
 * — by selection or by an appearance (light/dark) scheme change.
 */
const colorTween = tween({ durationMillis: motion.duration.fade, easing: 'fastOutSlowIn' });

export type M3eVariant = 'filled' | 'tonal' | 'text' | 'outlined';

export interface M3ePalette {
  mode: 'light' | 'dark';
  background: string;
  backgroundRaised?: string;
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
  /** Full M3 role set (APP.THEME.001-R18/R23); optional so partial palettes (tests) still resolve via fallbacks. */
  secondary?: string;
  onSecondary?: string;
  tertiary?: string;
  onTertiary?: string;
  tertiaryContainer?: string;
  onTertiaryContainer?: string;
  errorContainer?: string;
  onErrorContainer?: string;
  scrim?: string;
  surfaceTint?: string;
}

/** 4dp baseline from the design; screens never hardcode spacing. */
export const M3E_SPACE = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

/** M3 Expressive shape scale from the design. */
export const M3E_SHAPE = {
  card: 20,
  dialog: 28,
  sheet: 28,
  full: 9999,
} as const;

/** A rounded container shape for a Surface or any Compose component with a `shape` prop. */
export function m3eShape(radius: number) {
  return Shape.RoundedCorner({
    cornerRadii: { topStart: radius, topEnd: radius, bottomStart: radius, bottomEnd: radius },
  });
}

/** The same rounded corners for the `clip` modifier (it takes a builtin shape, not a JSX one). */
export function m3eClipShape(radius: number) {
  return {
    type: 'roundedCorner' as const,
    topStart: radius,
    topEnd: radius,
    bottomStart: radius,
    bottomEnd: radius,
  };
}

export interface M3eScreenProps {
  palette: M3ePalette;
  children: ReactNode;
  /** Vertical scroll for frames taller than the device. */
  scroll?: boolean;
  style?: object;
  testID?: string;
}

/**
 * The M3 color roles every Compose host applies; screens and the footer share them.
 * In dark appearance the container roles ascend the tonal ladder (APP.THEME.001-R24):
 * backgroundRaised (low) → card → panel (high) → panelAlt (highest); light keeps its mapping.
 */
export function m3eColorOverrides(palette: M3ePalette) {
  const rgba = (value: string) => value as `#${string}`;
  const dark = palette.mode === 'dark';
  return {
    primary: rgba(palette.accent),
    onPrimary: rgba(palette.onAccent),
    primaryContainer: rgba(palette.accentMuted),
    onPrimaryContainer: rgba(palette.accentText),
    secondary: rgba(palette.secondary ?? palette.accentText),
    onSecondary: rgba(palette.onSecondary ?? palette.onAccent),
    secondaryContainer: rgba(palette.panelAlt),
    onSecondaryContainer: rgba(palette.ink),
    tertiary: rgba(palette.tertiary ?? palette.accentText),
    onTertiary: rgba(palette.onTertiary ?? palette.background),
    tertiaryContainer: rgba(palette.tertiaryContainer ?? palette.panelAlt),
    onTertiaryContainer: rgba(palette.onTertiaryContainer ?? palette.ink),
    surface: rgba(palette.background),
    surfaceContainer: rgba(palette.card),
    surfaceContainerHigh: rgba(dark ? palette.panel : palette.panelAlt),
    surfaceContainerHighest: rgba(dark ? palette.panelAlt : palette.panel),
    surfaceContainerLow: rgba(dark ? (palette.backgroundRaised ?? palette.background) : palette.background),
    surfaceContainerLowest: rgba(dark ? palette.background : palette.panel),
    surfaceVariant: rgba(palette.panelAlt),
    onSurface: rgba(palette.ink),
    onSurfaceVariant: rgba(palette.inkMuted),
    background: rgba(palette.background),
    onBackground: rgba(palette.ink),
    outline: rgba(palette.border),
    outlineVariant: rgba(palette.border),
    error: rgba(palette.danger),
    onError: rgba(palette.onDanger),
    errorContainer: rgba(palette.errorContainer ?? palette.accentMuted),
    onErrorContainer: rgba(palette.onErrorContainer ?? palette.accentText),
    inverseSurface: rgba(palette.inverseSurface),
    inverseOnSurface: rgba(palette.inverseOnSurface),
    scrim: rgba(palette.scrim ?? '#000000'),
    surfaceTint: rgba(palette.surfaceTint ?? palette.accent),
  };
}

/** One Compose Host for a whole screen; every child inherits the M3 roles. */
export function M3eTheme({ palette, children, style, testID }: M3eScreenProps) {
  const scheme: ColorSchemeName = palette.mode === 'dark' ? 'dark' : 'light';
  return (
    <Host
      colorScheme={scheme}
      seedColor={palette.accent}
      colorOverrides={m3eColorOverrides(palette)}
      style={[{ flex: 1 }, style]}
      modifiers={testID ? [testIdModifier(testID)] : undefined}
    >
      {children}
    </Host>
  );
}

export interface M3eTextProps {
  children: ReactNode;
  /** Size in dp from the frame (design.json `size`). */
  size?: number;
  bold?: boolean;
  color?: string;
  align?: 'left' | 'center' | 'right';
  maxLines?: number;
  testID?: string;
}

/** Single bundled typeface; explicit size keeps the frame's dp scale. */
export function M3eText({ children, size: typeSize = 14, bold, color, align, maxLines, testID }: M3eTextProps) {
  return (
    <Text
      color={color}
      maxLines={maxLines}
      overflow={maxLines ? 'ellipsis' : 'visible'}
      style={{
        fontSize: typeSize,
        fontWeight: bold ? '600' : '400',
        fontFamily: 'RobotoFlex',
        lineHeight: Math.round(typeSize * 1.35),
        textAlign: align,
      }}
      modifiers={testID ? [testIdModifier(testID)] : undefined}
    >
      {children}
    </Text>
  );
}

export interface M3eButtonProps {
  label: string;
  icon?: M3eAndroidIconName | null;
  variant?: M3eVariant;
  onClick?: () => void;
  disabled?: boolean;
  /** A fixed width in dp, or `auto` to wrap the label (for inline text actions). */
  width?: number | 'auto';
  /** Extra space between the icon and the label, in dp, on top of the M3 spacing. */
  iconGap?: number;
  /** Extra layout modifiers, such as `weight` inside a row. */
  modifiers?: ModifierConfig[];
  /** Caps the label to one line (with ellipsis) when its slot is narrow. */
  maxLines?: number;
  testID?: string;
}

export function M3eButton({ label, icon, variant = 'filled', onClick, disabled, width: controlWidth, iconGap, modifiers: extraModifiers, maxLines, testID }: M3eButtonProps) {
  const modifiers = [
    ...(extraModifiers ?? []),
    ...(controlWidth === 'auto'
      ? [height(48)]
      : controlWidth
        ? [width(controlWidth), height(48)]
        : [fillMaxWidth()]),
    ...(testID ? [testIdModifier(testID)] : []),
  ];
  const content = (
    <>
      {/* M3 keeps 8dp between an action's icon and its label; the icon carries
          it, since only icon and text children reach the native button. */}
      {icon ? (
        <Icon
          source={m3eAndroidIconSource(icon)}
          modifiers={[padding(0, 0, 8 + (iconGap ?? 0), 0)]}
        />
      ) : null}
      <Text maxLines={maxLines} overflow={maxLines ? 'ellipsis' : undefined}>
        {label}
      </Text>
    </>
  );
  if (variant === 'tonal') {
    return (
      <FilledTonalButton onClick={onClick} enabled={!disabled} modifiers={modifiers}>
        {content}
      </FilledTonalButton>
    );
  }
  if (variant === 'text') {
    return (
      <TextButton onClick={onClick} enabled={!disabled} modifiers={modifiers}>
        {content}
      </TextButton>
    );
  }
  if (variant === 'outlined') {
    return (
      <OutlinedButton onClick={onClick} enabled={!disabled} modifiers={modifiers}>
        {content}
      </OutlinedButton>
    );
  }
  return (
    <Button onClick={onClick} enabled={!disabled} modifiers={modifiers}>
      {content}
    </Button>
  );
}

export interface M3eExtendedFabProps {
  label: string;
  icon?: M3eAndroidIconName | null;
  onClick?: () => void;
  testID?: string;
}

/** Extended FAB with its icon and label, as drawn by the design's `efab` part. */
export function M3eExtendedFab({ label, icon, onClick, testID }: M3eExtendedFabProps) {
  return (
    <ExtendedFloatingActionButton
      expanded
      onClick={onClick}
      modifiers={[...(testID ? [testIdModifier(testID)] : []), semantics({ contentDescription: label })]}
    >
      {icon ? (
        <ExtendedFloatingActionButton.Icon>
          <Icon source={m3eAndroidIconSource(icon)} />
        </ExtendedFloatingActionButton.Icon>
      ) : null}
      <ExtendedFloatingActionButton.Text>
        <Text>{label}</Text>
      </ExtendedFloatingActionButton.Text>
    </ExtendedFloatingActionButton>
  );
}

export interface M3eIconButtonProps {
  icon: M3eAndroidIconName;
  label: string;
  variant?: 'filled' | 'tonal' | 'standard';
  onClick?: () => void;
  disabled?: boolean;
  testID?: string;
}

export function M3eIconButton({ icon, label, variant = 'tonal', onClick, disabled, testID }: M3eIconButtonProps) {
  const modifiers = [semantics({ contentDescription: label }), ...(testID ? [testIdModifier(testID)] : [])];
  if (variant === 'filled') {
    return (
      <FilledIconButton onClick={onClick} enabled={!disabled} modifiers={modifiers}>
        <Icon source={m3eAndroidIconSource(icon)} />
      </FilledIconButton>
    );
  }
  if (variant === 'standard') {
    return (
      <IconButton onClick={onClick} enabled={!disabled} modifiers={modifiers}>
        <Icon source={m3eAndroidIconSource(icon)} />
      </IconButton>
    );
  }
  return (
    <FilledTonalIconButton onClick={onClick} enabled={!disabled} modifiers={modifiers}>
      <Icon source={m3eAndroidIconSource(icon)} />
    </FilledTonalIconButton>
  );
}

export interface M3eChipProps {
  label: string;
  icon?: M3eAndroidIconName | null;
  /** `filled` is the default; `peach` marks an actionable suggestion on a toned band. */
  variant?: 'filled' | 'tonal' | 'peach';
  /** `undefined` keeps the chip an action chip; a boolean makes it a filter chip. */
  selected?: boolean;
  /** Trailing glyph of a dismissible chip (the removable selected tag). */
  trailingIcon?: M3eAndroidIconName | null;
  /** Names the trailing action for TalkBack (for example "Remove tacos"). */
  trailingLabel?: string;
  /** Runs when the trailing glyph is selected instead of the chip body. */
  onTrailingClick?: () => void;
  onClick?: () => void;
  testID?: string;
}
export function M3eChip({ label, icon, variant = 'filled', selected, trailingIcon, trailingLabel, onTrailingClick, onClick, testID }: M3eChipProps) {
  // Mint/peach chip colors come from the Host roles (secondary/primary containers), so the
  // same chip design resolves its dark counterpart automatically (APP.THEME.001-R23).
  const colors = useMaterialColors();
  // Chips keep their compact visual but never fall below the 48dp touch-target
  // floor (AGENTS.md minimum touch target; APP.M3E.001-R2).
  const modifiers = [defaultMinSize({ minWidth: 48, minHeight: 48 }), ...(testID ? [testIdModifier(testID)] : [])];
  // A chip that carries a trailing glyph is user input with a dismiss affordance
  // (the selected tag list of the Details step).
  if (trailingIcon) {
    return (
      <InputChip
        selected={selected ?? false}
        onClick={onClick}
        colors={{
          containerColor: colors.secondaryContainer,
          selectedContainerColor: colors.secondaryContainer,
          labelColor: colors.onSecondaryContainer,
          selectedLabelColor: colors.onSecondaryContainer,
          trailingIconColor: colors.onSecondaryContainer,
          selectedTrailingIconColor: colors.onSecondaryContainer,
        }}
        border={{ width: 1, color: colors.outlineVariant }}
        modifiers={modifiers}
      >
        <InputChip.Label>
          <Text>{label}</Text>
        </InputChip.Label>
        <InputChip.TrailingIcon>
          <Box
            modifiers={[
              size(18, 18),
              semantics({ contentDescription: trailingLabel ?? label }),
              ...(onTrailingClick ? [clickable(onTrailingClick)] : []),
            ]}
          >
            <Icon source={m3eAndroidIconSource(trailingIcon)} />
          </Box>
        </InputChip.TrailingIcon>
      </InputChip>
    );
  }
  if (selected === undefined && variant === 'peach') {
    // A suggestion on a toned band: the peach container is the band's lighter
    // step, the glyph its accent (the design's related-tag chips).
    return (
      <FilterChip
        selected={false}
        onClick={onClick}
        colors={{
          containerColor: colors.primaryContainer,
          selectedContainerColor: colors.primaryContainer,
          labelColor: colors.onPrimaryContainer,
          selectedLabelColor: colors.onPrimaryContainer,
          iconColor: colors.onPrimaryContainer,
          selectedLeadingIconColor: colors.onPrimaryContainer,
        }}
        modifiers={modifiers}
      >
        {icon ? (
          <FilterChip.LeadingIcon>
            <Box modifiers={[size(18, 18)]}>
              <Icon source={m3eAndroidIconSource(icon)} />
            </Box>
          </FilterChip.LeadingIcon>
        ) : null}
        <FilterChip.Label>
          <Text>{label}</Text>
        </FilterChip.Label>
      </FilterChip>
    );
  }
  if (selected === undefined) {
    return (
      <AssistChip
        onClick={onClick}
        modifiers={modifiers}
        colors={
          variant === 'peach'
            ? {
                containerColor: colors.primaryContainer,
                labelColor: colors.onPrimaryContainer,
                leadingIconContentColor: colors.onPrimaryContainer,
                trailingIconContentColor: colors.onPrimaryContainer,
              }
            : undefined
        }
      >
        {icon ? (
          <AssistChip.LeadingIcon>
            <Box modifiers={[size(18, 18)]}>
              <Icon source={m3eAndroidIconSource(icon)} />
            </Box>
          </AssistChip.LeadingIcon>
        ) : null}
        <AssistChip.Label>
          <Text>{label}</Text>
        </AssistChip.Label>
      </AssistChip>
    );
  }
  return (
    <FilterChip
      selected={selected}
      onClick={onClick}
      colors={{
        containerColor: colors.secondaryContainer,
        selectedContainerColor: colors.secondaryContainer,
        labelColor: colors.onSecondaryContainer,
        selectedLabelColor: colors.onSecondaryContainer,
        iconColor: colors.tertiary,
        selectedLeadingIconColor: colors.tertiary,
      }}
      modifiers={modifiers}
    >
      {icon ? (
        <FilterChip.LeadingIcon>
          <Box modifiers={[size(18, 18)]}>
            <Icon source={m3eAndroidIconSource(icon)} />
          </Box>
        </FilterChip.LeadingIcon>
      ) : null}
      <FilterChip.Label>
        <Text>{label}</Text>
      </FilterChip.Label>
    </FilterChip>
  );
}

export interface M3ePillProps {
  label: string;
  icon?: M3eAndroidIconName | null;
  /** Filled glyph shown while selected, when the caller provides one. */
  selectedIcon?: M3eAndroidIconName | null;
  selected?: boolean;
  onClick?: () => void;
  testID?: string;
}

/**
 * A fully rounded action pill, used by filter rows that are not Material chips.
 * The selected state wears the reference mint fill so an active filter (the
 * 5 km maximum or favorites-only) reads at a glance against the peach/cream
 * inactive pill (OFFERS.FILTER.SIMPLIFICATION.001-R4/R5).
 */
export function M3ePill({ label, icon, selectedIcon, selected = false, onClick, testID }: M3ePillProps) {
  const colors = useMaterialColors();
  return (
    <Surface
      color="transparent"
      contentColor={selected ? colors.onTertiaryContainer : colors.onSurface}
      shape={Shape.Pill({})}
      modifiers={[
        ...(onClick ? [clickable(onClick)] : []),
        ...(testID ? [testIdModifier(testID)] : []),
      ]}
    >
      {/* The 48dp floor lives on the background box (minimum only, never fillMaxSize, so
          loose frame constraints cannot stretch the pill — APP.MOTION.001-R9) and the
          content is centered within it, so icon and text sit mid-pill at any font scale. */}
      <Box
        contentAlignment="center"
        modifiers={[
          defaultMinSize({ minWidth: 48, minHeight: 48 }),
          background(selected ? colors.tertiaryContainer : colors.surfaceContainerHigh, { animationSpec: colorTween }),
        ]}
      >
        <Row
          modifiers={[padding(M3E_SPACE.lg, M3E_SPACE.sm, M3E_SPACE.lg, M3E_SPACE.sm)]}
          verticalAlignment="center"
          horizontalArrangement={{ spacedBy: M3E_SPACE.sm }}
        >
          {icon ? (
            <Box modifiers={[size(24, 24)]}>
              <Icon source={m3eAndroidIconSource(selected && selectedIcon ? selectedIcon : icon)} />
            </Box>
          ) : null}
          <M3eText size={14}>{label}</M3eText>
        </Row>
      </Box>
    </Surface>
  );
}

export interface M3eTagProps {
  label: string;
  palette: M3ePalette;
  /** Tapping the pill; absent keeps the tag a plain label (the map cards). */
  onClick?: () => void;
  /** Leading glyph inside the pill (for example the `add` of a suggested tag). */
  leadingIcon?: M3eAndroidIconName | null;
  /** Trailing glyph of a removable tag (the Details selected list). */
  trailingIcon?: M3eAndroidIconName | null;
  /** Names the trailing action for TalkBack (for example "Remove tacos"). */
  trailingLabel?: string;
  /** Runs when the trailing glyph is selected instead of the pill body. */
  onTrailingClick?: () => void;
  /** The larger pill of the Details tag rows (16sp text, roomier padding). */
  large?: boolean;
  testID?: string;
}

/**
 * A compact tag pill tinted by the active theme, as on the map offer cards.
 * An interactive tag keeps the pill's compact visual inside the 48dp touch
 * target floor (AGENTS.md; APP.M3E.001-R2).
 */
export function M3eTag({ label, palette, onClick, leadingIcon, trailingIcon, trailingLabel, onTrailingClick, large, testID }: M3eTagProps) {
  const pill = (
    <Surface color="transparent" contentColor={palette.accentText} shape={Shape.Pill({})}>
      <Box
        modifiers={[
          background(palette.accentMuted, { animationSpec: colorTween }),
          padding(
            large ? M3E_SPACE.lg : M3E_SPACE.sm,
            large ? M3E_SPACE.md : M3E_SPACE.xs,
            large ? M3E_SPACE.lg : M3E_SPACE.sm,
            large ? M3E_SPACE.md : M3E_SPACE.xs,
          ),
        ]}
      >
        <Row verticalAlignment="center" horizontalArrangement={{ spacedBy: 4 }}>
          {leadingIcon ? (
            <Box modifiers={[size(18, 18)]}>
              <Icon source={m3eAndroidIconSource(leadingIcon)} />
            </Box>
          ) : null}
          <M3eText color={palette.accentText} size={large ? 16 : 12}>
            {label}
          </M3eText>
          {trailingIcon ? (
            <Box
              modifiers={[
                size(18, 18),
                semantics({ contentDescription: trailingLabel ?? label }),
                ...(onTrailingClick ? [clickable(onTrailingClick)] : []),
              ]}
            >
              <Icon source={m3eAndroidIconSource(trailingIcon)} />
            </Box>
          ) : null}
        </Row>
      </Box>
    </Surface>
  );
  if (!onClick && !testID) {
    return pill;
  }
  return (
    <Box
      contentAlignment="center"
      modifiers={[
        defaultMinSize({ minWidth: 48, minHeight: 48 }),
        ...(testID ? [testIdModifier(testID)] : []),
        ...(onClick ? [clickable(onClick)] : []),
      ]}
    >
      {pill}
    </Box>
  );
}

export interface M3eTabsProps {
  labels: string[];
  /** Optional leading icon per segment (for example list/explore on the Feed/Map switch). */
  icons?: Array<M3eAndroidIconName | null>;
  /** Optional track color drawn behind the row (the reference segmented pill). */
  trackColor?: string;
  selected: number;
  onSelect?: (index: number) => void;
  testID?: string;
}

/** Feed/Map switch: exactly the labelled options with the active one selected. */
export function M3eTabs({ labels, icons, trackColor, selected, onSelect, testID }: M3eTabsProps) {
  const row = (
    <SingleChoiceSegmentedButtonRow modifiers={[fillMaxWidth(), ...(testID ? [testIdModifier(testID)] : [])]}>
      {labels.map((label, index) => (
        <SegmentedButton
          key={label}
          selected={index === selected}
          onClick={() => onSelect?.(index)}
          modifiers={testID ? [testIdModifier(`${testID}:${index}`)] : undefined}
        >
          <SegmentedButton.Label>
            {icons?.[index] ? <Icon source={m3eAndroidIconSource(icons[index] as M3eAndroidIconName)} /> : null}
            <Text>{label}</Text>
          </SegmentedButton.Label>
        </SegmentedButton>
      ))}
    </SingleChoiceSegmentedButtonRow>
  );
  return trackColor ? (
    <Surface color={trackColor} shape={Shape.Pill({})} modifiers={[fillMaxWidth()]}>
      {row}
    </Surface>
  ) : (
    row
  );
}

export interface ModeSwitchProps {
  selected: number;
  feedLabel: string;
  mapLabel: string;
  onSelect: (index: number) => void;
  /** Segment testIDs are `${testIDPrefix}:${index}`. */
  testIDPrefix?: string;
}

/**
 * The Feed/Map switch in the reference design (APP.M3E.001-R11): one mint pill track narrower
 * than the content column, the selected segment filled orange, each segment carrying its icon
 * beside its label — check for Feed, location pin for Map.
 */
export function ModeSwitch({ selected, feedLabel, mapLabel, onSelect, testIDPrefix }: ModeSwitchProps) {
  const colors = useMaterialColors();
  const segments: Array<{ icon: M3eAndroidIconName; label: string; index: number }> = [
    { icon: 'amp_stories', label: feedLabel, index: 0 },
    { icon: 'location_on', label: mapLabel, index: 1 },
  ];
  return (
    <Surface color={colors.surfaceContainerHigh} shape={Shape.Pill({})} modifiers={[width(300)]}>
      <Row modifiers={[fillMaxWidth(), height(48)]} verticalAlignment="center">
        {segments.map((segment) => {
          const isSelected = segment.index === selected;
          return (
            <Box key={segment.index} modifiers={[weight(1), fillMaxSize()]}>
              <Surface
                color="transparent"
                contentColor={isSelected ? colors.onPrimary : colors.onSurface}
                shape={Shape.Pill({})}
                modifiers={[
                  fillMaxSize(),
                  clickable(() => onSelect(segment.index)),
                  ...(testIDPrefix ? [testIdModifier(`${testIDPrefix}:${segment.index}`)] : []),
                ]}
              >
                <Box
                  contentAlignment="center"
                  modifiers={[
                    fillMaxSize(),
                    background(isSelected ? colors.primary : colors.surfaceContainerHigh, { animationSpec: colorTween }),
                  ]}
                >
                  <Row verticalAlignment="center" horizontalArrangement={{ spacedBy: 8 }}>
                    <Box modifiers={[size(20, 20)]}>
                      <Icon source={m3eAndroidIconSource(segment.icon)} modifiers={[size(20, 20)]} />
                    </Box>
                    <M3eText size={15} bold={isSelected} color={isSelected ? colors.onPrimary : colors.onSurface}>
                      {segment.label}
                    </M3eText>
                  </Row>
                </Box>
              </Surface>
            </Box>
          );
        })}
      </Row>
    </Surface>
  );
}

/** The floating create action in the reference design: an orange pill with the add glyph. */
export function CreateAction({
  label,
  onCreate,
  testID,
}: {
  label: string;
  onCreate: () => void;
  testID?: string;
}) {
  const colors = useMaterialColors();
  return (
    <Surface
      color={colors.primary}
      contentColor={colors.onPrimary}
      shape={Shape.Pill({})}
      modifiers={[clickable(onCreate), ...(testID ? [testIdModifier(testID)] : [])]}
    >
      <Row
        modifiers={[padding(20, 14, 24, 14)]}
        verticalAlignment="center"
        horizontalArrangement={{ spacedBy: 8 }}
      >
        {/* The reserved box holds the pill at its final size while @expo/ui
            loads the icon glyph asynchronously (APP.M3E.001-R12). */}
        <Box modifiers={[size(24, 24)]}>
          <Icon source={m3eAndroidIconSource('add')} />
        </Box>
        <M3eText size={15} bold color={colors.onPrimary}>
          {label}
        </M3eText>
      </Row>
    </Surface>
  );
}

export interface M3eTopBarProps {
  title?: string;
  navigationIcon?: M3eAndroidIconName | null;
  navigationLabel?: string;
  onNavigation?: () => void;
  actions?: Array<{ icon: M3eAndroidIconName; label: string; onClick?: () => void }>;
}

/** Small top app bar; the title is announced, drawn only when provided. */
export function M3eTopBar({ title, navigationIcon, navigationLabel, onNavigation, actions }: M3eTopBarProps) {
  return (
    <TopAppBar windowInsets={{}}>
      {navigationIcon ? (
        <TopAppBar.NavigationIcon>
          <IconButton onClick={onNavigation} modifiers={[semantics({ contentDescription: navigationLabel ?? title ?? 'Back' })]}>
            <Icon source={m3eAndroidIconSource(navigationIcon)} />
          </IconButton>
        </TopAppBar.NavigationIcon>
      ) : null}
      <TopAppBar.Title>{title ? <Text>{title}</Text> : <Text />}</TopAppBar.Title>
      {actions && actions.length > 0 ? (
        <TopAppBar.Actions>
          <Row verticalAlignment="center" horizontalArrangement={{ spacedBy: M3E_SPACE.xs }}>
            {actions.map((action) => (
              <IconButton key={`${action.icon}-${action.label}`} onClick={action.onClick} modifiers={[semantics({ contentDescription: action.label })]}>
                <Icon source={m3eAndroidIconSource(action.icon)} />
              </IconButton>
            ))}
          </Row>
        </TopAppBar.Actions>
      ) : null}
    </TopAppBar>
  );
}

export interface M3eNavItem {
  icon: M3eAndroidIconName;
  label: string;
}

export interface M3eBottomNavProps {
  items: M3eNavItem[];
  selected: number;
  onSelect?: (index: number) => void;
  /** Lets a rounded footer surface show through instead of the bar's own fill. */
  containerColor?: string;
  /** Compact bar height in dp (the floating pill footer); defaults to the platform bar. */
  height?: number;
  testID?: string;
}

/** Shared footer navigation (Offers, Favorites, Search, Suggestions, Account). */
export function M3eBottomNav({ items, selected, onSelect, containerColor, height: navHeight, testID }: M3eBottomNavProps) {
  return (
    <NavigationBar
      containerColor={containerColor}
      modifiers={[
        ...(navHeight ? [height(navHeight)] : []),
        ...(testID ? [testIdModifier(testID)] : []),
      ]}
    >
      {items.map((item, index) => (
        <NavigationBarItem key={`${item.icon}-${item.label}`} selected={index === selected} onClick={() => onSelect?.(index)}>
          <NavigationBarItem.Icon>
            <Icon source={m3eAndroidIconSource(item.icon)} />
          </NavigationBarItem.Icon>
          <NavigationBarItem.Label>
            <Text>{item.label}</Text>
          </NavigationBarItem.Label>
        </NavigationBarItem>
      ))}
    </NavigationBar>
  );
}

export interface M3eCardProps {
  title: string;
  supporting?: string;
  icon?: M3eAndroidIconName | null;
  imageUri?: string | null;
  onClick?: () => void;
  width?: number;
  testID?: string;
}

export function M3eCard({ title, supporting, icon, imageUri, onClick, width: cardWidth, testID }: M3eCardProps) {
  return (
    <Card
      modifiers={[
        ...(cardWidth ? [width(cardWidth)] : [fillMaxWidth()]),
        ...(onClick ? [clickable(onClick)] : []),
        ...(testID ? [testIdModifier(testID)] : []),
      ]}
    >
      {imageUri ? (
        <Image source={{ uri: imageUri }} contentScale="crop" modifiers={[fillMaxWidth(), height(140)]} />
      ) : null}
      <Column modifiers={[paddingAll(M3E_SPACE.lg)]} verticalArrangement={{ spacedBy: M3E_SPACE.xs }}>
        <Row verticalAlignment="center" horizontalArrangement={{ spacedBy: M3E_SPACE.sm }}>
          {icon && !imageUri ? <Icon source={m3eAndroidIconSource(icon)} /> : null}
          <M3eText size={16} bold>
            {title}
          </M3eText>
        </Row>
        {supporting ? <M3eText size={14}>{supporting}</M3eText> : null}
      </Column>
    </Card>
  );
}

export interface M3eListItemProps {
  title: string;
  supporting?: string;
  icon?: M3eAndroidIconName | null;
  /** Node drawn in the leading slot, such as an author avatar. */
  leading?: ReactNode;
  /** Position badge drawn in the leading slot instead of an icon. */
  leadingNumber?: number;
  trailingIcon?: M3eAndroidIconName | null;
  trailingLabel?: string;
  /**
   * Rounds the outer corners of a grouped list and tints the row from the
   * theme: the first row rounds up, the last rounds down, the middle stays
   * square, so adjacent rows read as one container.
   */
  groupPosition?: 'first' | 'middle' | 'last' | 'single';
  onClick?: () => void;
  /** Separate handler for the trailing action; defaults to `onClick`. */
  onTrailingClick?: () => void;
  testID?: string;
}

/** The author avatar circle, on the host's Material 3 roles. */
export function M3eAvatar({ avatar, diameter = 40 }: { avatar: string; diameter?: number }) {
  const colors = useMaterialColors();
  return (
    <Surface
      color={colors.secondaryContainer}
      contentColor={colors.onSecondaryContainer}
      shape={Shape.Circle({ radius: 1 })}
      modifiers={[size(diameter, diameter)]}
    >
      <Box contentAlignment="center" modifiers={[fillMaxSize()]}>
        <Text>{avatar}</Text>
      </Box>
    </Surface>
  );
}

/** Outer corners of one row in a grouped list; interior corners stay square. */
function groupRowShape(position: NonNullable<M3eListItemProps['groupPosition']>) {
  const radius = M3E_SHAPE.card;
  const top = position === 'first' || position === 'single' ? radius : 0;
  const bottom = position === 'last' || position === 'single' ? radius : 0;
  return { type: 'roundedCorner' as const, topStart: top, topEnd: top, bottomStart: bottom, bottomEnd: bottom };
}

export function M3eListItem({ title, supporting, icon, leading, leadingNumber, trailingIcon, trailingLabel, groupPosition, onClick, onTrailingClick, testID }: M3eListItemProps) {
  const colors = useMaterialColors();
  const grouped = groupPosition !== undefined;
  // A grouped list keeps one container: only the row below another row carries
  // the thin separator, so the group never starts or ends with a stray line.
  const separated = grouped && groupPosition !== 'first' && groupPosition !== 'single';
  const row = (
    <ListItem
      colors={
        grouped
          ? {
              containerColor: colors.primaryContainer,
              contentColor: colors.onPrimaryContainer,
              leadingContentColor: colors.onPrimaryContainer,
              trailingContentColor: colors.onPrimaryContainer,
              supportingContentColor: colors.onPrimaryContainer,
            }
          : undefined
      }
      modifiers={[
        ...(grouped ? [fillMaxSize()] : []),
        ...(onClick ? [clickable(onClick)] : []),
        ...(testID ? [testIdModifier(testID)] : []),
      ]}
    >
      {leading ? (
        <ListItem.LeadingContent>{leading}</ListItem.LeadingContent>
      ) : typeof leadingNumber === 'number' ? (
        <ListItem.LeadingContent>
          <Box contentAlignment="center" modifiers={[height(48)]}>
            <Surface
              color={colors.secondaryContainer}
              contentColor={colors.onSecondaryContainer}
              shape={Shape.Circle({ radius: 1 })}
              modifiers={[size(32, 32)]}
            >
              <Box contentAlignment="center" modifiers={[fillMaxSize()]}>
                <Text>{String(leadingNumber)}</Text>
              </Box>
            </Surface>
          </Box>
        </ListItem.LeadingContent>
      ) : icon ? (
        <ListItem.LeadingContent>
          <Icon source={m3eAndroidIconSource(icon)} />
        </ListItem.LeadingContent>
      ) : null}
      <ListItem.HeadlineContent>
        <Text>{title}</Text>
      </ListItem.HeadlineContent>
      {supporting ? (
        <ListItem.SupportingContent>
          <Text>{supporting}</Text>
        </ListItem.SupportingContent>
      ) : null}
      {trailingIcon ? (
        <ListItem.TrailingContent>
          <IconButton
            onClick={onTrailingClick ?? onClick}
            modifiers={[
              semantics({ contentDescription: trailingLabel ?? title }),
              ...(testID ? [testIdModifier(`${testID}:trailing`)] : []),
            ]}
          >
            <Icon source={m3eAndroidIconSource(trailingIcon)} />
          </IconButton>
        </ListItem.TrailingContent>
      ) : null}
    </ListItem>
  );

  if (!grouped) {
    return row;
  }

  return (
    <Column modifiers={[fillMaxSize(), clip(groupRowShape(groupPosition))]}>
      {separated ? (
        <Box
          modifiers={[
            fillMaxWidth(),
            height(1),
            background(colors.surface),
            ...(testID ? [testIdModifier(`${testID}:separator`)] : []),
          ]}
        />
      ) : null}
      {row}
    </Column>
  );
}

export interface M3ePromotedPillProps {
  label: string;
  /** Compact tag form for offer cards; the full form matches the filter pills. */
  compact?: boolean;
  onClick?: () => void;
  testID?: string;
}

/**
 * The promoted marker (APP.M3E.001-R11): a red pill in the filter-pill design
 * with a star glyph, shared by the feed overlay, the map cards (compact) and
 * the offer detail.
 */
export function M3ePromotedPill({ label, compact = false, onClick, testID }: M3ePromotedPillProps) {
  return (
    <Surface
      color={REFERENCE_COLORS.promotedRed}
      contentColor="#ffffff"
      shape={Shape.Pill({})}
      modifiers={[
        defaultMinSize({ minWidth: 48, minHeight: compact ? 24 : 48 }),
        ...(onClick ? [clickable(onClick)] : []),
        ...(testID ? [testIdModifier(testID)] : []),
      ]}
    >
      <Row
        modifiers={[
          padding(
            compact ? 6 : M3E_SPACE.lg,
            compact ? 2 : M3E_SPACE.sm,
            compact ? 6 : M3E_SPACE.lg,
            compact ? 2 : M3E_SPACE.sm
          ),
        ]}
        verticalAlignment="center"
        horizontalArrangement={{ spacedBy: compact ? 4 : M3E_SPACE.sm }}
      >
        <Box modifiers={[size(compact ? 11 : 24, compact ? 11 : 24)]}>
          <Icon
            source={m3eAndroidIconSource('star')}
            {...(compact ? { modifiers: [size(11, 11)] } : {})}
          />
        </Box>
        <M3eText size={compact ? 10 : 14} bold>
          {label}
        </M3eText>
      </Row>
    </Surface>
  );
}

export interface M3eCommentComposerProps {
  palette: M3ePalette;
  body: string;
  maxLength: number;
  placeholder: string;
  onChange: (value: string) => void;
  onPublish: () => void;
}



/**
 * The comment composer (OFFERS.COMMENTS.001-R18/R19): a growing input on a
 * coloured filled background with no avatar beside it, the live counter at
 * the left below, and publish on the keyboard's send action.
 */
export function M3eCommentComposer({
  palette,
  body,
  maxLength,
  placeholder,
  onChange,
  onPublish,
}: M3eCommentComposerProps) {
  return (
    <Host
      colorScheme={palette.mode}
      seedColor={palette.accent}
      colorOverrides={m3eColorOverrides(palette)}
      matchContents={{ horizontal: false, vertical: true }}
      style={COMPOSER_HOST_STYLE}
    >
      <Row
        modifiers={[fillMaxWidth(), padding(M3E_SPACE.lg, M3E_SPACE.sm, M3E_SPACE.lg, M3E_SPACE.sm)]}
        verticalAlignment="center"
      >
        <Column modifiers={[weight(1)]} verticalArrangement={{ spacedBy: M3E_SPACE.xs }}>
          <M3eTextField
            colors={referenceFieldColorsForMode(palette.mode)}
            icon="edit"
            leadingChip={referenceLeadingChipForMode(palette.mode)}
            placeholder={placeholder}
            variant="filled"
            shape={referenceFieldShape}
            maxLength={maxLength}
            minLines={1}
            multiline
            imeAction="send"
            onImeAction={onPublish}
            onValueChange={onChange}
            testID="m3e-comment-field"
            value={body}
          />
          <M3eText color={palette.inkMuted} size={12}>
            {`${body.length}/${maxLength}`}
          </M3eText>
        </Column>
      </Row>
    </Host>
  );
}

/** A Host that sizes to its content instead of filling the screen. */
const COMPOSER_HOST_STYLE = { width: '100%' } as const;

/**
 * A sheet's action footer: a Compose host that wraps its content, so a panel can
 * pin an action above the keyboard without stretching (M3eCommentComposer and
 * the Suggestions submit action).
 */
export function M3eSheetFooter({ palette, children }: { palette: M3ePalette; children: ReactNode }) {
  return (
    <Host
      colorScheme={palette.mode}
      seedColor={palette.accent}
      colorOverrides={m3eColorOverrides(palette)}
      matchContents={{ horizontal: false, vertical: true }}
      style={COMPOSER_HOST_STYLE}
    >
      {children}
    </Host>
  );
}

export interface M3eTextFieldProps {
  /** Floating label above the field; omit it for a placeholder-only field. */
  label?: string;
  /** Text shown inside an empty field that has no floating label. */
  placeholder?: string;
  /** The filled container (with a shape) or the outlined Material field. */
  variant?: 'outlined' | 'filled';
  /** Container shape, for example a rounded filled input. */
  shape?: ReturnType<typeof Shape.RoundedCorner>;
  supporting?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  icon?: M3eAndroidIconName | null;
  /** Draws the leading icon inside a filled circle chip (the reference Login surface). */
  leadingChip?: { container: string; content: string };
  /** Material field colors override (for example hiding the filled indicator). */
  colors?: ComponentProps<typeof TextField>['colors'];
  secure?: boolean;
  isError?: boolean;
  keyboardType?: 'text' | 'email' | 'phone' | 'number' | 'password' | 'uri';
  imeAction?: 'default' | 'next' | 'done' | 'go' | 'search' | 'send';
  onImeAction?: () => void;
  /** Multi-line entry (for example the offer description). */
  multiline?: boolean;
  /** Visible lines of a multi-line field before it grows. */
  minLines?: number;
  maxLength?: number;
  /** Takes focus as soon as the field is mounted (first offending field, ADD.OFFER.UX.001-R11). */
  autoFocus?: boolean;
  /** Runs when the field loses focus (for example to commit a pending tag). */
  onBlur?: () => void;
  /** Trailing action, e.g. the password visibility toggle. */
  trailingIcon?: M3eAndroidIconName;
  trailingLabel?: string;
  onTrailingClick?: () => void;
  testID?: string;
}

export function M3eTextField({
  label,
  placeholder,
  variant = 'outlined',
  shape,
  supporting,
  value,
  onValueChange,
  icon,
  leadingChip,
  colors,
  secure,
  isError,
  keyboardType = 'text',
  imeAction = 'default',
  onImeAction,
  multiline = false,
  minLines,
  maxLength,
  autoFocus,
  onBlur,
  trailingIcon,
  trailingLabel,
  onTrailingClick,
  testID,
}: M3eTextFieldProps) {
  const initialValue = value ?? '';
  const nativeValue = useNativeState(initialValue);
  // Only write back when the value changed outside the field (a programmatic
  // reset). Echoing every keystroke back through the native state races the
  // field's own edit and wipes the visible text.
  const lastValue = useRef(initialValue);
  useEffect(() => {
    if (value === undefined || value === lastValue.current) {
      return;
    }
    lastValue.current = value;
    nativeValue.set(value);
  }, [nativeValue, value]);

  function handleValueChange(next: string) {
    lastValue.current = next;
    onValueChange?.(next);
  }

  const Field = variant === 'filled' ? TextField : OutlinedTextField;

  return (
    <Field
      singleLine={!multiline}
      minLines={multiline ? minLines : undefined}
      maxLength={maxLength}
      autoFocus={autoFocus}
      onFocusChanged={(focused: boolean) => {
        if (!focused) {
          onBlur?.();
        }
      }}
      value={nativeValue}
      onValueChange={handleValueChange}
      isError={isError}
      colors={colors}
      shape={shape}
      visualTransformation={secure ? 'password' : 'none'}
      keyboardOptions={{ keyboardType, capitalization: 'none', autoCorrectEnabled: false, imeAction }}
      keyboardActions={
        !onImeAction
          ? undefined
          : imeAction === 'done'
            ? { onDone: onImeAction }
            : imeAction === 'next'
              ? { onNext: onImeAction }
              : imeAction === 'send'
                ? { onSend: onImeAction }
                : undefined
      }
      modifiers={[fillMaxWidth(), ...(testID ? [testIdModifier(testID)] : [])]}
    >
      {label ? (
        <Field.Label>
          <Text>{label}</Text>
        </Field.Label>
      ) : null}
      {placeholder ? (
        <Field.Placeholder>
          <Text>{placeholder}</Text>
        </Field.Placeholder>
      ) : null}
      {icon ? (
        <Field.LeadingIcon>
          {leadingChip ? (
            <Surface
              color={leadingChip.container}
              contentColor={leadingChip.content}
              shape={Shape.Circle({ radius: 1 })}
              modifiers={[size(44, 44)]}
            >
              <Box contentAlignment="center" modifiers={[fillMaxSize()]}>
                <Icon source={m3eAndroidIconSource(icon)} />
              </Box>
            </Surface>
          ) : (
            <Icon source={m3eAndroidIconSource(icon)} />
          )}
        </Field.LeadingIcon>
      ) : null}
      {trailingIcon ? (
        <Field.TrailingIcon>
          <IconButton
            onClick={onTrailingClick}
            modifiers={[semantics({ contentDescription: trailingLabel ?? label })]}
          >
            <Icon source={m3eAndroidIconSource(trailingIcon)} />
          </IconButton>
        </Field.TrailingIcon>
      ) : null}
      {supporting ? (
        <Field.SupportingText>
          <Text>{supporting}</Text>
        </Field.SupportingText>
      ) : null}
    </Field>
  );
}

export interface M3eSearchInputProps {
  value: string;
  onValueChange: (value: string) => void;
  /** Runs when the IME search action is pressed (OFFERS.SEARCH.001). */
  onImeAction?: () => void;
  maxLength?: number;
  placeholder?: string;
  /** Takes focus as soon as the input is mounted (first offending field). */
  autoFocus?: boolean;
  testID?: string;
}

/**
 * The bare editable input inside the designed search pill: a Material 3 text field
 * without its own chrome, so the frame keeps drawing the designed surface.
 */
export function M3eSearchInput({
  value,
  onValueChange,
  onImeAction,
  maxLength,
  placeholder,
  autoFocus,
  testID,
}: M3eSearchInputProps) {
  const nativeValue = useNativeState(value);
  // Same echo guard as M3eTextField: only push a value the field did not
  // produce itself (presets, recents, clearing after submit).
  const lastValue = useRef(value);
  useEffect(() => {
    if (value === lastValue.current) {
      return;
    }
    lastValue.current = value;
    nativeValue.set(value);
  }, [nativeValue, value]);

  function handleValueChange(next: string) {
    lastValue.current = next;
    onValueChange(next);
  }

  return (
    <BasicTextField
      singleLine
      maxLength={maxLength}
      autoFocus={autoFocus}
      value={nativeValue}
      onValueChange={handleValueChange}
      keyboardOptions={{ capitalization: 'none', autoCorrectEnabled: false, imeAction: 'search' }}
      keyboardActions={onImeAction ? { onSearch: onImeAction } : undefined}
      modifiers={[fillMaxWidth(), ...(testID ? [testIdModifier(testID)] : [])]}
    >
      {placeholder ? (
        <BasicTextField.Placeholder>
          <Text>{placeholder}</Text>
        </BasicTextField.Placeholder>
      ) : null}
    </BasicTextField>
  );
}

export function M3eProgress({ value, testID }: { value?: number; testID?: string }) {
  return (
    <LinearProgressIndicator
      progress={value === undefined ? null : Math.min(1, Math.max(0, value / 100))}
      modifiers={[fillMaxWidth(), ...(testID ? [testIdModifier(testID)] : [])]}
    />
  );
}

/**
 * The one loading indicator everywhere (APP.FEEDBACK.001-R10): the contained
 * morphing variant, sized 48x96dp (the default square container at double height).
 * Colors stay unset so the Host theme's primary-container roles (the palette's
 * accentMuted/accentText) apply in both appearances.
 */
export function M3eLoading({ testID }: { testID?: string }) {
  return (
    <ContainedLoadingIndicator modifiers={[size(48, 96), ...(testID ? [testIdModifier(testID)] : [])]} />
  );
}

export interface M3eSnackbarProps {
  message: string;
  action?: string;
  onAction?: () => void;
  /** Inverse surface roles from the theme; never hardcoded here. */
  containerColor: string;
  contentColor: string;
  testID?: string;
}

/** Snackbar shell: inverse surface, message, single action. */
export function M3eSnackbar({ message, action, onAction, containerColor, contentColor, testID }: M3eSnackbarProps) {
  return (
    <Surface
      color={containerColor}
      contentColor={contentColor}
      shape={undefined}
      modifiers={[fillMaxWidth(), ...(testID ? [testIdModifier(testID)] : [])]}
    >
      <Row
        verticalAlignment="center"
        horizontalArrangement="spaceBetween"
        // No vertical padding: the 48dp action fills the designed 48dp
        // snackbar slot exactly, so the undo action is never cut.
        modifiers={[padding(M3E_SPACE.lg, 0, M3E_SPACE.sm, 0)]}
      >
        <M3eText size={14}>{message}</M3eText>
        {action ? (
          <TextButton
            onClick={onAction}
            modifiers={testID ? [testIdModifier(`${testID}:action`)] : undefined}
          >
            <Text>{action}</Text>
          </TextButton>
        ) : null}
      </Row>
    </Surface>
  );
}

export interface M3eDialogProps {
  title: string;
  supporting?: string;
  confirmLabel: string;
  dismissLabel?: string;
  onConfirm?: () => void;
  onDismiss?: () => void;
  /** Test handles for the two dialog controls (the labels stay localized). */
  confirmTestID?: string;
  dismissTestID?: string;
}

export function M3eDialog({
  title,
  supporting,
  confirmLabel,
  dismissLabel,
  onConfirm,
  onDismiss,
  confirmTestID,
  dismissTestID,
}: M3eDialogProps) {
  return (
    <AlertDialog onDismissRequest={onDismiss}>
      <AlertDialog.Title>
        <Text>{title}</Text>
      </AlertDialog.Title>
      {supporting ? (
        <AlertDialog.Text>
          <Text>{supporting}</Text>
        </AlertDialog.Text>
      ) : null}
      <AlertDialog.ConfirmButton>
        <TextButton
          modifiers={confirmTestID ? [testIdModifier(confirmTestID)] : undefined}
          onClick={onConfirm}
        >
          <Text>{confirmLabel}</Text>
        </TextButton>
      </AlertDialog.ConfirmButton>
      {dismissLabel ? (
        <AlertDialog.DismissButton>
          <TextButton
            modifiers={dismissTestID ? [testIdModifier(dismissTestID)] : undefined}
            onClick={onDismiss}
          >
            <Text>{dismissLabel}</Text>
          </TextButton>
        </AlertDialog.DismissButton>
      ) : null}
    </AlertDialog>
  );
}

export interface M3eSheetProps {
  visible: boolean;
  onDismiss: () => void;
  children: ReactNode;
  skipPartiallyExpanded?: boolean;
}

export function M3eSheet({ visible, onDismiss, children, skipPartiallyExpanded }: M3eSheetProps) {
  if (!visible) {
    return null;
  }
  return (
    <ModalBottomSheet onDismissRequest={onDismiss} skipPartiallyExpanded={skipPartiallyExpanded} showDragHandle>
      <Column
        modifiers={[padding(M3E_SPACE.lg, M3E_SPACE.sm, M3E_SPACE.lg, M3E_SPACE.lg), verticalScroll()]}
        verticalArrangement={{ spacedBy: M3E_SPACE.md }}
      >
        {children}
      </Column>
    </ModalBottomSheet>
  );
}

export interface M3eRadioRowProps {
  label: string;
  selected: boolean;
  onClick?: () => void;
  testID?: string;
}

export function M3eRadioRow({ label, selected, onClick, testID }: M3eRadioRowProps) {
  return (
    <Row
      verticalAlignment="center"
      horizontalArrangement={{ spacedBy: M3E_SPACE.sm }}
      modifiers={[fillMaxWidth(), ...(onClick ? [clickable(onClick)] : [])]}
    >
      <RadioButton
        modifiers={testID ? [testIdModifier(testID)] : undefined}
        selected={selected}
        onClick={onClick}
      />
      <M3eText size={16}>{label}</M3eText>
    </Row>
  );
}

export interface M3eSwitchRowProps {
  label: string;
  checked: boolean;
  onChange?: (checked: boolean) => void;
  testID?: string;
}

export function M3eSwitchRow({ label, checked, onChange, testID }: M3eSwitchRowProps) {
  return (
    <Row verticalAlignment="center" horizontalArrangement="spaceBetween" modifiers={[fillMaxWidth()]}>
      <M3eText size={16}>{label}</M3eText>
      <Switch
        value={checked}
        onCheckedChange={onChange}
        modifiers={[
          // The label is a sibling, so the switch names itself for TalkBack while
          // Compose reports the on/off state (OFFERS.SEARCH.VISIBILITY.001-R5).
          semantics({ contentDescription: label }),
          ...(testID ? [testIdModifier(testID)] : []),
        ]}
      />
    </Row>
  );
}

export {
  Box,
  Column,
  FlowRow,
  Row,
  Surface,
  Icon,
  Image,
  background,
  fillMaxSize,
  fillMaxWidth,
  height,
  horizontalScroll,
  offset,
  padding,
  size,
  testIdModifier,
  semantics,
  verticalScroll,
  weight,
  width,
};

export { m3eAndroidIconSource };
export type { M3eAndroidIconName };

