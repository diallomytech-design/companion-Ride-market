import './src/earlySetup';
import { registerRootComponent } from 'expo';
import App from './src/App';

// IMPORTANT: apply the WHATWG URL polyfill AFTER the app module graph
// (@stripe/stripe-react-native etc.) has finished its module-init side effects.
// React Native's own core setup re-installs a stub `global.URL` (whose
// `.protocol` setter throws "URL.protocol is not implemented") via
// Object.defineProperty during those imports, which clobbers a polyfill applied
// at the very top of this file. supabase-js does `new URL(...).protocol = ...`
// in its client constructor, so it needs the real URL. Re-asserting the
// polyfill here (and via the explicit setupURLPolyfill() call) guarantees the
// working URL wins before supabase constructs its client at runtime.
import 'react-native-url-polyfill/auto';
import { setupURLPolyfill } from 'react-native-url-polyfill';

setupURLPolyfill();

registerRootComponent(App);
