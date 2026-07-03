import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { VehicleInfoScreen } from '../screens/onboarding/VehicleInfoScreen';

const Stack = createNativeStackNavigator();

export function OnboardingStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
      initialRouteName="VehicleInfo"
    >
      <Stack.Screen name="VehicleInfo" component={VehicleInfoScreen} />
    </Stack.Navigator>
  );
}
