// utils/FavoritesScreen.unit.test.js
import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';

//Make RN deterministic (animations & post-interaction work)
jest.mock('react-native', () => {
  const rn = jest.requireActual('react-native');
  return {
    ...rn,
    InteractionManager: { runAfterInteractions: (cb) => cb && cb() },
    Animated: {
      ...rn.Animated,
      timing: (value, config = {}) => ({
        start: (cb) => {
          try {
            if (typeof value?.setValue === 'function' && 'toValue' in config) {
              value.setValue(config.toValue);
            }
          } catch {}
          if (typeof cb === 'function') cb();
        },
      }),
    },
  };
});

//Light mocks so FavoritesScreen can mount
jest.mock('@react-navigation/native', () => {
  const actual = jest.requireActual('@react-navigation/native');
  const React = require('react');
  return {
    ...actual,
    useNavigation: () => ({
      navigate: jest.fn(),
      goBack: jest.fn(),
      addListener: jest.fn(() => () => {}),
    }),
    useFocusEffect: (effect) => {
      React.useEffect(() => {
        const cleanup = effect?.();
        return typeof cleanup === 'function' ? cleanup : undefined;
      }, []);
    },
  };
});

jest.mock('../DonationModal', () => {
  const React = require('react');
  const { View } = require('react-native');
  return ({ visible }) => (visible ? <View testID="donation-modal" /> : null);
}, { virtual: true });

jest.mock('react-native-maps', () => require('../test-mocks/react-native-maps'));
jest.mock('lottie-react-native', () => 'LottieView');
jest.mock('expo-haptics', () => ({ selectionAsync: jest.fn() }));
jest.mock('../assets/icons/hearts.png', () => 'heart-icon');
jest.mock('./fetchHelpers', () => ({ fetchBusRoute: jest.fn() }));

jest.mock('../ThemeContext', () => {
  const React = require('react');
  const Ctx = React.createContext({ darkMode: false, toggleDarkMode: () => {} });
  const ThemeProvider = ({ children }) => (
    <Ctx.Provider value={{ darkMode: false, toggleDarkMode: () => {} }}>
      {children}
    </Ctx.Provider>
  );
  return { __esModule: true, default: ThemeProvider, ThemeProvider, useTheme: () => React.useContext(Ctx) };
});

jest.mock('react-native-safe-area-context', () => {
  const React = require('react');
  const { View } = require('react-native');
  const frame = { x: 0, y: 0, width: 360, height: 640 };
  const insets = { top: 0, right: 0, bottom: 0, left: 0 };
  const SafeAreaInsetsContext = React.createContext(insets);
  const SafeAreaFrameContext = React.createContext(frame);
  const SafeAreaProvider = ({ children }) => (
    <SafeAreaFrameContext.Provider value={frame}>
      <SafeAreaInsetsContext.Provider value={insets}>
        <View>{children}</View>
      </SafeAreaInsetsContext.Provider>
    </SafeAreaFrameContext.Provider>
  );
  return {
    __esModule: true,
    SafeAreaProvider,
    SafeAreaView: View,
    useSafeAreaInsets: () => insets,
    useSafeAreaFrame: () => frame,
    SafeAreaInsetsContext,
    SafeAreaFrameContext,
    initialWindowMetrics: { frame, insets },
  };
});

// AsyncStorage benign defaults
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn().mockResolvedValue(null),
  getAllKeys: jest.fn().mockResolvedValue([]),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));

// fetch benign
import 'jest-fetch-mock';
beforeEach(() => {
  fetch.resetMocks();
  fetch.mockResponse(JSON.stringify([]));
});

// import after mocks 
import FavoritesScreen from '../FavoritesScreen';
import ThemeProvider from '../ThemeContext';
import { FavoriteContext } from '../FavoriteContext';

//the test
test(
  'pressing remove triggers removeFavorite for the visible favorite',
  async () => {
    const removeFavorite = jest.fn();

    const ctxValue = {
      favorites: ['44011'],
      removeFavorite,
      addFavorite: jest.fn(),
    };

    const navigationProp = {
      navigate: jest.fn(),
      goBack: jest.fn(),
      addListener: jest.fn(() => () => {}),
    };

    // Use getByLabelText and NOT getByA11yLabel for older RTL versions
    const { getByLabelText } = render(
      <ThemeProvider>
        <FavoriteContext.Provider value={ctxValue}>
          <FavoritesScreen navigation={navigationProp} />
        </FavoriteContext.Provider>
      </ThemeProvider>
    );

    // wait until the remove button is present by its accessibilityLabel
    const removeBtn = await waitFor(
      () => getByLabelText(/Remove favorite 44011/i),
      { timeout: 8000 }
    );

    fireEvent.press(removeBtn);

    expect(removeFavorite).toHaveBeenCalledWith('44011');
  },
  15000
);
