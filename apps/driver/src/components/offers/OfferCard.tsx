import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { useTheme } from '../../theme/ThemeProvider';
import { Avatar } from '../home/Avatar';

export interface OfferCardData {
  id: string;
  seatsRequested: number;
  offeredPrice: number;
  message: string | null;
  expiresAt: string | null;
  pricePerSeat: number | null;
  fromLocation: string;
  toLocation: string;
  departureTime: string;
  passengerName: string;
  passengerAvatarUrl: string | null;
}

interface OfferCardProps {
  offer: OfferCardData;
  isProcessing: boolean;
  onAccept: () => void;
  onDecline: () => void;
}

function formatDate(dateString: string) {
  const date = new Date(dateString);
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getExpiryInfo(expiresAt: string | null, t: TFunction) {
  if (!expiresAt) return null;
  const msLeft = new Date(expiresAt).getTime() - Date.now();
  if (msLeft <= 0) return { label: t('offerCard.expired'), urgent: true, expired: true };
  const minutes = Math.round(msLeft / 60000);
  if (minutes < 60) {
    return { label: t('offerCard.expiresInMinutes', { count: minutes }), urgent: minutes <= 15, expired: false };
  }
  const hours = Math.round(minutes / 60);
  return { label: t('offerCard.expiresInHours', { count: hours }), urgent: false, expired: false };
}

export function OfferCard({ offer, isProcessing, onAccept, onDecline }: OfferCardProps) {
  const theme = useTheme();
  const { t } = useTranslation('home');
  const expiryInfo = getExpiryInfo(offer.expiresAt, t);
  const askingTotal = offer.pricePerSeat != null ? offer.pricePerSeat * offer.seatsRequested : null;
  const priceDelta = askingTotal != null ? offer.offeredPrice - askingTotal : null;

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
      ]}
    >
      {/* Passenger row */}
      <View style={styles.passengerRow}>
        <Avatar imageUri={offer.passengerAvatarUrl} name={offer.passengerName} size={44} />
        <View style={styles.passengerInfo}>
          <Text
            style={[styles.passengerName, { color: theme.colors.textPrimary }]}
            numberOfLines={1}
          >
            {offer.passengerName}
          </Text>
          <Text style={[styles.timeText, { color: theme.colors.textSecondary }]}>
            {formatDate(offer.departureTime)}
          </Text>
        </View>
        <View style={styles.pillColumn}>
          <View style={[styles.seatsPill, { backgroundColor: theme.colors.lime + '20' }]}>
            <Text style={[styles.seatsPillText, { color: theme.colors.lime }]}>
              {t('offerCard.seat', { count: offer.seatsRequested })}
            </Text>
          </View>
          {expiryInfo ? (
            <Text
              style={[
                styles.expiryText,
                {
                  color: expiryInfo.expired
                    ? theme.colors.error
                    : expiryInfo.urgent
                      ? theme.colors.warning
                      : theme.colors.textSecondary,
                },
              ]}
            >
              {expiryInfo.label}
            </Text>
          ) : null}
        </View>
      </View>

      {/* Route timeline */}
      <View
        style={[
          styles.routeCard,
          { backgroundColor: theme.colors.surfaceElevated, borderColor: theme.colors.border },
        ]}
      >
        <View style={styles.routeLine}>
          <View style={[styles.routeDot, { backgroundColor: theme.colors.lime }]} />
          <View style={[styles.routeConnector, { backgroundColor: theme.colors.border }]} />
          <View style={[styles.routeDotOutline, { borderColor: theme.colors.lime }]} />
        </View>
        <View style={styles.routeTextColumn}>
          <Text
            style={[styles.routeText, { color: theme.colors.textPrimary }]}
            numberOfLines={1}
          >
            {offer.fromLocation}
          </Text>
          <View style={styles.routeGap} />
          <Text
            style={[styles.routeText, { color: theme.colors.textPrimary }]}
            numberOfLines={1}
          >
            {offer.toLocation}
          </Text>
        </View>
      </View>

      {offer.message ? (
        <View style={[styles.messageBox, { backgroundColor: theme.colors.surfaceElevated }]}>
          <Text style={[styles.messageText, { color: theme.colors.textSecondary }]} numberOfLines={2}>
            "{offer.message}"
          </Text>
        </View>
      ) : null}

      {/* Price */}
      <View style={styles.priceRow}>
        <Text style={[styles.priceLabel, { color: theme.colors.textSecondary }]}>
          {t('offerCard.totalOffered')}
        </Text>
        <Text style={[styles.priceValue, { color: theme.colors.lime }]}>
          ${offer.offeredPrice.toFixed(2)}
        </Text>
      </View>
      {priceDelta ? (
        <Text
          style={[
            styles.priceDeltaText,
            { color: priceDelta > 0 ? theme.colors.success : theme.colors.warning },
          ]}
        >
          {t(priceDelta > 0 ? 'offerCard.aboveAskingPrice' : 'offerCard.belowAskingPrice', {
            amount: Math.abs(priceDelta).toFixed(2),
          })}
        </Text>
      ) : null}

      {/* Actions */}
      <View style={styles.actionRow}>
        <TouchableOpacity
          onPress={onDecline}
          disabled={isProcessing}
          style={[
            styles.declineButton,
            { borderColor: theme.colors.textSecondary, opacity: isProcessing ? 0.6 : 1 },
          ]}
        >
          <Text style={[styles.declineButtonText, { color: theme.colors.textSecondary }]}>
            {t('offerCard.decline')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={onAccept}
          disabled={isProcessing}
          style={[
            styles.acceptButton,
            { backgroundColor: theme.colors.lime, opacity: isProcessing ? 0.6 : 1 },
          ]}
        >
          {isProcessing ? (
            <ActivityIndicator size="small" color="#1F1F1F" />
          ) : (
            <Text style={styles.acceptButtonText}>{t('offerCard.accept')}</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  passengerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  passengerInfo: {
    flex: 1,
    marginLeft: 12,
  },
  passengerName: {
    fontSize: 15,
    fontWeight: '700',
  },
  timeText: {
    fontSize: 12,
    marginTop: 2,
  },
  pillColumn: {
    alignItems: 'flex-end',
    gap: 4,
  },
  seatsPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  seatsPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  expiryText: {
    fontSize: 11,
    fontWeight: '600',
  },
  routeCard: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    marginTop: 14,
  },
  routeLine: {
    alignItems: 'center',
    marginRight: 10,
    paddingTop: 3,
  },
  routeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  routeConnector: {
    width: 2,
    height: 22,
    marginVertical: 2,
  },
  routeDotOutline: {
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 2,
  },
  routeTextColumn: {
    flex: 1,
  },
  routeText: {
    fontSize: 14,
    fontWeight: '600',
  },
  routeGap: {
    height: 20,
  },
  messageBox: {
    borderRadius: 10,
    padding: 10,
    marginTop: 10,
  },
  messageText: {
    fontSize: 12,
    fontStyle: 'italic',
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
  },
  priceLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  priceValue: {
    fontSize: 20,
    fontWeight: '700',
  },
  priceDeltaText: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
    textAlign: 'right',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 14,
  },
  declineButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  declineButtonText: {
    fontSize: 14,
    fontWeight: '700',
  },
  acceptButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  acceptButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1F1F1F',
  },
});
