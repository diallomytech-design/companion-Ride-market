import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';

export interface QuickAction {
  icon: string; // an emoji, e.g. "➕"
  label: string;
  badgeCount?: number; // optional small numeric badge (e.g. unread offers count) shown top-right of the card
  onPress: () => void;
}

export interface QuickActionsProps {
  actions: QuickAction[]; // expect exactly 4 items from the caller, but don't hardcode length assumptions beyond a 2-column wrap
}

export function QuickActions({ actions }: QuickActionsProps) {
  const theme = useTheme();

  return (
    <View style={styles.container}>
      {actions.map((action) => {
        const showBadge = typeof action.badgeCount === 'number' && action.badgeCount > 0;
        const badgeLabel = showBadge && action.badgeCount! > 9 ? '9+' : `${action.badgeCount}`;

        return (
          <TouchableOpacity
            key={action.label}
            activeOpacity={0.85}
            onPress={action.onPress}
            style={[
              styles.card,
              {
                backgroundColor: theme.colors.surface,
                borderRadius: theme.radius.large,
                borderColor: theme.colors.border,
              },
            ]}
          >
            {showBadge ? (
              <View
                style={[
                  styles.badge,
                  { backgroundColor: theme.colors.error },
                ]}
              >
                <Text style={styles.badgeText}>{badgeLabel}</Text>
              </View>
            ) : null}

            <View style={[styles.iconCircle, { backgroundColor: `${theme.colors.lime}20` }]}>
              <Text style={styles.icon}>{action.icon}</Text>
            </View>

            <Text style={[styles.label, { color: theme.colors.textPrimary }]}>
              {action.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginHorizontal: 20,
  },
  card: {
    width: '48%',
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
    alignItems: 'flex-start',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    fontSize: 28,
    lineHeight: 32,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 10,
  },
  badge: {
    position: 'absolute',
    top: 8,
    right: 8,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    zIndex: 1,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
});
