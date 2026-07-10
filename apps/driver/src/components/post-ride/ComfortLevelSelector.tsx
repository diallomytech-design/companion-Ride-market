import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../theme/ThemeProvider';

const OPTIONS = ['economy', 'comfort', 'premium'] as const;
export type ComfortLevel = (typeof OPTIONS)[number];

interface ComfortLevelSelectorProps {
  value: ComfortLevel;
  onChange: (value: ComfortLevel) => void;
}

export function ComfortLevelSelector({ value, onChange }: ComfortLevelSelectorProps) {
  const theme = useTheme();
  const { t } = useTranslation('postRide');

  return (
    <View style={[styles.row, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
      {OPTIONS.map((option) => {
        const selected = option === value;
        return (
          <TouchableOpacity
            key={option}
            onPress={() => onChange(option)}
            style={[
              styles.option,
              selected && { backgroundColor: theme.colors.lime },
            ]}
          >
            <Text
              style={[
                styles.optionText,
                { color: selected ? '#1F1F1F' : theme.colors.textSecondary },
              ]}
            >
              {t(`comfortLevel.${option}`)}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 4,
  },
  option: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 9,
    alignItems: 'center',
  },
  optionText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
