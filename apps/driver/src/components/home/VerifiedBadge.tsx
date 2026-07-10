import React from 'react';
import { View, Text, StyleSheet, StyleProp, ViewStyle, TextStyle } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';

export interface VerifiedBadgeProps {
  label: string;
  dark?: boolean;
  small?: boolean;
}

export function VerifiedBadge({ label, dark = false, small = false }: VerifiedBadgeProps) {
  const theme = useTheme();

  const containerStyle: StyleProp<ViewStyle> = [
    styles.base,
    {
      borderRadius: theme.radius.max,
      paddingHorizontal: small ? 6 : 9,
      paddingVertical: small ? 2 : 4,
      backgroundColor: dark ? 'rgba(255,255,255,0.15)' : theme.colors.lime + '20',
    },
  ];

  const textStyle: StyleProp<TextStyle> = [
    styles.text,
    {
      fontSize: small ? 10 : 12,
      color: dark ? '#FFFFFF' : theme.colors.lime,
    },
  ];

  return (
    <View style={containerStyle}>
      <Text style={textStyle} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignSelf: 'flex-start',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontWeight: '600',
  },
});
