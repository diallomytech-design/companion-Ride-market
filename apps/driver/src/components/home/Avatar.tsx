import { View, Text, TouchableOpacity, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { useTheme } from '../../theme/ThemeProvider';

export interface AvatarProps {
  imageUri?: string | null;
  name?: string | null;
  size?: number;
  showBorder?: boolean;
  showEditBadge?: boolean;
  onPress?: () => void;
}

function getInitials(name?: string | null): string {
  if (!name || !name.trim()) {
    return '';
  }

  const words = name.trim().split(/\s+/).filter(Boolean);

  if (words.length === 0) {
    return '';
  }

  if (words.length === 1) {
    return words[0].charAt(0).toUpperCase();
  }

  const first = words[0].charAt(0);
  const last = words[words.length - 1].charAt(0);

  return `${first}${last}`.toUpperCase();
}

export function Avatar({
  imageUri,
  name,
  size = 48,
  showBorder = false,
  showEditBadge = false,
  onPress,
}: AvatarProps) {
  const theme = useTheme();
  const initials = getInitials(name);

  const circleStyle: StyleProp<ViewStyle> = [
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

  const content = imageUri ? (
    <Image
      source={{ uri: imageUri }}
      style={{ width: size, height: size, borderRadius: size / 2 }}
      contentFit="cover"
      transition={150}
    />
  ) : (
    <Text
      style={[
        styles.initialsText,
        {
          color: theme.colors.lime,
          fontSize: size * 0.4,
          fontWeight: theme.typography.weights.semibold,
          fontFamily: theme.typography.fontFamily,
        },
      ]}
    >
      {initials || '👤'}
    </Text>
  );

  const badgeSize = Math.max(16, Math.round(size * 0.32));
  const badge = showEditBadge ? (
    <View
      style={[
        styles.editBadge,
        {
          width: badgeSize,
          height: badgeSize,
          borderRadius: badgeSize / 2,
          backgroundColor: theme.colors.lime,
          borderColor: theme.colors.background,
        },
      ]}
    >
      <Text style={{ fontSize: badgeSize * 0.55 }}>📷</Text>
    </View>
  ) : null;

  const inner = (
    <>
      <View style={circleStyle}>{content}</View>
      {badge}
    </>
  );

  if (onPress) {
    return (
      <TouchableOpacity activeOpacity={0.8} onPress={onPress} style={styles.wrapper}>
        {inner}
      </TouchableOpacity>
    );
  }

  return <View style={styles.wrapper}>{inner}</View>;
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  initialsText: {
    textAlign: 'center',
  },
  editBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
