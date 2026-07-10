import React, { useState } from 'react';
import { View, TextInput, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../theme/ThemeProvider';
import { searchSupportedCities, type SupportedCity } from '@companion/shared';

interface RouteCardProps {
  origin: string;
  destination: string;
  onOriginChange: (value: string) => void;
  onDestinationChange: (value: string) => void;
  onSwap: () => void;
  editable?: boolean;
}

type FocusedField = 'origin' | 'destination' | null;

export function RouteCard({
  origin,
  destination,
  onOriginChange,
  onDestinationChange,
  onSwap,
  editable = true,
}: RouteCardProps) {
  const theme = useTheme();
  const { t } = useTranslation('postRide');
  // Deliberately not cleared on TextInput onBlur: a timer-based blur race can
  // unmount the suggestion list mid-tap, before the item's onPress fires,
  // making selection silently fail. Focus moving to the other field (or an
  // explicit selection) is what closes the list instead.
  const [focusedField, setFocusedField] = useState<FocusedField>(null);

  const handleSelect = (field: FocusedField, suggestion: SupportedCity) => {
    const label = `${suggestion.city}, ${suggestion.state}`;
    if (field === 'origin') onOriginChange(label);
    if (field === 'destination') onDestinationChange(label);
    setFocusedField(null);
  };

  const originSuggestions = focusedField === 'origin' ? searchSupportedCities(origin) : [];
  const destinationSuggestions =
    focusedField === 'destination' ? searchSupportedCities(destination) : [];

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
      ]}
    >
      <View>
        <View style={styles.inputRow}>
          <Text style={[styles.pin, { color: theme.colors.lime }]}>📍</Text>
          <TextInput
            style={[styles.input, { color: theme.colors.textPrimary }]}
            placeholder={t('route.leavingFrom')}
            placeholderTextColor={theme.colors.textHint}
            value={origin}
            onChangeText={onOriginChange}
            onFocus={() => setFocusedField('origin')}
            editable={editable}
          />
        </View>
        {originSuggestions.length > 0 && (
          <SuggestionList
            suggestions={originSuggestions}
            onSelect={(s) => handleSelect('origin', s)}
          />
        )}
      </View>

      <View style={styles.dividerRow}>
        <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />
        <TouchableOpacity
          onPress={onSwap}
          disabled={!editable}
          style={[styles.swapButton, { backgroundColor: theme.colors.lime }]}
        >
          <Text style={styles.swapIcon}>⇅</Text>
        </TouchableOpacity>
        <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />
      </View>

      <View>
        <View style={styles.inputRow}>
          <Text style={[styles.pin, { color: theme.colors.error }]}>📍</Text>
          <TextInput
            style={[styles.input, { color: theme.colors.textPrimary }]}
            placeholder={t('route.goingTo')}
            placeholderTextColor={theme.colors.textHint}
            value={destination}
            onChangeText={onDestinationChange}
            onFocus={() => setFocusedField('destination')}
            editable={editable}
          />
        </View>
        {destinationSuggestions.length > 0 && (
          <SuggestionList
            suggestions={destinationSuggestions}
            onSelect={(s) => handleSelect('destination', s)}
          />
        )}
      </View>
    </View>
  );
}

function SuggestionList({
  suggestions,
  onSelect,
}: {
  suggestions: SupportedCity[];
  onSelect: (city: SupportedCity) => void;
}) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.suggestionBox,
        { backgroundColor: theme.colors.surfaceElevated, borderColor: theme.colors.border },
      ]}
    >
      {suggestions.map((s, index) => (
        <TouchableOpacity
          key={`${s.city}-${s.state}`}
          onPress={() => onSelect(s)}
          style={[
            styles.suggestionItem,
            index < suggestions.length - 1 && {
              borderBottomWidth: 1,
              borderBottomColor: theme.colors.border,
            },
          ]}
        >
          <Text style={[styles.suggestionCity, { color: theme.colors.textPrimary }]}>
            {s.city}
          </Text>
          <Text style={[styles.suggestionState, { color: theme.colors.textSecondary }]}>
            {s.state}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  pin: {
    fontSize: 18,
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  divider: {
    height: 1,
    flex: 1,
  },
  swapButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  swapIcon: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F1F1F',
  },
  suggestionBox: {
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
    overflow: 'hidden',
  },
  suggestionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  suggestionCity: {
    fontSize: 14,
    fontWeight: '600',
  },
  suggestionState: {
    fontSize: 12,
    fontWeight: '600',
  },
});
