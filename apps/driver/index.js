import { registerRootComponent } from 'expo';
import App from './app/index';

// Keep identical to apps/passenger/index.js: apply the WHATWG URL polyfill AFTER
// the app module graph loads, so it can't be clobbered by React Native's core
// URL stub. supabase-js needs a working `URL.protocol` setter.
import 'react-native-url-polyfill/auto';
import { setupURLPolyfill } from 'react-native-url-polyfill';

setupURLPolyfill();

registerRootComponent(App);
