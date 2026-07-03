import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import * as SecureStore from 'expo-secure-store';
import { WelcomeScreen } from '../screens/auth/WelcomeScreen';
import { SignInScreen } from '../screens/auth/SignInScreen';
import { SignUpScreen } from '../screens/auth/SignUpScreen';

const Stack = createNativeStackNavigator();

export function AuthStack() {
  const [initialRoute, setInitialRoute] = React.useState<'Welcome' | 'SignIn'>('Welcome');
  const [isReady, setIsReady] = React.useState(false);

  React.useEffect(() => {
    (async () => {
      try {
        const email = await SecureStore.getItemAsync('companion_driver_email');
        if (email) {
          setInitialRoute('SignIn');
        }
      } catch (error) {
        console.error('Failed to check for previous credentials:', error);
      } finally {
        setIsReady(true);
      }
    })();
  }, []);

  if (!isReady) {
    return null;
  }

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
      initialRouteName={initialRoute}
    >
      <Stack.Screen name="Welcome" component={WelcomeScreen} />
      <Stack.Screen name="SignIn" component={SignInScreen} />
      <Stack.Screen name="SignUp" component={SignUpScreen} />
    </Stack.Navigator>
  );
}
