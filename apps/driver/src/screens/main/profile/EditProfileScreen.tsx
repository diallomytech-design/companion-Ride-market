import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../theme/ThemeProvider';
import { useSessionStore } from '../../../store/session.store';
import { updateUserProfile, updateDriverVehicleInfo, getDriverProfile } from '@companion/shared';

const VEHICLE_TYPES = ['sedan', 'suv', 'van', 'truck', 'hybrid', 'electric'];

export function EditProfileScreen({ navigation }: any) {
  const theme = useTheme();
  const { t } = useTranslation('editProfile');
  const userId = useSessionStore((s) => s.userId);
  const driverId = useSessionStore((s) => s.driverId);
  const sessionFirstName = useSessionStore((s) => s.firstName);
  const sessionLastName = useSessionStore((s) => s.lastName);
  const sessionPhone = useSessionStore((s) => s.phone);
  const setSession = useSessionStore((s) => s.setSession);

  const [firstName, setFirstName] = useState(sessionFirstName || '');
  const [lastName, setLastName] = useState(sessionLastName || '');
  const [phone, setPhone] = useState(sessionPhone || '');
  const [vehicleType, setVehicleType] = useState('');
  const [licensePlate, setLicensePlate] = useState('');
  const [yearsActive, setYearsActive] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadVehicle = async () => {
      if (!driverId) return;
      try {
        const response = await getDriverProfile(driverId);
        if (response.data) {
          setVehicleType(response.data.vehicle_type);
          setLicensePlate(response.data.license_plate);
          setYearsActive(`${response.data.years_active}`);
        }
      } catch (err) {
        console.error('Failed to load vehicle info:', err);
      } finally {
        setIsLoading(false);
      }
    };
    loadVehicle();
  }, [driverId]);

  const handleSave = async () => {
    if (!firstName.trim() || !lastName.trim()) {
      setError(t('errorMissingName'));
      return;
    }
    const years = parseInt(yearsActive, 10);
    if (!licensePlate.trim() || isNaN(years) || years < 0) {
      setError(t('errorInvalidVehicleInfo'));
      return;
    }

    setIsSaving(true);
    setError('');

    try {
      if (!userId || !driverId) throw new Error(t('errorMissingSession'));

      const [userResponse, driverResponse] = await Promise.all([
        updateUserProfile(userId, {
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          phone: phone.trim() || null,
        }),
        updateDriverVehicleInfo(driverId, {
          vehicle_type: vehicleType,
          license_plate: licensePlate.trim().toUpperCase(),
          years_active: years,
        }),
      ]);

      if (userResponse.error) throw userResponse.error;
      if (driverResponse.error) throw driverResponse.error;

      setSession({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim() || null,
      });

      Alert.alert(t('successTitle'), t('successMessage'));
      navigation.goBack();
    } catch (err: any) {
      setError(err?.message || t('errorSaveFallback'));
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <View style={[styles.container, styles.centered, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.lime} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {error ? (
          <View style={[styles.errorBox, { backgroundColor: theme.colors.error + '20' }]}>
            <Text style={[styles.errorText, { color: theme.colors.error }]}>{error}</Text>
          </View>
        ) : null}

        <Text style={[styles.sectionLabel, { color: theme.colors.textPrimary }]}>{t('personalInfo')}</Text>

        <View style={styles.rowContainer}>
          <View style={[styles.inputGroup, styles.flex]}>
            <Text style={[styles.label, { color: theme.colors.textSecondary }]}>{t('firstName')}</Text>
            <TextInput
              style={[
                styles.input,
                { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, color: theme.colors.textPrimary },
              ]}
              value={firstName}
              onChangeText={setFirstName}
              editable={!isSaving}
            />
          </View>
          <View style={[styles.inputGroup, styles.flex]}>
            <Text style={[styles.label, { color: theme.colors.textSecondary }]}>{t('lastName')}</Text>
            <TextInput
              style={[
                styles.input,
                { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, color: theme.colors.textPrimary },
              ]}
              value={lastName}
              onChangeText={setLastName}
              editable={!isSaving}
            />
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: theme.colors.textSecondary }]}>{t('phone')}</Text>
          <TextInput
            style={[
              styles.input,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, color: theme.colors.textPrimary },
            ]}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            editable={!isSaving}
          />
        </View>

        <Text style={[styles.sectionLabel, styles.sectionSpacing, { color: theme.colors.textPrimary }]}>
          {t('vehicle')}
        </Text>

        <View style={styles.chipsRow}>
          {VEHICLE_TYPES.map((type) => {
            const selected = type === vehicleType;
            return (
              <TouchableOpacity
                key={type}
                onPress={() => setVehicleType(type)}
                disabled={isSaving}
                style={[
                  styles.chip,
                  {
                    backgroundColor: selected ? theme.colors.lime : theme.colors.surface,
                    borderColor: selected ? theme.colors.lime : theme.colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: selected ? '#1F1F1F' : theme.colors.textSecondary },
                  ]}
                >
                  {t(`vehicleTypes.${type}`)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.rowContainer}>
          <View style={[styles.inputGroup, styles.flex]}>
            <Text style={[styles.label, { color: theme.colors.textSecondary }]}>{t('licensePlate')}</Text>
            <TextInput
              style={[
                styles.input,
                { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, color: theme.colors.textPrimary },
              ]}
              value={licensePlate}
              onChangeText={setLicensePlate}
              autoCapitalize="characters"
              editable={!isSaving}
            />
          </View>
          <View style={[styles.inputGroup, styles.flex]}>
            <Text style={[styles.label, { color: theme.colors.textSecondary }]}>{t('yearsDriving')}</Text>
            <TextInput
              style={[
                styles.input,
                { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, color: theme.colors.textPrimary },
              ]}
              value={yearsActive}
              onChangeText={setYearsActive}
              keyboardType="number-pad"
              editable={!isSaving}
            />
          </View>
        </View>

        <TouchableOpacity
          onPress={handleSave}
          disabled={isSaving}
          style={[
            styles.button,
            { backgroundColor: isSaving ? theme.colors.lime + '80' : theme.colors.lime },
          ]}
        >
          {isSaving ? (
            <ActivityIndicator color="#1F1F1F" />
          ) : (
            <Text style={styles.buttonText}>{t('saveChanges')}</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
  },
  errorBox: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 20,
  },
  errorText: {
    fontSize: 14,
    fontWeight: '500',
  },
  sectionLabel: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 12,
  },
  sectionSpacing: {
    marginTop: 24,
  },
  rowContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  flex: {
    flex: 1,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    height: 52,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 16,
    fontSize: 15,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  button: {
    height: 56,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F1F1F',
  },
});
