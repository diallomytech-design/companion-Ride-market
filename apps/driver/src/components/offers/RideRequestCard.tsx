import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { OpenRideRequest } from '@companion/shared';
import { useTheme } from '../../theme/ThemeProvider';
import { Avatar } from '../home/Avatar';

const MAX_SEATS = 8;

interface RideRequestCardProps {
  request: OpenRideRequest;
  isProcessing?: boolean;
  onPostRide: () => void;
  onAccept: (seats: number) => void;
  onReject: () => void;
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

export function RideRequestCard({ request, isProcessing, onPostRide, onAccept, onReject }: RideRequestCardProps) {
  const theme = useTheme();
  const { t } = useTranslation('incomingOffers');
  const isPrivate = request.ride_type === 'private';
  // Floor is the passenger's headcount (can't reserve fewer seats than
  // people riding); driver bumps this up to match their actual car size so
  // the private-ride payout reflects the whole vehicle, not just the
  // headcount - see 20240729000001_private_ride_requests.sql's Context.
  const [confirmedSeats, setConfirmedSeats] = useState(request.seats_requested);
  const passengerName =
    [request.passenger?.first_name, request.passenger?.last_name].filter(Boolean).join(' ') ||
    t('driverRequests.defaultPassengerName');

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
      ]}
    >
      {isPrivate && (
        <View style={[styles.privateBadge, { backgroundColor: theme.colors.lime + '20' }]}>
          <Text style={[styles.privateBadgeText, { color: theme.colors.lime }]}>
            {t('driverRequests.privateBadge')}
          </Text>
        </View>
      )}

      <View style={styles.passengerRow}>
        <Avatar imageUri={request.passenger?.avatar_url ?? null} name={passengerName} size={44} />
        <View style={styles.passengerInfo}>
          <Text style={[styles.passengerName, { color: theme.colors.textPrimary }]} numberOfLines={1}>
            {passengerName}
          </Text>
          <Text style={[styles.timeText, { color: theme.colors.textSecondary }]}>
            {formatDate(request.desired_departure_time)}
          </Text>
        </View>
        <View style={[styles.seatsPill, { backgroundColor: theme.colors.lime + '20' }]}>
          <Text style={[styles.seatsPillText, { color: theme.colors.lime }]}>
            {t('driverRequests.seat', { count: request.seats_requested })}
          </Text>
        </View>
      </View>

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
          <Text style={[styles.routeText, { color: theme.colors.textPrimary }]} numberOfLines={1}>
            {request.from_location}
          </Text>
          <View style={styles.routeGap} />
          <Text style={[styles.routeText, { color: theme.colors.textPrimary }]} numberOfLines={1}>
            {request.to_location}
          </Text>
        </View>
      </View>

      <View style={styles.priceRow}>
        <Text style={[styles.priceLabel, { color: theme.colors.textSecondary }]}>
          {t('driverRequests.maxPricePerSeat')}
        </Text>
        <Text style={[styles.priceValue, { color: theme.colors.lime }]}>
          ${request.max_price_per_seat.toFixed(2)}
        </Text>
      </View>

      {isPrivate ? (
        <>
          <View style={[styles.seatConfirmRow, { borderTopColor: theme.colors.border }]}>
            <Text style={[styles.seatConfirmLabel, { color: theme.colors.textSecondary }]}>
              {t('driverRequests.confirmSeats')}
            </Text>
            <View style={styles.stepper}>
              <TouchableOpacity
                onPress={() => setConfirmedSeats(Math.max(request.seats_requested, confirmedSeats - 1))}
                disabled={confirmedSeats <= request.seats_requested || isProcessing}
                style={styles.stepperButton}
              >
                <Text
                  style={[
                    styles.stepperIcon,
                    { color: confirmedSeats <= request.seats_requested ? theme.colors.textHint : theme.colors.textPrimary },
                  ]}
                >
                  −
                </Text>
              </TouchableOpacity>
              <Text style={[styles.seatsValue, { color: theme.colors.textPrimary }]}>{confirmedSeats}</Text>
              <TouchableOpacity
                onPress={() => setConfirmedSeats(Math.min(MAX_SEATS, confirmedSeats + 1))}
                disabled={confirmedSeats >= MAX_SEATS || isProcessing}
                style={styles.stepperButton}
              >
                <Text
                  style={[
                    styles.stepperIcon,
                    { color: confirmedSeats >= MAX_SEATS ? theme.colors.textHint : theme.colors.lime },
                  ]}
                >
                  +
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.earningsRow}>
            <Text style={[styles.earningsLabel, { color: theme.colors.textSecondary }]}>
              {t('driverRequests.youEarn')}
            </Text>
            <Text style={[styles.earningsValue, { color: theme.colors.lime }]}>
              ${(request.max_price_per_seat * confirmedSeats).toFixed(2)}
            </Text>
          </View>

          <View style={styles.actionRow}>
            <TouchableOpacity
              onPress={onReject}
              disabled={isProcessing}
              style={[
                styles.rejectButton,
                { borderColor: theme.colors.textSecondary, opacity: isProcessing ? 0.6 : 1 },
              ]}
            >
              <Text style={[styles.rejectButtonText, { color: theme.colors.textSecondary }]}>
                {t('driverRequests.reject')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => onAccept(confirmedSeats)}
              disabled={isProcessing}
              style={[styles.acceptButton, { backgroundColor: theme.colors.lime, opacity: isProcessing ? 0.6 : 1 }]}
            >
              {isProcessing ? (
                <ActivityIndicator size="small" color="#1F1F1F" />
              ) : (
                <Text style={styles.acceptButtonText}>{t('driverRequests.accept')}</Text>
              )}
            </TouchableOpacity>
          </View>
        </>
      ) : (
        <TouchableOpacity
          onPress={onPostRide}
          style={[styles.postButton, { backgroundColor: theme.colors.lime }]}
        >
          <Text style={styles.postButtonText}>{t('driverRequests.postRide')}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  privateBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    marginBottom: 12,
  },
  privateBadgeText: {
    fontSize: 11,
    fontWeight: '700',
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
  seatsPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  seatsPillText: {
    fontSize: 12,
    fontWeight: '700',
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
  seatConfirmRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
  },
  seatConfirmLabel: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  stepperButton: {
    width: 26,
    alignItems: 'center',
  },
  stepperIcon: {
    fontSize: 18,
    fontWeight: '700',
  },
  seatsValue: {
    fontSize: 15,
    fontWeight: '700',
    minWidth: 14,
    textAlign: 'center',
  },
  earningsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  earningsLabel: {
    fontSize: 12,
  },
  earningsValue: {
    fontSize: 16,
    fontWeight: '700',
  },
  postButton: {
    marginTop: 14,
    paddingVertical: 14,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  postButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1F1F1F',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 14,
  },
  rejectButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rejectButtonText: {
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
