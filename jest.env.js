
const JsdomExport = require('jest-environment-jsdom');
const JsdomEnvironment = JsdomExport.default || JsdomExport;

class RNJsdomEnv extends JsdomEnvironment {
  constructor(config, context) {
    super(config, context);
    
    // At this point globals should already be set up properly
    console.log('Environment created, checking globals...');
    console.log('navigator exists:', typeof this.global.navigator === 'object' && this.global.navigator !== null);
    console.log('location exists:', typeof this.global.location === 'object' && this.global.location !== null);
    console.log('performance exists:', typeof this.global.performance === 'object' && this.global.performance !== null);
  }
}

module.exports = RNJsdomEnv;