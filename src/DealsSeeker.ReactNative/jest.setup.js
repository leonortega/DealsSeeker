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
