
// Polyfills
if (typeof global.setImmediate === 'undefined') {
  global.setImmediate = (fn, ...args) => setTimeout(fn, 0, ...args);
}
if (typeof global.clearImmediate === 'undefined') {
  global.clearImmediate = (id) => clearTimeout(id);
}

jest.mock('expo-location', () => ({
  requestForegroundPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  getCurrentPositionAsync: jest.fn(async () => ({
    coords: { latitude: 1.3002, longitude: 103.8565, accuracy: 5 },
  })),
  watchPositionAsync: jest.fn((_, callback) => {
    // if app subscribes, immediately emit the same coords
    callback?.({ coords: { latitude: 1.3002, longitude: 103.8565, accuracy: 5 } });
    return Promise.resolve({ remove: jest.fn() });
  }),
}));


console.log('Setting up React Native mocks...');
require('jest-fetch-mock').enableMocks();

jest.mock('expo-haptics', () => ({
  selectionAsync: jest.fn(),
}));

jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');


jest.mock('react-native/Libraries/Lists/FlatList', () => {
  const React = require('react');
  const { View } = require('react-native');
  const FlatList = React.forwardRef(({ data = [], renderItem, ListEmptyComponent, ...rest }, ref) => (
    <View ref={ref} {...rest}>
      {Array.isArray(data) && data.length > 0
        ? data.map((item, index) => renderItem({ item, index }))
        : (typeof ListEmptyComponent === 'function'
            ? <ListEmptyComponent />
            : (ListEmptyComponent || null))}
    </View>
  ));
  return FlatList;
});




jest.mock('react-native-reanimated', () => {
  const Reanimated = require('react-native-reanimated/mock');

  // Patch for newer versions where Reanimated tries to call .call()
  Reanimated.default.call = () => {};

  return Reanimated;
});

//Gesture Handler 
jest.mock('react-native-gesture-handler', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    Swipeable: View,
    DrawerLayout: View,
    State: {},
    ScrollView: View,
    Slider: View,
    Switch: View,
    TextInput: View,
    ToolbarAndroid: View,
    ViewPagerAndroid: View,
    DrawerLayoutAndroid: View,
    WebView: View,
    NativeViewGestureHandler: View,
    TapGestureHandler: View,
    FlingGestureHandler: View,
    ForceTouchGestureHandler: View,
    LongPressGestureHandler: View,
    PanGestureHandler: View,
    PinchGestureHandler: View,
    RotationGestureHandler: View,
    RawButton: View,
    BaseButton: View,
    RectButton: View,
    BorderlessButton: View,
    gestureHandlerRootHOC: jest.fn((Comp) => Comp),
    Directions: {},
  };
});

//Mock RN core via RN Web
jest.mock('react-native', () => {
  const RN = jest.requireActual('react-native-web');

  RN.Alert = { alert: jest.fn(), prompt: jest.fn() };
  RN.Dimensions = {
    get: jest.fn(() => ({ width: 375, height: 812 })),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
  };
  RN.Linking = {
    openURL: jest.fn().mockResolvedValue(undefined),
    canOpenURL: jest.fn().mockResolvedValue(true),
    getInitialURL: jest.fn().mockResolvedValue(null),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
  };
  RN.BackHandler = {
    addEventListener: jest.fn(() => ({ remove: jest.fn() })),
    removeEventListener: jest.fn(),
    exitApp: jest.fn(),
  };
  RN.StatusBar = {
    setBarStyle: jest.fn(),
    setBackgroundColor: jest.fn(),
    setHidden: jest.fn(),
  };
  RN.Keyboard = {
    addListener: jest.fn(() => ({ remove: jest.fn() })),
    removeListener: jest.fn(),
    removeAllListeners: jest.fn(),
    dismiss: jest.fn(),
  };

  return RN;
});


jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

jest.mock('lottie-react-native', () => {
  const React = require('react');
  const { View } = require('react-native');
  return (props) => React.createElement(View, props, props.children);
});
    

jest.mock('react-native-webview', () => {
  const React = require('react');
  const { View } = require('react-native');
  return { WebView: (props) => React.createElement(View, props, props.children) };
});

jest.mock('react-native-modal', () => {
  const React = require('react');
  const { View } = require('react-native');
  return (props) => React.createElement(View, props, props.children);
});

// Expo-ish mocks
jest.mock('expo', () => ({
  Constants: {
    appOwnership: 'standalone',
    platform: { ios: {}, android: {} },
    expoVersion: '53.0.0',
  },
  isRunningInExpoGo: () => false,
}), { virtual: true });

jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn().mockResolvedValue('mock-id'),
  cancelScheduledNotificationAsync: jest.fn(),
  cancelAllScheduledNotificationsAsync: jest.fn(),
  getAllScheduledNotificationsAsync: jest.fn().mockResolvedValue([]),
  requestPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
  getPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
  AndroidImportance: { HIGH: 5, LOW: 1, DEFAULT: 3 },
  AndroidNotificationVisibility: { PUBLIC: 1, PRIVATE: 0, SECRET: -1 },
}), { virtual: true });


// ThemeContext
jest.mock('./ThemeContext', () => ({
  useTheme: () => ({ darkMode: false }),
}));

// Optional: filter noisy RN Web deprecation warnings
const originalWarn = console.warn;
console.warn = (...args) => {
  const msg = args[0] || '';
  if (
    typeof msg === 'string' &&
    (msg.includes('"shadow*" style props are deprecated') ||
     msg.includes('props.pointerEvents is deprecated'))
  ) {
    return;
  }
  originalWarn(...args);
};

console.log('React Native setup complete');
