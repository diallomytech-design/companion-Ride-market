import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { useTheme } from '@/theme/ThemeProvider';

export interface AvatarProps {
  imageUri?: string | null;
  name?: string | null;
  size?: number;
  showBorder?: boolean;
}

function getInitials(name?: string | null): string {
  if (!name || !name.trim()) return '';
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';
  if (words.length === 1) return words[0].charAt(0).toUpperCase();
  return `${words[0].charAt(0)}${words[words.length - 1].charAt(0)}`.toUpperCase();
}

export function Avatar({ imageUri, name, size = 48, showBorder = false }: AvatarProps) {
  const theme = useTheme();
  const initials = getInitials(name);

  const circleStyle = [
    styles.circle,
    {
      width: size,
      height: size,
      borderRadius: size / 2,
      backgroundColor: theme.colors.lime + '20',
      borderWidth: showBorder ? 2 : 0,
      borderColor: theme.colors.lime,
    },
  ];

  return (
    <View style={circleStyle}>
      {imageUri ? (
        <Image
          source={{ uri: imageUri }}
          style={{ width: size, height: size, borderRadius: size / 2 }}
          contentFit="cover"
          transition={150}
        />
      ) : (
        <Text style={[styles.initialsText, { color: theme.colors.lime, fontSize: size * 0.4 }]}>
          {initials || '👤'}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  initialsText: {
    fontWeight: '700',
    textAlign: 'center',
  },
});
