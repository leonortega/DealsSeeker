// Silence the React Native WebView / expo mocks noise in unit tests.
jest.setTimeout(10000);

jest.mock('react-native-reanimated', () => {
  const React = require('react');
  const { Image, View } = require('react-native');
  const createAnimatedComponent = (Component) => Component;
  const Animated = { Image, View, createAnimatedComponent };
  return {
    __esModule: true,
    default: Animated,
    Image,
    View,
    createAnimatedComponent,
    runOnJS: (fn) => fn,
    useSharedValue: (initial) => ({ value: initial }),
    withSpring: (toValue) => toValue,
    useAnimatedStyle: (factory) => factory(),
  };
});

jest.mock('react-native-gesture-handler', () => {
  const React = require('react');
  const { View } = require('react-native');
  const chain = {
    enabled: () => chain,
    activeOffsetX: () => chain,
    failOffsetY: () => chain,
    runOnJS: () => chain,
    onStart: () => chain,
    onUpdate: () => chain,
    onEnd: () => chain,
    onFinalize: () => chain,
  };
  return {
    GestureHandlerRootView: View,
    GestureDetector: ({ children }) => React.createElement(View, null, children),
    Gesture: { Pan: () => chain },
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
    default: ({ children, onPress, onRegionChangeComplete, initialRegion }) =>
      React.createElement(
        View,
        {
          testID: 'rn-map',
          onPress,
          onRegionChangeComplete,
          accessibilityLabel: initialRegion ? 'native-map-region' : undefined,
        },
        children
      ),
    Marker: ({ testID, title, onPress }) =>
      React.createElement(View, { testID, accessibilityLabel: title, onPress, accessible: true }),
    Circle: ({ testID, radius }) => React.createElement(View, { testID: testID ?? 'native-map-circle', accessibilityLabel: String(radius) }),
  };
});

jest.mock('@gorhom/bottom-sheet', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: React.forwardRef(({ children, index, snapPoints, enablePanDownToClose, backgroundStyle, containerStyle, onClose }, ref) => {
      React.useImperativeHandle(ref, () => ({ expand() {}, close() {}, snapToIndex() {} }));
      if (index === -1) {
        return null;
      }
      return React.createElement(
        View,
        {
          testID: 'native-bottom-sheet',
          snapPoints,
          enablePanDownToClose,
          backgroundStyle,
          containerStyle,
          onClose,
        },
        children
      );
    }),
    BottomSheetView: ({ children }) => React.createElement(View, null, children),
    BottomSheetBackdrop: () => null,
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
    TopAppBar: withSlots('TopAppBar', ['Title', 'NavigationIcon', 'Actions']),
    NavigationBarItem: withSlots('NavigationBarItem', ['Icon', 'Label', 'SelectedIcon']),
    FilterChip: withSlots('FilterChip', ['Label', 'LeadingIcon', 'TrailingIcon']),
    AssistChip: withSlots('AssistChip', ['Label', 'LeadingIcon', 'TrailingIcon']),
    InputChip: withSlots('InputChip', ['Label', 'LeadingIcon', 'TrailingIcon']),
    SuggestionChip: withSlots('SuggestionChip', ['Label']),
    ListItem: withSlots('ListItem', ['HeadlineContent', 'SupportingContent', 'LeadingContent', 'TrailingContent', 'OverlineContent']),
    OutlinedTextField: withSlots('OutlinedTextField', ['Label', 'LeadingIcon', 'TrailingIcon', 'SupportingText']),
    TextField: withSlots('TextField', ['Label', 'LeadingIcon', 'TrailingIcon', 'SupportingText']),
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
    get: (target, key) => (key in target ? target[key] : passthrough(String(key))),
  });
});

jest.mock('@expo/ui/jetpack-compose/modifiers', () => {
  const modifier = (name) => (...args) => ({ type: name, args });
  return new Proxy(
    { __esModule: true },
    { get: (target, key) => (key in target ? target[key] : modifier(String(key))) }
  );
});

// `useFocusEffect` needs a navigation container; screens are rendered bare in
// unit tests, so a focus effect behaves like a mount effect there.
jest.mock('expo-router', () => {
  const React = require('react');
  return {
    __esModule: true,
    useFocusEffect: (effect) => React.useEffect(effect, [effect]),
    useIsFocused: () => true,
  };
});
