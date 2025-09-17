// test-mocks/expo-vector-icons.js
const React = require('react');
const { View } = require('react-native');

// simple no-op icon component
const Icon = (props) => React.createElement(View, props, props.children);

// Return Icon for any named export, e.g. Ionicons, MaterialIcons, AntDesign...
module.exports = new Proxy(
  {},
  {
    get: () => Icon,
  }
);
