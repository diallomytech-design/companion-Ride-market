import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../theme/ThemeProvider';

interface VehicleCardProps {
  vehicleType: string | null;
  licensePlate: string | null;
  isLoading?: boolean;
}

export function VehicleCard({ vehicleType, licensePlate, isLoading }: VehicleCardProps) {
  const theme = useTheme();
  const { t } = useTranslation('postRide');

  return (
    <View style={[styles.card, { backgroundColor: theme.colors.lime + '15' }]}>
      <Text style={styles.icon}>🚗</Text>
      <View style={styles.textColumn}>
        <Text style={[styles.title, { color: theme.colors.textPrimary }]}>
          {isLoading
            ? t('vehicle.loading')
            : vehicleType
              ? vehicleType.charAt(0).toUpperCase() + vehicleType.slice(1)
              : t('vehicle.noVehicle')}
        </Text>
        {licensePlate ? (
          <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
            {t('vehicle.plate', { plate: licensePlate })}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    padding: 14,
  },
  icon: {
    fontSize: 28,
    marginRight: 12,
  },
  textColumn: {
    flex: 1,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
  },
});
