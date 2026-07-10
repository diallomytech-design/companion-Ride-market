import { LogBox } from 'react-native';

// Imported first in index.js, before the React tree mounts.
// "No callback found with cbID … app_state" is a benign React Native dev-client
// startup race — an AppState callback resolving after the JS bundle (re)loads.
// It has zero effect on the app and does not exist in release builds.
LogBox.ignoreLogs(['No callback found with cbID']);
