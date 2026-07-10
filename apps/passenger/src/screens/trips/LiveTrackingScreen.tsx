import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Animated,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/ThemeProvider';
import { ScreenContainer } from '@/components/ScreenContainer';

interface TrackingUpdate {
  driverName: string;
  carType: string;
  licensePlate: string;
  currentLocation: string;
  destination: string;
  arrivalTime: string;
  distance: string;
  rating: number;
}

export function LiveTrackingScreen({ navigation, route }: any) {
  const theme = useTheme();
  const { t } = useTranslation('liveTracking');
  const [pulseAnim] = useState(new Animated.Value(1));
  const [trackingData, setTrackingData] = useState<TrackingUpdate>({
    driverName: 'Sarah Miller',
    carType: 'Toyota Prius',
    licensePlate: 'PA-2024-ABC',
    currentLocation: 'Downtown Philadelphia',
    destination: 'Baltimore Inner Harbor',
    arrivalTime: '45 min',
    distance: '38 mi',
    rating: 4.9,
  });

  // Animate pulse effect for live tracking
  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.2,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, [pulseAnim]);

  // Simulate driver location updates
  useEffect(() => {
    const updateInterval = setInterval(() => {
      const distances = ['38 mi', '35 mi', '32 mi', '29 mi', '26 mi'];
      const locations = [
        'Downtown Philadelphia',
        'I-95 North',
        'Cecil County, MD',
        'Approaching Baltimore',
        'Inner Harbor',
      ];
      const times = ['45 min', '40 min', '35 min', '20 min', '5 min'];

      setTrackingData((prev) => {
        const currentIndex = distances.indexOf(prev.distance);
        const nextIndex = currentIndex < distances.length - 1 ? currentIndex + 1 : currentIndex;
        return {
          ...prev,
          distance: distances[nextIndex],
          currentLocation: locations[nextIndex],
          arrivalTime: times[nextIndex],
        };
      });
    }, 4000);

    return () => clearInterval(updateInterval);
  }, []);

  return (
    <ScreenContainer edges={['top']}>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View
          style={[
            styles.header,
            { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border },
          ]}
        >
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={[styles.backButton, { color: theme.colors.textPrimary }]}>
              {t('back')}
            </Text>
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.colors.textPrimary }]}>
            {t('headerTitle')}
          </Text>
          <View style={{ width: 50 }} />
        </View>

        {/* Map Placeholder */}
        <View
          style={[
            styles.mapContainer,
            { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border },
          ]}
        >
          <View style={styles.mapPlaceholder}>
            <Text style={styles.mapIcon}>🗺️</Text>
            <Text style={[styles.mapText, { color: theme.colors.textSecondary }]}>
              {t('mapView')}
            </Text>
          </View>

          {/* Live Indicator */}
          <View style={[styles.liveIndicator, { backgroundColor: theme.colors.error }]}>
            <Animated.View
              style={[
                styles.livePulse,
                {
                  transform: [{ scale: pulseAnim }],
                  backgroundColor: theme.colors.error,
                },
              ]}
            />
            <Text style={styles.liveText}>{t('live')}</Text>
          </View>
        </View>

        {/* Driver Info Card */}
        <View
          style={[
            styles.driverCard,
            { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          ]}
        >
          <View style={styles.driverHeader}>
            <View
              style={[
                styles.driverAvatar,
                { backgroundColor: theme.colors.lime, borderColor: theme.colors.lime },
              ]}
            >
              <Text style={styles.driverInitial}>SM</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.driverName, { color: theme.colors.textPrimary }]}>
                {trackingData.driverName}
              </Text>
              <View style={styles.ratingRow}>
                <Text style={styles.ratingStar}>⭐</Text>
                <Text style={[styles.ratingText, { color: theme.colors.textSecondary }]}>
                  {trackingData.rating}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              style={[styles.callButton, { backgroundColor: theme.colors.lime }]}
            >
              <Text style={styles.callIcon}>☎️</Text>
            </TouchableOpacity>
          </View>

          {/* Vehicle Info */}
          <View style={styles.vehicleInfo}>
            <Text style={[styles.vehicleType, { color: theme.colors.textPrimary }]}>
              {trackingData.carType}
            </Text>
            <Text style={[styles.licensePlate, { color: theme.colors.textSecondary }]}>
              {trackingData.licensePlate}
            </Text>
          </View>
        </View>

        {/* Route Status */}
        <View style={styles.statusSection}>
          <View
            style={[
              styles.statusCard,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
            ]}
          >
            <View style={styles.statusItem}>
              <Text style={styles.statusIcon}>📍</Text>
              <View style={{ flex: 1 }}>
                <Text style={[styles.statusLabel, { color: theme.colors.textSecondary }]}>
                  {t('currentLocation')}
                </Text>
                <Text style={[styles.statusValue, { color: theme.colors.textPrimary }]}>
                  {trackingData.currentLocation}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.divider}>
            <Text style={[styles.dividerText, { color: theme.colors.textSecondary }]}>
              ↓
            </Text>
          </View>

          <View
            style={[
              styles.statusCard,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
            ]}
          >
            <View style={styles.statusItem}>
              <Text style={styles.statusIcon}>🎯</Text>
              <View style={{ flex: 1 }}>
                <Text style={[styles.statusLabel, { color: theme.colors.textSecondary }]}>
                  {t('destination')}
                </Text>
                <Text style={[styles.statusValue, { color: theme.colors.textPrimary }]}>
                  {trackingData.destination}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Trip Details */}
        <View style={styles.detailsSection}>
          <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary }]}>
            {t('tripDetails')}
          </Text>

          <View style={styles.detailsGrid}>
            <View
              style={[
                styles.detailBox,
                { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
              ]}
            >
              <Text style={styles.detailIcon}>⏱️</Text>
              <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>
                {t('eta')}
              </Text>
              <Text style={[styles.detailValue, { color: theme.colors.lime }]}>
                {trackingData.arrivalTime}
              </Text>
            </View>

            <View
              style={[
                styles.detailBox,
                { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
              ]}
            >
              <Text style={styles.detailIcon}>📏</Text>
              <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>
                {t('distance')}
              </Text>
              <Text style={[styles.detailValue, { color: theme.colors.textPrimary }]}>
                {trackingData.distance}
              </Text>
            </View>
          </View>
        </View>

        {/* Info Cards */}
        <View style={styles.infoSection}>
          <View
            style={[
              styles.infoCard,
              {
                backgroundColor: theme.colors.lime + '15',
                borderColor: theme.colors.lime + '40',
              },
            ]}
          >
            <Text style={styles.infoIcon}>🛡️</Text>
            <Text style={[styles.infoText, { color: theme.colors.textPrimary }]}>
              {t('safetyMonitored')}
            </Text>
          </View>

          <View
            style={[
              styles.infoCard,
              {
                backgroundColor: theme.colors.success + '15',
                borderColor: theme.colors.success + '40',
              },
            ]}
          >
            <Text style={styles.infoIcon}>✓</Text>
            <Text style={[styles.infoText, { color: theme.colors.textPrimary }]}>
              {t('shareWithContacts')}
            </Text>
          </View>
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backButton: {
    fontSize: 14,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  mapContainer: {
    height: 300,
    marginVertical: 16,
    marginHorizontal: 16,
    borderRadius: 12,
    overflow: 'hidden',
    borderBottomWidth: 1,
    position: 'relative',
  },
  mapPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  mapIcon: {
    fontSize: 48,
  },
  mapText: {
    fontSize: 14,
    fontWeight: '600',
  },
  liveIndicator: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  livePulse: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  liveText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  driverCard: {
    marginHorizontal: 16,
    marginVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
  },
  driverHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  driverAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  driverInitial: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F1F1F',
  },
  driverName: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingStar: {
    fontSize: 12,
  },
  ratingText: {
    fontSize: 12,
    fontWeight: '600',
  },
  callButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  callIcon: {
    fontSize: 18,
  },
  vehicleInfo: {
    paddingVertical: 8,
  },
  vehicleType: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  licensePlate: {
    fontSize: 12,
  },
  statusSection: {
    marginHorizontal: 16,
    marginVertical: 12,
    gap: 12,
  },
  statusCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
  },
  statusItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  statusIcon: {
    fontSize: 24,
  },
  statusLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  statusValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  divider: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  dividerText: {
    fontSize: 20,
  },
  detailsSection: {
    marginHorizontal: 16,
    marginVertical: 12,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  detailsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  detailBox: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    alignItems: 'center',
    gap: 8,
  },
  detailIcon: {
    fontSize: 24,
  },
  detailLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  detailValue: {
    fontSize: 16,
    fontWeight: '700',
  },
  infoSection: {
    marginHorizontal: 16,
    marginVertical: 12,
    gap: 12,
  },
  infoCard: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    alignItems: 'center',
    gap: 12,
  },
  infoIcon: {
    fontSize: 20,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
  },
  bottomSpacer: {
    height: 20,
  },
});
