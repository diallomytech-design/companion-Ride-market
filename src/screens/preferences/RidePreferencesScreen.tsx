import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { ScreenContainer } from '@/components/ScreenContainer';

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

export function RidePreferencesScreen({ navigation, route }: any) {
  const theme = useTheme();
  const initialPrefs = route.params?.preferences || defaultPreferences;
  const [preferences, setPreferences] = useState<RidePreferences>(initialPrefs);
  const [savedMessage, setSavedMessage] = useState(false);

  const handleSavePreferences = () => {
    setSavedMessage(true);
    setTimeout(() => setSavedMessage(false), 2000);
    Alert.alert('✓ Preferences Saved', 'Your ride preferences have been updated.');
  };

  const handleResetToDefault = () => {
    Alert.alert(
      'Reset Preferences',
      'Are you sure you want to reset to default preferences?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          onPress: () => {
            setPreferences(defaultPreferences);
            Alert.alert('Reset Complete', 'Preferences have been reset to defaults.');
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
            <Text style={[styles.backButtonText, { color: theme.colors.lime }]}>← Back</Text>
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.colors.textPrimary }]}>
            Ride Preferences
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
            Personalize your ride experience. Drivers will see your preferences and match their style.
          </Text>
        </View>

        {/* Music Preference */}
        <PreferenceSection
          icon="🎵"
          title="Music Preference"
          description="Control the vibe of your ride"
        >
          <View style={styles.optionsGrid}>
            <OptionButton
              label="Off"
              isSelected={preferences.musicPreference === 'off'}
              onPress={() => setPreferences({ ...preferences, musicPreference: 'off' })}
            />
            <OptionButton
              label="Soft"
              isSelected={preferences.musicPreference === 'soft'}
              onPress={() => setPreferences({ ...preferences, musicPreference: 'soft' })}
            />
            <OptionButton
              label="Normal"
              isSelected={preferences.musicPreference === 'normal'}
              onPress={() => setPreferences({ ...preferences, musicPreference: 'normal' })}
            />
            <OptionButton
              label="Loud"
              isSelected={preferences.musicPreference === 'loud'}
              onPress={() => setPreferences({ ...preferences, musicPreference: 'loud' })}
            />
          </View>
        </PreferenceSection>

        {/* Temperature Preference */}
        <PreferenceSection
          icon="🌡️"
          title="Temperature"
          description="Set your comfort level"
        >
          <View style={styles.optionsRow}>
            <OptionButton
              label="❄️ Cold"
              isSelected={preferences.temperaturePreference === 'cold'}
              onPress={() =>
                setPreferences({ ...preferences, temperaturePreference: 'cold' })
              }
            />
            <OptionButton
              label="😊 Normal"
              isSelected={preferences.temperaturePreference === 'normal'}
              onPress={() =>
                setPreferences({ ...preferences, temperaturePreference: 'normal' })
              }
            />
            <OptionButton
              label="🔥 Warm"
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
          title="Conversation Level"
          description="How chatty do you want your driver?"
        >
          <View style={styles.optionsGrid}>
            <OptionButton
              label="Quiet"
              isSelected={preferences.conversationLevel === 'quiet'}
              onPress={() =>
                setPreferences({ ...preferences, conversationLevel: 'quiet' })
              }
            />
            <OptionButton
              label="Normal"
              isSelected={preferences.conversationLevel === 'normal'}
              onPress={() =>
                setPreferences({ ...preferences, conversationLevel: 'normal' })
              }
            />
            <OptionButton
              label="Chatty"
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
          title="Window"
          description="Fresh air preference"
        >
          <View style={styles.optionsGrid}>
            <OptionButton
              label="Closed"
              isSelected={preferences.windowPreference === 'closed'}
              onPress={() =>
                setPreferences({ ...preferences, windowPreference: 'closed' })
              }
            />
            <OptionButton
              label="Slightly Open"
              isSelected={preferences.windowPreference === 'slightly_open'}
              onPress={() =>
                setPreferences({ ...preferences, windowPreference: 'slightly_open' })
              }
            />
            <OptionButton
              label="Open"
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
          title="Route Preference"
          description="How do you like to travel?"
        >
          <View style={styles.optionsRow}>
            <OptionButton
              label="⚡ Fastest"
              isSelected={preferences.routePreference === 'fastest'}
              onPress={() => setPreferences({ ...preferences, routePreference: 'fastest' })}
            />
            <OptionButton
              label="🌳 Scenic"
              isSelected={preferences.routePreference === 'scenic'}
              onPress={() => setPreferences({ ...preferences, routePreference: 'scenic' })}
            />
          </View>
        </PreferenceSection>

        {/* Smoking Policy */}
        <PreferenceSection
          icon="🚭"
          title="Smoking Policy"
          description="Your preference about smoking"
        >
          <View style={styles.optionsGrid}>
            <OptionButton
              label="No Smoking"
              isSelected={preferences.smokingPolicy === 'no_smoking'}
              onPress={() =>
                setPreferences({ ...preferences, smokingPolicy: 'no_smoking' })
              }
            />
            <OptionButton
              label="OK Outside"
              isSelected={preferences.smokingPolicy === 'ok_if_outside'}
              onPress={() =>
                setPreferences({ ...preferences, smokingPolicy: 'ok_if_outside' })
              }
            />
            <OptionButton
              label="OK Anytime"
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
            label="Pet Friendly"
            description="I have or am comfortable with pets"
            value={preferences.petFriendly}
            onToggle={(value) => setPreferences({ ...preferences, petFriendly: value })}
          />

          <ToggleButton
            label="Food & Drinks"
            description="Drivers can offer snacks or drinks"
            value={preferences.foodAndDrinks}
            onToggle={(value) =>
              setPreferences({ ...preferences, foodAndDrinks: value })
            }
          />

          <ToggleButton
            label="Share Ride with Others"
            description="I'm comfortable sharing with other passengers"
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
              Reset to Default
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.button,
              {
                backgroundColor: theme.colors.lime,
              },
            ]}
            onPress={handleSavePreferences}
          >
            <Text style={[styles.buttonText, { color: '#1F1F1F' }]}>
              💾 Save Preferences
            </Text>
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
              ✓ Preferences saved successfully!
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
