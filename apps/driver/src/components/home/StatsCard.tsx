import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../theme/ThemeProvider';

export interface StatsCardProps {
  totalEarnings: number; // raw number, e.g. 1250.5 — formatted as currency inside the component
  totalTrips: number;
  rating: number; // e.g. 4.8
  acceptanceRate: number; // 0-100, e.g. 95
  onPress?: () => void; // tapping the whole card (e.g. navigate to an earnings detail screen)
}

function formatCurrency(value: number, locale: string): string {
  return `$${value.toLocaleString(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function StatsCard({
  totalEarnings,
  totalTrips,
  rating,
  acceptanceRate,
  onPress,
}: StatsCardProps) {
  const theme = useTheme();
  const { t, i18n } = useTranslation('home');

  const stats = [
    { value: formatCurrency(totalEarnings, i18n.language), label: t('stats.earned') },
    { value: `${totalTrips}`, label: t('stats.trips') },
    { value: `${rating.toFixed(1)} ★`, label: t('stats.rating') },
    { value: `${acceptanceRate}%`, label: t('stats.acceptance') },
  ];

  const content = (
    <>
      <View style={styles.header}>
        <Text style={[styles.headerLabel, { color: theme.colors.textSecondary }]}>
          {t('stats.performance')}
        </Text>
        {onPress ? (
          <Text style={[styles.chevron, { color: theme.colors.textSecondary }]}>›</Text>
        ) : null}
      </View>

      <View style={styles.statsRow}>
        {stats.map((stat, index) => (
          <React.Fragment key={stat.label}>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.colors.lime }]}>{stat.value}</Text>
              <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
                {stat.label}
              </Text>
            </View>
            {index < stats.length - 1 ? (
              <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />
            ) : null}
          </React.Fragment>
        ))}
      </View>
    </>
  );

  const cardStyle = [
    styles.card,
    {
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.large,
      borderColor: theme.colors.border,
    },
  ];

  if (onPress) {
    return (
      <TouchableOpacity activeOpacity={0.85} onPress={onPress} style={cardStyle}>
        {content}
      </TouchableOpacity>
    );
  }

  return <View style={cardStyle}>{content}</View>;
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    padding: 20,
    marginHorizontal: 20,
    marginTop: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  headerLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  chevron: {
    fontSize: 16,
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
  },
  statLabel: {
    fontSize: 11,
    marginTop: 4,
  },
  divider: {
    width: 1,
    height: 32,
  },
});
