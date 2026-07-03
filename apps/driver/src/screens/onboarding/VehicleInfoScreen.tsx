import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  ScrollView,
  Image,
  Alert,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useTheme } from '../../theme/ThemeProvider';
import { useSessionStore } from '../../store/session.store';
import { createDriverProfile, uploadProfilePicture } from '@companion/shared';

const vehicleTypes = ['sedan', 'suv', 'van', 'truck', 'hybrid', 'electric'];

export function VehicleInfoScreen({ navigation }: any) {
  const theme = useTheme();
  const userId = useSessionStore((s) => s.userId);
  const setSession = useSessionStore((s) => s.setSession);

  const [vehicleType, setVehicleType] = useState('');
  const [licensePlate, setLicensePlate] = useState('');
  const [carImageUri, setCarImageUri] = useState<string | null>(null);
  const [yearsActive, setYearsActive] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const pickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Needed', 'We need access to your photos to upload your vehicle image.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.cancelled && result.assets?.[0]) {
        setCarImageUri(result.assets[0].uri);
      }
    } catch (err) {
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const handleSubmit = async () => {
    if (!vehicleType || !licensePlate.trim() || !yearsActive.trim()) {
      setError('Please fill in all required fields');
      return;
    }

    if (!carImageUri) {
      setError('Please select a vehicle photo');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      if (!userId) throw new Error('User not authenticated');

      let carImageUrl: string | null = null;

      // Upload car image if selected
      if (carImageUri) {
        const result = await uploadProfilePicture(userId, carImageUri);
        if (result.error) throw result.error;
        carImageUrl = result.data || null;
      }

      // Create driver profile
      const response = await createDriverProfile(userId, {
        vehicle_type: vehicleType,
        license_plate: licensePlate.toUpperCase(),
        car_image_url: carImageUrl,
        years_active: parseInt(yearsActive, 10),
      });

      if (response.error) throw response.error;
      if (!response.data) throw new Error('Failed to create driver profile');

      // Update session with driver info
      setSession({
        driverId: response.data.id,
        verificationStatus: 'documents_pending',
      });

      // Navigate to document upload
      navigation.getParent().navigate('VerificationGate', {
        screen: 'DocumentUpload',
      });
    } catch (err: any) {
      setError(err?.message || 'Failed to create profile. Please try again.');
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.colors.textPrimary }]}>Vehicle Information</Text>
          <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
            Tell us about your vehicle
          </Text>
        </View>

        {error ? (
          <View style={[styles.errorBox, { backgroundColor: theme.colors.error + '20' }]}>
            <Text style={[styles.errorText, { color: theme.colors.error }]}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.formContainer}>
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: theme.colors.textPrimary }]}>Vehicle Type</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.vehicleTypeScroll}
            >
              <View style={styles.typeButtonsRow}>
                {vehicleTypes.map((type) => (
                  <TouchableOpacity
                    key={type}
                    onPress={() => setVehicleType(type)}
                    style={[
                      styles.typeButton,
                      {
                        backgroundColor:
                          vehicleType === type ? theme.colors.lime : theme.colors.surface,
                        borderColor:
                          vehicleType === type ? theme.colors.lime : theme.colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.typeButtonText,
                        {
                          color: vehicleType === type ? '#1F1F1F' : theme.colors.textPrimary,
                        },
                      ]}
                    >
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: theme.colors.textPrimary }]}>License Plate</Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                  color: theme.colors.textPrimary,
                },
              ]}
              placeholder="ABC 1234"
              placeholderTextColor={theme.colors.textSecondary}
              value={licensePlate}
              onChangeText={(text) => setLicensePlate(text.toUpperCase())}
              editable={!isLoading}
              autoCapitalize="characters"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: theme.colors.textPrimary }]}>Years Driving</Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                  color: theme.colors.textPrimary,
                },
              ]}
              placeholder="0"
              placeholderTextColor={theme.colors.textSecondary}
              value={yearsActive}
              onChangeText={setYearsActive}
              keyboardType="number-pad"
              editable={!isLoading}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: theme.colors.textPrimary }]}>Vehicle Photo</Text>
            <TouchableOpacity
              onPress={pickImage}
              disabled={isLoading}
              style={[
                styles.imagePickerButton,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                },
              ]}
            >
              {carImageUri ? (
                <Image source={{ uri: carImageUri }} style={styles.selectedImage} />
              ) : (
                <View style={styles.placeholderContent}>
                  <Text style={[styles.placeholderText, { color: theme.colors.textSecondary }]}>
                    📷 Add vehicle photo
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={handleSubmit}
            disabled={isLoading}
            style={[
              styles.button,
              {
                backgroundColor: isLoading ? theme.colors.lime + '80' : theme.colors.lime,
              },
            ]}
          >
            {isLoading ? (
              <ActivityIndicator color="#1F1F1F" />
            ) : (
              <Text style={[styles.buttonText, { color: '#1F1F1F' }]}>Continue to Documents</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  header: {
    marginBottom: 30,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  errorBox: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 24,
  },
  errorText: {
    fontSize: 14,
    fontWeight: '500',
  },
  formContainer: {
    marginBottom: 30,
    gap: 20,
  },
  inputGroup: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
  },
  vehicleTypeScroll: {
    marginHorizontal: -20,
    paddingHorizontal: 20,
  },
  typeButtonsRow: {
    flexDirection: 'row',
    gap: 12,
    paddingRight: 20,
  },
  typeButton: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  typeButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  input: {
    height: 56,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 16,
    fontSize: 16,
  },
  imagePickerButton: {
    height: 200,
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  selectedImage: {
    width: '100%',
    height: '100%',
    borderRadius: 10,
  },
  placeholderContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    fontSize: 16,
    fontWeight: '500',
  },
  button: {
    height: 56,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
