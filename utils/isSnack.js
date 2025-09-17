export const isSnack = () => {
  return typeof navigator !== 'undefined' && navigator.product === 'ReactNative' && global.__expo && global.__expo.snack;
};