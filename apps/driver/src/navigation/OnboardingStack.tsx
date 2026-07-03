import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

const Stack = createNativeStackNavigator();

const PlaceholderScreen = ({ name }: { name: string }) => {
  const { View, Text } = require('react-native');
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#1F1F1F' }}>
      <Text style={{ color: '#FFFFFF', fontSize: 18 }}>{name} (Placeholder)</Text>
    </View>
  );
};

const VehicleInfoScreen = () => <PlaceholderScreen name="Vehicle Info" />;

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
