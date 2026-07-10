import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { useTheme } from '@/theme/ThemeProvider';
import { ScreenContainer } from '@/components/ScreenContainer';
import { listActivePromotions, type Promotion } from '@companion/shared';

function formatDiscount(promo: Promotion) {
  return promo.discount_kind === 'percent' ? `${promo.discount_value}%` : `$${promo.discount_value}`;
}

function formatExpiry(expiresAt: string | null, t: TFunction) {
  if (!expiresAt) return t('noExpiration');
  const days = Math.ceil((new Date(expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (days <= 0) return t('expiresToday');
  return t('daysLeft', { count: days });
}

export function PromoCodesScreen({ navigation }: any) {
  const theme = useTheme();
  const { t } = useTranslation('promoCodes');
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const loadPromotions = useCallback(async () => {
    setIsLoading(true);
    setError('');
    const { data, error: fetchError } = await listActivePromotions();
    if (fetchError) {
      setError((fetchError as any)?.message || t('errorFallback'));
    } else {
      setPromotions((data || []) as Promotion[]);
    }
    setIsLoading(false);
  }, [t]);

  useFocusEffect(
    useCallback(() => {
      loadPromotions();
    }, [loadPromotions])
  );

  const renderPromoCode = ({ item }: { item: Promotion }) => (
    <View
      style={[
        styles.promoCard,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.lime,
          borderLeftWidth: 4,
        },
      ]}
    >
      <View style={styles.promoHeader}>
        <Text style={[styles.promoCode, { color: theme.colors.lime }]}>{item.code}</Text>
        <View style={styles.discountBadge}>
          <Text style={[styles.discountAmount, { color: theme.colors.lime }]}>
            {formatDiscount(item)}
          </Text>
        </View>
      </View>

      <Text style={[styles.promoDescription, { color: theme.colors.textPrimary }]}>
        {item.title}
      </Text>

      <View style={styles.promoDetails}>
        <View style={styles.detailItem}>
          <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>{t('minRide')}</Text>
          <Text style={[styles.detailValue, { color: theme.colors.textPrimary }]}>
            {item.min_ride_price ? `$${item.min_ride_price}` : t('none')}
          </Text>
        </View>
        <View style={styles.detailItem}>
          <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>{t('expires')}</Text>
          <Text style={[styles.detailValue, { color: theme.colors.textPrimary }]}>
            {formatExpiry(item.expires_at, t)}
          </Text>
        </View>
        <View style={styles.detailItem}>
          <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>{t('usesLeft')}</Text>
          <Text style={[styles.detailValue, { color: theme.colors.textPrimary }]}>
            {item.usage_limit ? `${Math.max(item.usage_limit - item.usage_count, 0)}/${item.usage_limit}` : t('unlimited')}
          </Text>
        </View>
      </View>

      <TouchableOpacity
        style={[styles.applyButton, { backgroundColor: theme.colors.lime }]}
        onPress={() =>
          Alert.alert(item.code, t('viewDetailsMessage'))
        }
      >
        <Text style={[styles.applyButtonText, { color: '#1F1F1F' }]}>{t('viewDetails')}</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <ScreenContainer edges={['top']}>
      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
      >
        <View style={[styles.header, { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border }]}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={[styles.backButton, { color: theme.colors.textPrimary }]}>{t('back')}</Text>
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.colors.textPrimary }]}>{t('title')}</Text>
          <View style={{ width: 50 }} />
        </View>

        <Text style={[styles.hint, { color: theme.colors.textSecondary }]}>
          {t('hint')}
        </Text>

        <View style={styles.availableSection}>
          <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary }]}>
            {t('availableOffers')}
          </Text>

          {isLoading && promotions.length === 0 ? (
            <ActivityIndicator color={theme.colors.lime} style={{ marginTop: 20 }} />
          ) : error ? (
            <Text style={[styles.errorText, { color: theme.colors.error }]}>{error}</Text>
          ) : promotions.length === 0 ? (
            <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
              {t('emptyText')}
            </Text>
          ) : (
            <FlatList
              data={promotions}
              keyExtractor={(item) => item.id}
              renderItem={renderPromoCode}
              scrollEnabled={false}
              contentContainerStyle={styles.listContainer}
            />
          )}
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
    fontSize: 28,
    fontWeight: '700',
  },
  hint: {
    fontSize: 13,
    lineHeight: 18,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  availableSection: {
    paddingHorizontal: 16,
    paddingVertical: 20,
  },
  errorText: {
    fontSize: 13,
    marginTop: 8,
  },
  emptyText: {
    fontSize: 13,
    marginTop: 8,
  },
  listContainer: {
    gap: 12,
    paddingVertical: 8,
  },
  promoCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
  },
  promoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  promoCode: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 1,
  },
  discountBadge: {
    alignItems: 'center',
  },
  discountAmount: {
    fontSize: 20,
    fontWeight: '700',
  },
  promoDescription: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 12,
  },
  promoDetails: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  detailItem: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 10,
    fontWeight: '600',
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 12,
    fontWeight: '700',
  },
  applyButton: {
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  applyButtonText: {
    fontSize: 13,
    fontWeight: '700',
  },
  bottomSpacer: {
    height: 20,
  },
});
