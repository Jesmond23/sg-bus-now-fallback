
const React = require('react');
const { View } = require('react-native');

const initialWindowMetrics = {
  frame: { x: 0, y: 0, width: 375, height: 812 },
  insets: { top: 0, bottom: 0, left: 0, right: 0 },
};

// Components
const SafeAreaProvider = React.forwardRef((props, ref) =>
  React.createElement(View, { ...props, ref }, props.children)
);
const SafeAreaView = SafeAreaProvider;

// Contexts expected by react-navigation / elements
const SafeAreaInsetsContext = React.createContext(initialWindowMetrics.insets);
const SafeAreaFrameContext  = React.createContext(initialWindowMetrics.frame);

// Some packages still look for  legacy names:
const SafeAreaContext = SafeAreaInsetsContext;               // alias
const SafeAreaConsumer = SafeAreaInsetsContext.Consumer;     // alias

// Hooks
const useSafeAreaInsets = () => initialWindowMetrics.insets;
const useSafeAreaFrame  = () => initialWindowMetrics.frame;

module.exports = {
  SafeAreaProvider,
  SafeAreaView,
  // contexts
  SafeAreaInsetsContext,
  SafeAreaFrameContext,
  // legacy/aliases
  SafeAreaContext,
  SafeAreaConsumer,
  // hooks + metrics
  useSafeAreaInsets,
  useSafeAreaFrame,
  initialWindowMetrics,
};
