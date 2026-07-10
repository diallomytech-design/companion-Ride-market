import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { searchSupportedCities, type SupportedCity } from '@companion/shared';

interface CityAutocompleteInputProps {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  icon?: string;
  iconColor?: string;
  editable?: boolean;
}

export function CityAutocompleteInput({
  value,
  onChangeText,
  placeholder,
  icon = '📍',
  iconColor,
  editable = true,
}: CityAutocompleteInputProps) {
  const theme = useTheme();
  // Deliberately not cleared on TextInput's onBlur - mirrors the driver
  // app's RouteCard.tsx: a timer-based blur race can unmount the suggestion
  // list mid-tap, before the item's onPress fires, silently swallowing the
  // selection. Only an explicit selection closes the list.
  const [isFocused, setIsFocused] = useState(false);
  const suggestions = isFocused ? searchSupportedCities(value) : [];

  const handleSelect = (city: SupportedCity) => {
    onChangeText(`${city.city}, ${city.state}`);
    setIsFocused(false);
  };

  return (
    <View>
      <View style={styles.inputRow}>
        <Text style={[styles.icon, { color: iconColor ?? theme.colors.lime }]}>{icon}</Text>
        <TextInput
          style={[styles.input, { color: theme.colors.textPrimary }]}
          placeholder={placeholder}
          placeholderTextColor={theme.colors.textHint}
          value={value}
          onChangeText={onChangeText}
          onFocus={() => setIsFocused(true)}
          editable={editable}
        />
      </View>
      {suggestions.length > 0 && (
        <View
          style={[
            styles.suggestionBox,
            { backgroundColor: theme.colors.surfaceElevated, borderColor: theme.colors.border },
          ]}
        >
          {suggestions.map((s, index) => (
            <TouchableOpacity
              key={`${s.city}-${s.state}`}
              onPress={() => handleSelect(s)}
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
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  icon: {
    fontSize: 18,
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    paddingVertical: 8,
  },
  suggestionBox: {
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 8,
    marginBottom: 4,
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
