//Comprehensive React Native + Expo setup
if (typeof global.setImmediate === 'undefined') {
  global.setImmediate = (fn, ...args) => setTimeout(fn, 0, ...args);
}
if (typeof global.clearImmediate === 'undefined') {
  global.clearImmediate = (id) => clearTimeout(id);
}

// Mock Expo Notifications early so tests never load the real ESM module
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
}));

console.log('Setting up React Native globals...');

// Set up global reference chain
if (typeof global === 'undefined') {
  global = globalThis;
}

// Initialize window as a proper object
if (typeof global.window === 'undefined' || global.window === null || typeof global.window !== 'object') {
  global.window = {};
}

// Set up self and globalThis references
global.self = global.window;
global.globalThis = global;

// React Native global polyfills
global.__DEV__ = true;
global.__BUNDLE_START_TIME__ = Date.now();
global.__METRO_GLOBAL_PREFIX__ = '';

// Set up fetch globally
global.fetch = require('jest-fetch-mock');

// Initialize navigator as proper object with all required properties
global.navigator = {
  product: 'ReactNative',
  userAgent: 'jest',
  platform: 'test',
  language: 'en-US',
  languages: ['en-US'],
  onLine: true,
  cookieEnabled: true,
  doNotTrack: null,
  hardwareConcurrency: 4,
  maxTouchPoints: 0,
  mediaDevices: {},
  permissions: {},
  serviceWorker: {},
  storage: {},
  webdriver: false,
  clipboard: {},
  credentials: {},
  geolocation: {},
  mediaSession: {},
  presentation: {},
  usb: {},
  bluetooth: {},
  hid: {},
  locks: {},
  mediaCapabilities: {},
  serial: {},
  virtualKeyboard: {},
  wakeLock: {},
  xr: {},
};

// Initialize location as proper object
global.location = {
  href: 'http://localhost/',
  origin: 'http://localhost',
  protocol: 'http:',
  host: 'localhost',
  hostname: 'localhost',
  port: '',
  pathname: '/',
  search: '',
  hash: '',
  assign: function() {},
  replace: function() {},
  reload: function() {},
  toString: function() { return this.href; },
};

// Initialize performance as proper object
global.performance = {
  now: function() { return Date.now(); },
  mark: function() {},
  measure: function() {},
  clearMarks: function() {},
  clearMeasures: function() {},
  getEntries: function() { return []; },
  getEntriesByName: function() { return []; },
  getEntriesByType: function() { return []; },
  timing: {},
  navigation: {},
  timeOrigin: Date.now(),
};

// Initialize crypto as proper object
global.crypto = {
  getRandomValues: function(arr) {
    try {
      const nodeCrypto = require('crypto');
      return nodeCrypto.randomFillSync(arr);
    } catch (error) {
      for (let i = 0; i < arr.length; i++) {
        arr[i] = Math.floor(Math.random() * 256);
      }
      return arr;
    }
  },
  randomUUID: function() {
    try {
      const nodeCrypto = require('crypto');
      return nodeCrypto.randomUUID();
    } catch (error) {
      // Fallback UUID v4 generator
      return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
      });
    }
  },
  subtle: {},
};

// Set up other essential window/global objects
global.console = console;
global.setTimeout = setTimeout;
global.clearTimeout = clearTimeout;
global.setInterval = setInterval;
global.clearInterval = clearInterval;
global.setImmediate = setImmediate;
global.clearImmediate = clearImmediate;

// Initialize document as basic object (jsdom will replace this)
if (!global.document) {
  global.document = {
    createElement: function() { return {}; },
    getElementById: function() { return null; },
    querySelector: function() { return null; },
    querySelectorAll: function() { return []; },
    addEventListener: function() {},
    removeEventListener: function() {},
  };
}

// Initialize history
global.history = {
  length: 1,
  scrollRestoration: 'auto',
  state: null,
  back: function() {},
  forward: function() {},
  go: function() {},
  pushState: function() {},
  replaceState: function() {},
};

// Initialize screen
global.screen = {
  width: 1024,
  height: 768,
  availWidth: 1024,
  availHeight: 768,
  colorDepth: 24,
  pixelDepth: 24,
  orientation: {
    angle: 0,
    type: 'landscape-primary',
  },
};

// Make sure window has all the same properties
Object.assign(global.window, {
  navigator: global.navigator,
  location: global.location,
  performance: global.performance,
  crypto: global.crypto,
  console: global.console,
  document: global.document,
  history: global.history,
  screen: global.screen,
  setTimeout: global.setTimeout,
  clearTimeout: global.clearTimeout,
  setInterval: global.setInterval,
  clearInterval: global.clearInterval,
  setImmediate: global.setImmediate,
  clearImmediate: global.clearImmediate,
});

console.log('Global objects initialized for jest-expo');