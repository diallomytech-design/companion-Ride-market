import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { DocumentUploadScreen } from '../screens/verification/DocumentUploadScreen';
import { PendingReviewScreen } from '../screens/verification/PendingReviewScreen';
import { RejectedScreen } from '../screens/verification/RejectedScreen';

const Stack = createNativeStackNavigator();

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
