// test-mocks/expo.js
module.exports = {
  Constants: {
    appOwnership: 'standalone',
    platform: { ios: {}, android: {} },
    expoVersion: '53.0.0',
    sessionId: 'test-session',
    linkingUri: 'exp://localhost:19000/',
    deviceId: 'test-device',
    installationId: 'test-installation',
    statusBarHeight: 20,
    deviceYearClass: 2021,
    getWebViewUserAgentAsync: jest.fn().mockResolvedValue('test-agent'),
  },
  isRunningInExpoGo: () => false,
  registerRootComponent: jest.fn(),
};