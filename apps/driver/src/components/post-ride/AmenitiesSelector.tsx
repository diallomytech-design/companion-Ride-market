import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AMENITY_OPTIONS } from '@companion/shared';
import { useTheme } from '../../theme/ThemeProvider';

interface AmenitiesSelectorProps {
  selected: string[];
  onToggle: (amenity: string) => void;
}

export function AmenitiesSelector({ selected, onToggle }: AmenitiesSelectorProps) {
  const theme = useTheme();
  const { t } = useTranslation();

  return (
    <View style={styles.wrap}>
      {AMENITY_OPTIONS.map((amenity) => {
        const isSelected = selected.includes(amenity.code);
        return (
          <TouchableOpacity
            key={amenity.code}
            onPress={() => onToggle(amenity.code)}
            style={[
              styles.chip,
              {
                backgroundColor: isSelected ? theme.colors.lime + '20' : theme.colors.surface,
                borderColor: isSelected ? theme.colors.lime : theme.colors.border,
              },
            ]}
          >
            <Text
              style={[
                styles.chipText,
                { color: isSelected ? theme.colors.lime : theme.colors.textSecondary },
              ]}
            >
              {t(amenity.i18nKey, { ns: 'shared' })}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
