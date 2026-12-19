// Silence the React Native WebView / expo mocks noise in unit tests.
jest.setTimeout(10000);

jest.mock('react-native-reanimated', () => {
  const React = require('react');
  const { Image, View } = require('react-native');
  const createAnimatedComponent = (Component) => Component;
  const Animated = { Image, View, createAnimatedComponent };
  const chainable = () => {
    const self = {
      duration: () => self,
      delay: () => self,
      easing: () => self,
      springify: () => self,
      damping: () => self,
      stiffness: () => self,
      mass: () => self,
      reduceMotion: () => self,
    };
    return self;
  };
  return {
    __esModule: true,
    default: Animated,
    Image,
    View,
    createAnimatedComponent,
    runOnJS: (fn) => fn,
    useSharedValue: (initial) => ({ value: initial }),
    withSpring: (toValue) => toValue,
    // Finishing the animation immediately lets tests assert what happens when an
    // exit transition completes (e.g. a sheet calling onClose).
    withTiming: (toValue, _config, callback) => {
      callback?.(true);
      return toValue;
    },
    useAnimatedStyle: (factory) => factory(),
    Easing: { bezier: (...args) => ({ bezier: args }) },
    // Layout animations are inert under jest; the chainable stub lets screens
    // pass entering/exiting props without evaluating real animation builders.
    FadeIn: chainable(),
    FadeOut: chainable(),
    LinearTransition: chainable(),
  };
});

jest.mock('react-native-gesture-handler', () => {
  const React = require('react');
  const { View } = require('react-native');
  const chain = {
    enabled: () => chain,
    activeOffsetX: () => chain,
    activeOffsetY: () => chain,
    activateAfterLongPress: () => chain,
    failOffsetY: () => chain,
    runOnJS: () => chain,
    minDuration: () => chain,
    maxDuration: () => chain,
    maxDistance: () => chain,
    numberOfPointers: () => chain,
    onStart: () => chain,
    onBegin: () => chain,
    onUpdate: () => chain,
    onEnd: () => chain,
    onFinalize: () => chain,
  };
  return {
    GestureHandlerRootView: View,
    GestureDetector: ({ children }) => React.createElement(View, null, children),
    Gesture: { Pan: () => chain, LongPress: () => chain, Tap: () => chain, Race: () => chain },
  };
});

jest.mock('expo-image', () => {
  const { Image } = require('react-native');
  return { __esModule: true, Image };
});

jest.mock('@shopify/flash-list', () => {
  const { FlatList } = require('react-native');
  return { FlashList: FlatList };
});

// Screens read safe-area insets; tests render them without a SafeAreaProvider.
jest.mock('react-native-maps', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: ({ children, onPress, onRegionChangeComplete, initialRegion, customMapStyle, userInterfaceStyle }) =>
      React.createElement(
        View,
        {
          testID: 'rn-map',
          onPress,
          onRegionChangeComplete,
          customMapStyle,
          userInterfaceStyle,
          accessibilityLabel: initialRegion ? 'native-map-region' : undefined,
        },
        children
      ),
    Marker: ({ testID, title, onPress }) =>
      React.createElement(View, { testID, accessibilityLabel: title, onPress, accessible: true }),
    Circle: ({ testID, radius, fillColor, strokeColor }) =>
      React.createElement(View, { testID: testID ?? 'native-map-circle', accessibilityLabel: String(radius), fillColor, strokeColor }),
  };
});

jest.mock('react-native-safe-area-context', () => {
  const actual = jest.requireActual('react-native-safe-area-context');
  return {
    ...actual,
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  };
});

// @expo/ui Jetpack Compose components are native; mock them for unit tests so
// migrated screens can render their React children (mirroring expo-image etc.).
// Every Compose export is a passthrough View with its slot sub-components, so a
// newly used primitive never breaks the suite.
jest.mock('@expo/ui/jetpack-compose', () => {
  const React = require('react');
  const { View, Text } = require('react-native');
  const passthrough = (name) => {
    const Component = ({ children, modifiers, testID, onClick, onCheckedChange, onLongPress, ...rest }) => {
      // Compose applies testIDs and press handlers through props/modifiers; expose
      // them as React Native props so tests can find and press the real controls.
      const modifierList = Array.isArray(modifiers) ? modifiers : [];
      const modifierTestId = modifierList
        .map((modifier) =>
          modifier && String(modifier.type).toLowerCase().includes('testid') ? modifier.args?.[0] : undefined
        )
        .find(Boolean);
      // A `clickable`/`combinedClickable` modifier is a press surface in Compose.
      const modifierPress = modifierList
        .map((modifier) => {
          if (!modifier || !String(modifier.type).toLowerCase().includes('clickable')) {
            return undefined;
          }
          const [target] = modifier.args ?? [];
          return typeof target === 'function' ? target : target?.onClick;
        })
        .find(Boolean);
      // The long-press half of `combinedClickable` (batch selection entry).
      const modifierLongPress = modifierList
        .map((modifier) => {
          if (!modifier || !String(modifier.type).toLowerCase().includes('combinedclickable')) {
            return undefined;
          }
          const [target] = modifier.args ?? [];
          return target?.onLongClick;
        })
        .find(Boolean);
      return React.createElement(
        View,
        {
          composeComponentName: name,
          composeModifiers: modifiers,
          onPress: onClick ?? modifierPress,
          onLongPress: onLongPress ?? modifierLongPress,
          onValueChange: onCheckedChange,
          testID: testID ?? modifierTestId,
          ...rest,
        },
        children
      );
    };
    Component.displayName = name;
    return Component;
  };
  const withSlots = (name, slots) => {
    const Component = passthrough(name);
    for (const slot of slots) {
      Component[slot] = passthrough(`${name}.${slot}`);
    }
    return Component;
  };
  const components = {
    __esModule: true,
    Host: ({ children, colorScheme, seedColor, colorOverrides, matchContents, modifiers, testID, ...rest }) => {
      // The Compose host carries the screen-level testID through a modifier.
      const modifierTestId = (Array.isArray(modifiers) ? modifiers : [])
        .map((modifier) =>
          modifier && String(modifier.type).toLowerCase().includes('testid') ? modifier.args?.[0] : undefined
        )
        .find(Boolean);
      return React.createElement(View, { ...rest, testID: testID ?? modifierTestId }, children);
    },
    Text: ({ children, color, style, ...rest }) => React.createElement(Text, rest, children),
    Shape: {
      RoundedCorner: passthrough('RoundedCorner'),
      Circle: passthrough('Circle'),
      Pill: passthrough('Pill'),
    },
    useNativeState: (initialValue) => ({
      value: initialValue,
      get: () => initialValue,
      set: () => undefined,
      onChange: null,
    }),
    useMaterialColors: () => ({
      secondaryContainer: '#e8def8FF',
      onSecondaryContainer: '#1d192bFF',
      primaryContainer: '#fbe3b6FF',
      onPrimaryContainer: '#261a00FF',
    }),
    TopAppBar: withSlots('TopAppBar', ['Title', 'NavigationIcon', 'Actions']),
    NavigationBarItem: withSlots('NavigationBarItem', ['Icon', 'Label', 'SelectedIcon']),
    FilterChip: withSlots('FilterChip', ['Label', 'LeadingIcon', 'TrailingIcon']),
    AssistChip: withSlots('AssistChip', ['Label', 'LeadingIcon', 'TrailingIcon']),
    InputChip: withSlots('InputChip', ['Label', 'LeadingIcon', 'TrailingIcon']),
    SuggestionChip: withSlots('SuggestionChip', ['Label']),
    ListItem: withSlots('ListItem', ['HeadlineContent', 'SupportingContent', 'LeadingContent', 'TrailingContent', 'OverlineContent']),
    OutlinedTextField: withSlots('OutlinedTextField', ['Label', 'Placeholder', 'LeadingIcon', 'TrailingIcon', 'SupportingText']),
    TextField: withSlots('TextField', ['Label', 'Placeholder', 'LeadingIcon', 'TrailingIcon', 'SupportingText']),
    // The bare input of the designed search pill (kit.android M3eSearchInput).
    BasicTextField: withSlots('BasicTextField', ['Placeholder', 'DecorationBox', 'InnerTextField']),
    SegmentedButton: withSlots('SegmentedButton', ['Label']),
    AlertDialog: withSlots('AlertDialog', ['Title', 'Text', 'ConfirmButton', 'DismissButton', 'Icon']),
    ModalBottomSheet: withSlots('ModalBottomSheet', ['DragHandle']),
    Snackbar: withSlots('Snackbar', []),
    ExtendedFloatingActionButton: withSlots('ExtendedFloatingActionButton', ['Icon', 'Text']),
    SearchBar: withSlots('SearchBar', []),
  };
  const names = [
    'Card',
    'ElevatedCard',
    'OutlinedCard',
    'Button',
    'FilledTonalButton',
    'OutlinedButton',
    'TextButton',
    'IconButton',
    'FilledIconButton',
    'FilledTonalIconButton',
    'FloatingActionButton',
    'SmallFloatingActionButton',
    'LargeFloatingActionButton',
    'NavigationBar',
    'SingleChoiceSegmentedButtonRow',
    'MultiChoiceSegmentedButtonRow',
    'Surface',
    'Switch',
    'RadioButton',
    'Checkbox',
    'Box',
    'Row',
    'Column',
    'FlowRow',
    'Icon',
    'Image',
    'Divider',
    'HorizontalDivider',
    'VerticalDivider',
    'Spacer',
    'CircularProgressIndicator',
    'LinearProgressIndicator',
    'LinearWavyProgressIndicator',
    'CircularWavyProgressIndicator',
    'LoadingIndicator',
    'ContainedLoadingIndicator',
  ];
  for (const name of names) {
    components[name] = components[name] ?? passthrough(name);
  }
  return new Proxy(components, {
    // Stable component identity per export: the real module exports one
    // component per name, so a re-read must never remount the subtree.
    get: (target, key) => {
      if (!(key in target)) {
        target[key] = passthrough(String(key));
      }
      return target[key];
    },
  });
});

jest.mock('@expo/ui/jetpack-compose/modifiers', () => {
  const modifier = (name) => (...args) => ({ type: name, args });
  return new Proxy(
    { __esModule: true },
    { get: (target, key) => (key in target ? target[key] : modifier(String(key))) }
  );
});

// The native layout pass never runs under jest, so `onLayout` never fires.
// Simulate it for the package-export View: fire one layout event with the
// window size on mount, so components gated on first measure (the M3E frame
// canvas, APP.M3E.001-R12) present their content in tests as they do on
// device. RN internals import View by relative path and are unaffected.
// (A jest.mock factory does not take effect here: the preset loads the
// react-native module before this setup file registers, so redefine the
// export on the loaded module instead.)
{
  const React = require('react');
  const RN = require('react-native');
  const OriginalView = RN.View;
  const LayoutFiringView = React.forwardRef((props, ref) => {
    const { onLayout, ...rest } = props;
    React.useEffect(() => {
      const windowMetrics = RN.Dimensions.get('window');
      onLayout?.({
        nativeEvent: {
          layout: { x: 0, y: 0, width: windowMetrics.width, height: windowMetrics.height },
        },
      });
    }, []);
    return React.createElement(OriginalView, { ...rest, ref });
  });
  LayoutFiringView.displayName = 'View';
  Object.defineProperty(RN, 'View', { value: LayoutFiringView, configurable: true, writable: true });
}

// `useFocusEffect` needs a navigation container; screens are rendered bare in
// unit tests, so a focus effect behaves like a mount effect there.
jest.mock('expo-router', () => {
  const React = require('react');
  return {
    __esModule: true,
    useFocusEffect: (effect) => React.useEffect(effect, [effect]),
    useIsFocused: () => true,
    // Route-removal guards are inert in unit tests; tests assert the flag.
    usePreventRemove: jest.fn(),
  };
});
