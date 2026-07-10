import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/ThemeProvider';
import { useSessionStore } from '@/store/session.store';
import { ScreenContainer } from '@/components/ScreenContainer';
import { updateUserProfile } from '@companion/shared';

export function ProfileEditScreen({ navigation }: any) {
  const theme = useTheme();
  const { t } = useTranslation('profileEdit');
  const session = useSessionStore();
  const [loading, setLoading] = useState(false);
  const [firstName, setFirstName] = useState(session.firstName || '');
  const [lastName, setLastName] = useState(session.lastName || '');
  const [phone, setPhone] = useState(session.phone || '');

  const handleSave = async () => {
    if (!firstName || !lastName) {
      Alert.alert(t('alerts.errorTitle'), t('alerts.missingNameMessage'));
      return;
    }
    if (!session.userId) return;

    setLoading(true);
    try {
      const response = await updateUserProfile(session.userId, {
        first_name: firstName,
        last_name: lastName,
        phone: phone || null,
      });
      if (response.error) throw response.error;

      session.setSession({ firstName, lastName, phone: phone || null });
      Alert.alert(t('alerts.successTitle'), t('alerts.successMessage'));
      navigation.goBack();
    } catch (error: any) {
      Alert.alert(t('alerts.errorTitle'), error?.message || t('alerts.updateErrorFallback'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.contentContainer}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={[styles.backButton, { color: theme.colors.textPrimary }]}>
              {t('back')}
            </Text>
          </TouchableOpacity>
          <Text
            style={[
              styles.title,
              { color: theme.colors.textPrimary },
            ]}
          >
            {t('title')}
          </Text>
        </View>

        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}
        >
          <View style={styles.formGroup}>
            <Text
              style={[
                styles.label,
                { color: theme.colors.textPrimary },
              ]}
            >
              {t('firstName')}
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  borderColor: theme.colors.border,
                  color: theme.colors.textPrimary,
                  backgroundColor: theme.colors.surface,
                },
              ]}
              placeholder={t('firstNamePlaceholder')}
              placeholderTextColor={theme.colors.textHint}
              value={firstName}
              onChangeText={setFirstName}
              editable={!loading}
            />
          </View>

          <View style={styles.formGroup}>
            <Text
              style={[
                styles.label,
                { color: theme.colors.textPrimary },
              ]}
            >
              {t('lastName')}
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  borderColor: theme.colors.border,
                  color: theme.colors.textPrimary,
                  backgroundColor: theme.colors.surface,
                },
              ]}
              placeholder={t('lastNamePlaceholder')}
              placeholderTextColor={theme.colors.textHint}
              value={lastName}
              onChangeText={setLastName}
              editable={!loading}
            />
          </View>

          <View style={styles.formGroup}>
            <Text
              style={[
                styles.label,
                { color: theme.colors.textPrimary },
              ]}
            >
              {t('phone')}
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  borderColor: theme.colors.border,
                  color: theme.colors.textPrimary,
                  backgroundColor: theme.colors.surface,
                },
              ]}
              placeholder={t('phonePlaceholder')}
              placeholderTextColor={theme.colors.textHint}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              editable={!loading}
            />
          </View>
        </View>

        <TouchableOpacity
          style={[
            styles.saveButton,
            { backgroundColor: theme.colors.lime },
            loading && styles.disabled,
          ]}
          onPress={handleSave}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#1F1F1F" />
          ) : (
            <Text
              style={[
                styles.saveButtonText,
                { color: '#1F1F1F' },
              ]}
            >
              {t('saveChanges')}
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  contentContainer: {
    padding: 24,
    paddingBottom: 20,
  },
  header: {
    marginBottom: 32,
  },
  backButton: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
  },
  card: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 20,
    marginBottom: 24,
  },
  formGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  saveButton: {
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  disabled: {
    opacity: 0.7,
  },
});
