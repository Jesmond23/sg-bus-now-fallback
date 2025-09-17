const React = require('react');
const { View } = require('react-native'); // resolves to RN Web via your mapper
module.exports = (props) => React.createElement(View, props, props.children);