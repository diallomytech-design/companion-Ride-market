import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/ThemeProvider';
import { useSessionStore } from '@/store/session.store';
import { ScreenContainer } from '@/components/ScreenContainer';
import { getRidePreferences, updateRidePreferences } from '@companion/shared';

interface RidePreferences {
  musicPreference: 'off' | 'soft' | 'normal' | 'loud';
  temperaturePreference: 'cold' | 'normal' | 'warm';
  conversationLevel: 'quiet' | 'normal' | 'chatty';
  windowPreference: 'closed' | 'slightly_open' | 'open';
  routePreference: 'fastest' | 'scenic';
  smokingPolicy: 'no_smoking' | 'ok_if_outside' | 'ok_anytime';
  petFriendly: boolean;
  foodAndDrinks: boolean;
  alongsideOtherPassengers: boolean;
}

const defaultPreferences: RidePreferences = {
  musicPreference: 'normal',
  temperaturePreference: 'normal',
  conversationLevel: 'normal',
  windowPreference: 'closed',
  routePreference: 'fastest',
  smokingPolicy: 'no_smoking',
  petFriendly: false,
  foodAndDrinks: true,
  alongsideOtherPassengers: true,
};

export function RidePreferencesScreen({ navigation }: any) {
  const theme = useTheme();
  const { t } = useTranslation('ridePreferences');
  const userId = useSessionStore((s) => s.userId);
  const [preferences, setPreferences] = useState<RidePreferences>(defaultPreferences);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState(false);

  useEffect(() => {
    const load = async () => {
      if (!userId) return;
      try {
        const response = await getRidePreferences(userId);
        if (response.data) {
          setPreferences({
            musicPreference: response.data.music_preference as RidePreferences['musicPreference'],
            temperaturePreference: response.data.temperature_preference as RidePreferences['temperaturePreference'],
            conversationLevel: response.data.conversation_level as RidePreferences['conversationLevel'],
            windowPreference: response.data.window_preference as RidePreferences['windowPreference'],
            routePreference: response.data.route_preference as RidePreferences['routePreference'],
            smokingPolicy: response.data.smoking_policy as RidePreferences['smokingPolicy'],
            petFriendly: response.data.pet_friendly,
            foodAndDrinks: response.data.food_and_drinks,
            alongsideOtherPassengers: response.data.alongside_other_passengers,
          });
        }
      } catch (err) {
        console.error('Failed to load ride preferences:', err);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, [userId]);

  const handleSavePreferences = async () => {
    if (!userId) return;
    setIsSaving(true);
    try {
      const response = await updateRidePreferences(userId, {
        music_preference: preferences.musicPreference,
        temperature_preference: preferences.temperaturePreference,
        conversation_level: preferences.conversationLevel,
        window_preference: preferences.windowPreference,
        route_preference: preferences.routePreference,
        smoking_policy: preferences.smokingPolicy,
        pet_friendly: preferences.petFriendly,
        food_and_drinks: preferences.foodAndDrinks,
        alongside_other_passengers: preferences.alongsideOtherPassengers,
      });
      if (response.error) throw response.error;
      setSavedMessage(true);
      setTimeout(() => setSavedMessage(false), 2000);
    } catch (err: any) {
      Alert.alert(t('errors.genericTitle'), err?.message || t('errors.saveFailed'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetToDefault = () => {
    Alert.alert(
      t('resetAlert.title'),
      t('resetAlert.message'),
      [
        { text: t('resetAlert.cancel'), style: 'cancel' },
        {
          text: t('resetAlert.reset'),
          onPress: () => {
            setPreferences(defaultPreferences);
            Alert.alert(t('resetCompleteAlert.title'), t('resetCompleteAlert.message'));
          },
        },
      ]
    );
  };

  const PreferenceSection = ({
    title,
    icon,
    description,
    children,
  }: {
    title: string;
    icon: string;
    description: string;
    children: React.ReactNode;
  }) => (
    <View style={[styles.section, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionIcon}>{icon}</Text>
        <View style={{ flex: 1 }}>
          <Text style={[styles.sectionTitle, { color: theme.colors.textPrimary }]}>
            {title}
          </Text>
          <Text style={[styles.sectionDescription, { color: theme.colors.textSecondary }]}>
            {description}
          </Text>
        </View>
      </View>
      <View style={styles.optionsContainer}>{children}</View>
    </View>
  );

  const OptionButton = ({
    label,
    isSelected,
    onPress,
  }: {
    label: string;
    isSelected: boolean;
    onPress: () => void;
  }) => (
    <TouchableOpacity
      style={[
        styles.optionButton,
        {
          backgroundColor: isSelected ? theme.colors.lime + '20' : theme.colors.background,
          borderColor: isSelected ? theme.colors.lime : theme.colors.border,
        },
      ]}
      onPress={onPress}
    >
      <Text
        style={[
          styles.optionButtonText,
          { color: isSelected ? theme.colors.lime : theme.colors.textPrimary },
        ]}
      >
        {isSelected ? '✓ ' : ''}{label}
      </Text>
    </TouchableOpacity>
  );

  const ToggleButton = ({
    label,
    description,
    value,
    onToggle,
  }: {
    label: string;
    description: string;
    value: boolean;
    onToggle: (newValue: boolean) => void;
  }) => (
    <TouchableOpacity
      style={[
        styles.toggleButton,
        {
          backgroundColor: value ? theme.colors.lime + '15' : theme.colors.background,
          borderColor: value ? theme.colors.lime : theme.colors.border,
        },
      ]}
      onPress={() => onToggle(!value)}
    >
      <View style={{ flex: 1 }}>
        <Text style={[styles.toggleLabel, { color: theme.colors.textPrimary }]}>
          {label}
        </Text>
        <Text style={[styles.toggleDescription, { color: theme.colors.textSecondary }]}>
          {description}
        </Text>
      </View>
      <View
        style={[
          styles.toggleSwitch,
          {
            backgroundColor: value ? theme.colors.lime : theme.colors.border,
          },
        ]}
      >
        <View
          style={[
            styles.toggleThumb,
            {
              transform: [{ translateX: value ? 20 : 0 }],
            },
          ]}
        />
      </View>
    </TouchableOpacity>
  );

  if (isLoading) {
    return (
      <ScreenContainer edges={['top', 'bottom']}>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={theme.colors.lime} />
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer edges={['top', 'bottom']}>
      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Text style={[styles.backButtonText, { color: theme.colors.lime }]}>{t('back')}</Text>
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.colors.textPrimary }]}>
            {t('title')}
          </Text>
          <View style={styles.spacer} />
        </View>

        {/* Info Banner */}
        <View
          style={[
            styles.infoBanner,
            {
              backgroundColor: theme.colors.lime + '10',
              borderColor: theme.colors.lime + '30',
            },
          ]}
        >
          <Text style={styles.infoIcon}>💡</Text>
          <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
            {t('infoBanner')}
          </Text>
        </View>

        {/* Music Preference */}
        <PreferenceSection
          icon="🎵"
          title={t('music.title')}
          description={t('music.desc')}
        >
          <View style={styles.optionsGrid}>
            <OptionButton
              label={t('music.off')}
              isSelected={preferences.musicPreference === 'off'}
              onPress={() => setPreferences({ ...preferences, musicPreference: 'off' })}
            />
            <OptionButton
              label={t('music.soft')}
              isSelected={preferences.musicPreference === 'soft'}
              onPress={() => setPreferences({ ...preferences, musicPreference: 'soft' })}
            />
            <OptionButton
              label={t('music.normal')}
              isSelected={preferences.musicPreference === 'normal'}
              onPress={() => setPreferences({ ...preferences, musicPreference: 'normal' })}
            />
            <OptionButton
              label={t('music.loud')}
              isSelected={preferences.musicPreference === 'loud'}
              onPress={() => setPreferences({ ...preferences, musicPreference: 'loud' })}
            />
          </View>
        </PreferenceSection>

        {/* Temperature Preference */}
        <PreferenceSection
          icon="🌡️"
          title={t('temperature.title')}
          description={t('temperature.desc')}
        >
          <View style={styles.optionsRow}>
            <OptionButton
              label={t('temperature.cold')}
              isSelected={preferences.temperaturePreference === 'cold'}
              onPress={() =>
                setPreferences({ ...preferences, temperaturePreference: 'cold' })
              }
            />
            <OptionButton
              label={t('temperature.normal')}
              isSelected={preferences.temperaturePreference === 'normal'}
              onPress={() =>
                setPreferences({ ...preferences, temperaturePreference: 'normal' })
              }
            />
            <OptionButton
              label={t('temperature.warm')}
              isSelected={preferences.temperaturePreference === 'warm'}
              onPress={() =>
                setPreferences({ ...preferences, temperaturePreference: 'warm' })
              }
            />
          </View>
        </PreferenceSection>

        {/* Conversation Level */}
        <PreferenceSection
          icon="💬"
          title={t('conversation.title')}
          description={t('conversation.desc')}
        >
          <View style={styles.optionsGrid}>
            <OptionButton
              label={t('conversation.quiet')}
              isSelected={preferences.conversationLevel === 'quiet'}
              onPress={() =>
                setPreferences({ ...preferences, conversationLevel: 'quiet' })
              }
            />
            <OptionButton
              label={t('conversation.normal')}
              isSelected={preferences.conversationLevel === 'normal'}
              onPress={() =>
                setPreferences({ ...preferences, conversationLevel: 'normal' })
              }
            />
            <OptionButton
              label={t('conversation.chatty')}
              isSelected={preferences.conversationLevel === 'chatty'}
              onPress={() =>
                setPreferences({ ...preferences, conversationLevel: 'chatty' })
              }
            />
          </View>
        </PreferenceSection>

        {/* Window Preference */}
        <PreferenceSection
          icon="🪟"
          title={t('window.title')}
          description={t('window.desc')}
        >
          <View style={styles.optionsGrid}>
            <OptionButton
              label={t('window.closed')}
              isSelected={preferences.windowPreference === 'closed'}
              onPress={() =>
                setPreferences({ ...preferences, windowPreference: 'closed' })
              }
            />
            <OptionButton
              label={t('window.slightlyOpen')}
              isSelected={preferences.windowPreference === 'slightly_open'}
              onPress={() =>
                setPreferences({ ...preferences, windowPreference: 'slightly_open' })
              }
            />
            <OptionButton
              label={t('window.open')}
              isSelected={preferences.windowPreference === 'open'}
              onPress={() =>
                setPreferences({ ...preferences, windowPreference: 'open' })
              }
            />
          </View>
        </PreferenceSection>

        {/* Route Preference */}
        <PreferenceSection
          icon="🗺️"
          title={t('route.title')}
          description={t('route.desc')}
        >
          <View style={styles.optionsRow}>
            <OptionButton
              label={t('route.fastest')}
              isSelected={preferences.routePreference === 'fastest'}
              onPress={() => setPreferences({ ...preferences, routePreference: 'fastest' })}
            />
            <OptionButton
              label={t('route.scenic')}
              isSelected={preferences.routePreference === 'scenic'}
              onPress={() => setPreferences({ ...preferences, routePreference: 'scenic' })}
            />
          </View>
        </PreferenceSection>

        {/* Smoking Policy */}
        <PreferenceSection
          icon="🚭"
          title={t('smoking.title')}
          description={t('smoking.desc')}
        >
          <View style={styles.optionsGrid}>
            <OptionButton
              label={t('smoking.noSmoking')}
              isSelected={preferences.smokingPolicy === 'no_smoking'}
              onPress={() =>
                setPreferences({ ...preferences, smokingPolicy: 'no_smoking' })
              }
            />
            <OptionButton
              label={t('smoking.okOutside')}
              isSelected={preferences.smokingPolicy === 'ok_if_outside'}
              onPress={() =>
                setPreferences({ ...preferences, smokingPolicy: 'ok_if_outside' })
              }
            />
            <OptionButton
              label={t('smoking.okAnytime')}
              isSelected={preferences.smokingPolicy === 'ok_anytime'}
              onPress={() =>
                setPreferences({ ...preferences, smokingPolicy: 'ok_anytime' })
              }
            />
          </View>
        </PreferenceSection>

        {/* Toggle Options */}
        <View style={styles.togglesSection}>
          <ToggleButton
            label={t('toggles.petFriendly.label')}
            description={t('toggles.petFriendly.desc')}
            value={preferences.petFriendly}
            onToggle={(value) => setPreferences({ ...preferences, petFriendly: value })}
          />

          <ToggleButton
            label={t('toggles.foodAndDrinks.label')}
            description={t('toggles.foodAndDrinks.desc')}
            value={preferences.foodAndDrinks}
            onToggle={(value) =>
              setPreferences({ ...preferences, foodAndDrinks: value })
            }
          />

          <ToggleButton
            label={t('toggles.shareRide.label')}
            description={t('toggles.shareRide.desc')}
            value={preferences.alongsideOtherPassengers}
            onToggle={(value) =>
              setPreferences({ ...preferences, alongsideOtherPassengers: value })
            }
          />
        </View>

        {/* Action Buttons */}
        <View style={styles.actionsContainer}>
          <TouchableOpacity
            style={[
              styles.button,
              {
                backgroundColor: theme.colors.border,
              },
            ]}
            onPress={handleResetToDefault}
          >
            <Text style={[styles.buttonText, { color: theme.colors.textSecondary }]}>
              {t('resetToDefault')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.button,
              {
                backgroundColor: theme.colors.lime,
                opacity: isSaving ? 0.6 : 1,
              },
            ]}
            onPress={handleSavePreferences}
            disabled={isSaving}
          >
            {isSaving ? (
              <ActivityIndicator size="small" color="#1F1F1F" />
            ) : (
              <Text style={[styles.buttonText, { color: '#1F1F1F' }]}>
                {t('savePreferences')}
              </Text>
            )}
          </TouchableOpacity>
        </View>

        {savedMessage && (
          <View
            style={[
              styles.successMessage,
              {
                backgroundColor: theme.colors.lime + '20',
                borderColor: theme.colors.lime,
              },
            ]}
          >
            <Text style={[styles.successText, { color: theme.colors.lime }]}>
              {t('savedSuccess')}
            </Text>
          </View>
        )}

        <View style={styles.spacer} />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backButton: {
    paddingHorizontal: 8,
  },
  backButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  spacer: {
    width: 40,
  },
  infoBanner: {
    flexDirection: 'row',
    marginHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    gap: 12,
    marginBottom: 16,
    alignItems: 'center',
  },
  infoIcon: {
    fontSize: 20,
  },
  infoText: {
    fontSize: 12,
    lineHeight: 16,
    flex: 1,
  },
  section: {
    marginHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 12,
  },
  sectionIcon: {
    fontSize: 28,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  sectionDescription: {
    fontSize: 12,
  },
  optionsContainer: {
    gap: 8,
  },
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  optionButton: {
    flex: 1,
    minWidth: '30%',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  optionButtonText: {
    fontSize: 12,
    fontWeight: '700',
  },
  togglesSection: {
    paddingHorizontal: 16,
    marginBottom: 16,
    gap: 12,
  },
  toggleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  toggleLabel: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 2,
  },
  toggleDescription: {
    fontSize: 11,
  },
  toggleSwitch: {
    width: 50,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  toggleThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'white',
  },
  actionsContainer: {
    paddingHorizontal: 16,
    marginBottom: 16,
    gap: 12,
  },
  button: {
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '700',
  },
  successMessage: {
    marginHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    padding: 12,
    alignItems: 'center',
    marginBottom: 16,
  },
  successText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
