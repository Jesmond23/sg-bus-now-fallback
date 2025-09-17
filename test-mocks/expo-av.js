
const React = require('react');
const { View } = require('react-native');

const passThrough = (props) => {
  const { source, isLooping, resizeMode, shouldPlay, onPlaybackStatusUpdate, ...rest } = props;
  return rest; // only forward "safe" props (style, testID, children, etc.)
};

const Video = React.forwardRef((props, ref) =>
  React.createElement(View, { ref, ...passThrough(props) }, props.children)
);
Video.displayName = 'MockVideo';

const Audio = {
  setAudioModeAsync: jest.fn(async () => {}),
  Sound: class {},
};

module.exports = { Video, Audio };
