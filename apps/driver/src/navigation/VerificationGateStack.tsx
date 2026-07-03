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

const DocumentUploadScreen = () => <PlaceholderScreen name="Document Upload" />;
const PendingReviewScreen = () => <PlaceholderScreen name="Pending Review" />;
const RejectedScreen = () => <PlaceholderScreen name="Rejected Documents" />;

export function VerificationGateStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
      initialRouteName="DocumentUpload"
    >
      <Stack.Screen name="DocumentUpload" component={DocumentUploadScreen} />
      <Stack.Screen name="PendingReview" component={PendingReviewScreen} />
      <Stack.Screen name="Rejected" component={RejectedScreen} />
    </Stack.Navigator>
  );
}
