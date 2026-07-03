import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { View, Text } from 'react-native';

const Stack = createNativeStackNavigator();

const PlaceholderScreen = ({ name }: { name: string }) => (
  <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#1F1F1F' }}>
    <Text style={{ color: '#FFFFFF', fontSize: 18 }}>{name} Screen</Text>
  </View>
);

const SignInScreen = () => <PlaceholderScreen name="SignIn" />;
const SignUpScreen = () => <PlaceholderScreen name="SignUp" />;
const WelcomeScreen = () => <PlaceholderScreen name="Welcome" />;

export function AuthStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
      initialRouteName="Welcome"
    >
      <Stack.Screen name="Welcome" component={WelcomeScreen} />
      <Stack.Screen name="SignIn" component={SignInScreen} />
      <Stack.Screen name="SignUp" component={SignUpScreen} />
    </Stack.Navigator>
  );
}
