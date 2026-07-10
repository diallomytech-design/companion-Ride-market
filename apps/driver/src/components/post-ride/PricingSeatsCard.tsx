import React from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../theme/ThemeProvider';

interface PricingSeatsCardProps {
  pricePerSeat: string;
  onPricePerSeatChange: (value: string) => void;
  seats: number;
  onSeatsChange: (value: number) => void;
  minSeats?: number;
  maxSeats?: number;
}

export function PricingSeatsCard({
  pricePerSeat,
  onPricePerSeatChange,
  seats,
  onSeatsChange,
  minSeats = 1,
  maxSeats = 8,
}: PricingSeatsCardProps) {
  const theme = useTheme();
  const { t } = useTranslation('postRide');

  return (
    <View style={styles.row}>
      <View
        style={[
          styles.priceBox,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
        ]}
      >
        <Text style={[styles.dollarSign, { color: theme.colors.lime }]}>$</Text>
        <TextInput
          style={[styles.priceInput, { color: theme.colors.textPrimary }]}
          placeholder="25.00"
          placeholderTextColor={theme.colors.textHint}
          value={pricePerSeat}
          onChangeText={onPricePerSeatChange}
          keyboardType="decimal-pad"
        />
        <Text style={[styles.priceSuffix, { color: theme.colors.textSecondary }]}>{t('pricing.perSeatSuffix')}</Text>
      </View>

      <View
        style={[
          styles.seatsBox,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
        ]}
      >
        <TouchableOpacity
          onPress={() => onSeatsChange(Math.max(minSeats, seats - 1))}
          disabled={seats <= minSeats}
          style={styles.stepperButton}
        >
          <Text
            style={[
              styles.stepperIcon,
              { color: seats <= minSeats ? theme.colors.textHint : theme.colors.textPrimary },
            ]}
          >
            −
          </Text>
        </TouchableOpacity>
        <Text style={[styles.seatsValue, { color: theme.colors.textPrimary }]}>{seats}</Text>
        <TouchableOpacity
          onPress={() => onSeatsChange(Math.min(maxSeats, seats + 1))}
          disabled={seats >= maxSeats}
          style={styles.stepperButton}
        >
          <Text
            style={[
              styles.stepperIcon,
              { color: seats >= maxSeats ? theme.colors.textHint : theme.colors.lime },
            ]}
          >
            +
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  priceBox: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 56,
  },
  dollarSign: {
    fontSize: 18,
    fontWeight: '700',
    marginRight: 4,
  },
  priceInput: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
  },
  priceSuffix: {
    fontSize: 12,
  },
  seatsBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 56,
  },
  stepperButton: {
    width: 28,
    alignItems: 'center',
  },
  stepperIcon: {
    fontSize: 20,
    fontWeight: '700',
  },
  seatsValue: {
    fontSize: 16,
    fontWeight: '700',
  },
});
