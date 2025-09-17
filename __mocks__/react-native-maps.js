
const React = require('react');
const { View } = require('react-native');

const MapView = React.forwardRef((props, ref) =>
  React.createElement(View, { ...props, ref }, props.children)
);

const Marker = React.forwardRef((props, ref) =>
  React.createElement(View, { ...props, ref, testID: props.testID || 'Marker' }, props.children)
);

const Callout = React.forwardRef((props, ref) =>
  React.createElement(View, { ...props, ref, testID: props.testID || 'Callout' }, props.children)
);

const Polyline = (props) => React.createElement(View, props, props.children);
const Polygon  = (props) => React.createElement(View, props, props.children);
const Circle   = (props) => React.createElement(View, props, props.children);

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

// Support both default and named imports
module.exports = Object.assign(MapView, {
  default: MapView,
  Marker,
  Callout,
  Polyline,
  Polygon,
  Circle,
  AnimatedRegion,
  PROVIDER_GOOGLE,
});
