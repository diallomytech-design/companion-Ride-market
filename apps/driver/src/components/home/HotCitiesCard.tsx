import React from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import MapView, { Circle, PROVIDER_DEFAULT } from 'react-native-maps';
import { useTranslation } from 'react-i18next';
import { CITY_CENTROIDS, type CityDemand } from '@companion/shared';
import { useTheme } from '../../theme/ThemeProvider';

export interface HotCitiesCardProps {
  demand: CityDemand[];
  isLoading?: boolean;
}

type LocatedCityDemand = CityDemand & { lat: number; lng: number };

function hexToRgba(hex: string, alpha: number): string {
  const normalized = hex.replace('#', '');
  const r = parseInt(normalized.substring(0, 2), 16);
  const g = parseInt(normalized.substring(2, 4), 16);
  const b = parseInt(normalized.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// Fits the map to whatever cities actually have demand right now, rather
// than a fixed tri-state region - a single city zooms in close, a wider
// spread (e.g. Philadelphia + upstate NY) zooms out to fit both. Only
// computed once per data load (passed as initialRegion, not animated),
// since this map is deliberately non-interactive - see render() below.
function computeRegion(points: { lat: number; lng: number }[]) {
  const lats = points.map((p) => p.lat);
  const lngs = points.map((p) => p.lng);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: Math.max(maxLat - minLat, 0.5) * 1.6,
    longitudeDelta: Math.max(maxLng - minLng, 0.5) * 1.6,
  };
}

export function HotCitiesCard({ demand, isLoading }: HotCitiesCardProps) {
  const theme = useTheme();
  const { t } = useTranslation('home');

  const located = demand
    .map((item) => {
      const centroid = CITY_CENTROIDS[`${item.city}|${item.state}`];
      return centroid ? { ...item, lat: centroid.lat, lng: centroid.lng } : null;
    })
    .filter((item): item is LocatedCityDemand => item !== null);

  const maxCount = Math.max(...located.map((d) => d.request_count), 1);

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surface,
          borderRadius: theme.radius.large,
          borderColor: theme.colors.border,
        },
      ]}
    >
      <Text style={[styles.title, { color: theme.colors.textPrimary }]}>{t('hotCities.title')}</Text>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator color={theme.colors.lime} />
        </View>
      ) : located.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyText, { color: theme.colors.textTertiary }]}>
            {t('hotCities.empty')}
          </Text>
        </View>
      ) : (
        <>
          <MapView
            provider={PROVIDER_DEFAULT}
            style={styles.map}
            initialRegion={computeRegion(located.map((item) => ({ lat: item.lat, lng: item.lng })))}
            scrollEnabled
            zoomEnabled
            rotateEnabled={false}
            pitchEnabled={false}
            showsUserLocation={false}
            showsMyLocationButton={false}
            showsCompass={false}
            toolbarEnabled={false}
          >
            {located.map((item) => {
              const intensity = item.request_count / maxCount;
              return (
                <Circle
                  key={`${item.city}|${item.state}`}
                  center={{ latitude: item.lat, longitude: item.lng }}
                  radius={6000 + intensity * 20000}
                  fillColor={hexToRgba(theme.colors.lime, 0.25 + intensity * 0.55)}
                  strokeColor={hexToRgba(theme.colors.lime, 0.6 + intensity * 0.4)}
                  strokeWidth={1}
                />
              );
            })}
          </MapView>

          {located.map((item) => (
            <View key={`${item.city}|${item.state}`} style={styles.row}>
              <Text style={[styles.cityText, { color: theme.colors.textPrimary }]} numberOfLines={1}>
                {item.city}, {item.state}
              </Text>
              <Text style={[styles.countText, { color: theme.colors.textSecondary }]}>
                {t('hotCities.requestCount', { count: item.request_count })}
              </Text>
            </View>
          ))}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    padding: 20,
    marginHorizontal: 20,
    marginTop: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 16,
  },
  loadingContainer: {
    paddingVertical: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyContainer: {
    paddingVertical: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 13,
  },
  map: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  cityText: {
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
    marginRight: 8,
  },
  countText: {
    fontSize: 12,
  },
});
