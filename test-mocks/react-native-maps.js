// test-mocks/react-native-maps.js
const React = require('react');
const { View } = require('react-native');

const MapView = React.forwardRef((props, ref) =>
  React.createElement(View, { ...props, ref, testID: props.testID || 'MapView' }, props.children)
);

const Marker = React.forwardRef((props, ref) =>
  React.createElement(View, { ...props, ref, testID: props.testID || 'Marker' }, props.children)
);

const Callout = React.forwardRef((props, ref) =>
  React.createElement(View, { ...props, ref, testID: props.testID || 'Callout' }, props.children)
);

const Polyline = React.forwardRef((props, ref) =>
  React.createElement(View, { ...props, ref, testID: props.testID || 'Polyline' }, props.children)
);
const Polygon = React.forwardRef((props, ref) =>
  React.createElement(View, { ...props, ref, testID: props.testID || 'Polygon' }, props.children)
);
const Circle = React.forwardRef((props, ref) =>
  React.createElement(View, { ...props, ref, testID: props.testID || 'Circle' }, props.children)
);

const PROVIDER_GOOGLE = 'google';

class AnimatedRegion {
  constructor(v = {}) { this._value = v; }
  setValue = jest.fn();
  setOffset = jest.fn();
  flattenOffset = jest.fn();
  addListener = jest.fn(() => ({ remove: jest.fn() }));
  removeAllListeners = jest.fn();
  stopAnimation = jest.fn();
  timing = jest.fn(() => ({ start: jest.fn() }));
  spring = jest.fn(() => ({ start: jest.fn() }));
}

// Attach statics to the default export (MapView.Callout etc.)
MapView.Marker = Marker;
MapView.Callout = Callout;
MapView.Polyline = Polyline;
MapView.Polygon = Polygon;
MapView.Circle = Circle;
MapView.AnimatedRegion = AnimatedRegion;
MapView.PROVIDER_GOOGLE = PROVIDER_GOOGLE;

// Export both default and named (covers all import styles)
module.exports = {
  __esModule: true,
  default: MapView,
  Marker,
  Callout,
  Polyline,
  Polygon,
  Circle,
  AnimatedRegion,
  PROVIDER_GOOGLE,
};
