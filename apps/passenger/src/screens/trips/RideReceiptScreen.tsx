import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Share,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/ThemeProvider';
import { ScreenContainer } from '@/components/ScreenContainer';

interface RideReceipt {
  tripId: string;
  date: string;
  time: string;
  from: string;
  to: string;
  driverName: string;
  driverRating: number;
  vehicleType: string;
  licensePlate: string;
  duration: string;
  distance: string;
  baseFare: number;
  distanceFare: number;
  timeFare: number;
  surgeFare: number;
  discount: number;
  tax: number;
  total: number;
  paymentMethod: string;
  carbonFootprint: string;
  rating: number;
  review: string;
  expenseCategory: 'personal' | 'business' | 'uncategorized';
}

export function RideReceiptScreen({ navigation, route }: any) {
  const theme = useTheme();
  const { t } = useTranslation('rideReceipt');
  const [expenseCategory, setExpenseCategory] = useState<'personal' | 'business' | 'uncategorized'>('uncategorized');

  const receipt: RideReceipt = {
    tripId: 'TRP-2026-07-001',
    date: 'July 3, 2026',
    time: '2:30 PM',
    from: 'Philadelphia Central Station',
    to: 'New York Penn Station',
    driverName: 'Sarah Miller',
    driverRating: 4.9,
    vehicleType: 'Toyota Prius',
    licensePlate: 'PA-2024-ABC',
    duration: '2h 15m',
    distance: '95.2 miles',
    baseFare: 5.0,
    distanceFare: 42.88,
    timeFare: 8.5,
    surgeFare: 0,
    discount: 10.5,
    tax: 4.86,
    total: 50.74,
    paymentMethod: 'Visa •••• 4242',
    carbonFootprint: '2.8 kg CO₂',
    rating: 5,
    review: 'Great driver, clean car, on time!',
    expenseCategory: 'personal',
  };

  const handleDownloadInvoice = () => {
    Alert.alert(t('alerts.downloadTitle'), t('alerts.downloadMessage'), [
      { text: t('alerts.cancel'), style: 'cancel' },
      {
        text: t('alerts.download'),
        onPress: () => Alert.alert(t('alerts.successTitle'), t('alerts.successMessage')),
      },
    ]);
  };

  const handleShareReceipt = async () => {
    try {
      await Share.share({
        message: t('alerts.shareText', {
          from: receipt.from,
          to: receipt.to,
          total: receipt.total.toFixed(2),
          date: receipt.date,
        }),
        title: t('alerts.shareTitle'),
      });
    } catch (error) {
      Alert.alert(t('alerts.shareErrorTitle'), t('alerts.shareErrorMessage'));
    }
  };

  const categoryLabel = (category: 'personal' | 'business' | 'uncategorized') =>
    category === 'personal'
      ? t('expenseCategory.personal')
      : category === 'business'
        ? t('expenseCategory.business')
        : t('expenseCategory.other');

  const handleCategoryChange = (category: 'personal' | 'business' | 'uncategorized') => {
    setExpenseCategory(category);
    Alert.alert(t('alerts.categoryUpdatedTitle'), t('alerts.categoryUpdatedMessage', { category: categoryLabel(category) }));
  };

  return (
    <ScreenContainer edges={['top', 'bottom']}>
      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
      >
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

        {/* Receipt Card */}
        <View
          style={[
            styles.receiptCard,
            { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          ]}
        >
          {/* Trip ID & Date */}
          <View style={styles.receiptHeader}>
            <View>
              <Text style={[styles.receiptId, { color: theme.colors.textSecondary }]}>
                {receipt.tripId}
              </Text>
              <Text style={[styles.receiptDate, { color: theme.colors.textPrimary }]}>
                {receipt.date} at {receipt.time}
              </Text>
            </View>
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: theme.colors.lime + '20', borderColor: theme.colors.lime },
              ]}
            >
              <Text style={[styles.statusText, { color: theme.colors.lime }]}>{t('statusCompleted')}</Text>
            </View>
          </View>

          {/* Trip Route */}
          <View style={styles.routeSection}>
            <View style={styles.routePoint}>
              <View
                style={[
                  styles.routeIcon,
                  { backgroundColor: theme.colors.lime + '30', borderColor: theme.colors.lime },
                ]}
              >
                <Text style={styles.routeIconText}>📍</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.routeLabel, { color: theme.colors.textSecondary }]}>
                  {t('pickup')}
                </Text>
                <Text style={[styles.routePlace, { color: theme.colors.textPrimary }]}>
                  {receipt.from}
                </Text>
              </View>
            </View>

            <View
              style={[
                styles.routeConnector,
                { backgroundColor: theme.colors.border },
              ]}
            />

            <View style={styles.routePoint}>
              <View
                style={[
                  styles.routeIcon,
                  { backgroundColor: theme.colors.error + '30', borderColor: theme.colors.error },
                ]}
              >
                <Text style={styles.routeIconText}>🎯</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.routeLabel, { color: theme.colors.textSecondary }]}>
                  {t('dropoff')}
                </Text>
                <Text style={[styles.routePlace, { color: theme.colors.textPrimary }]}>
                  {receipt.to}
                </Text>
              </View>
            </View>
          </View>

          {/* Divider */}
          <View
            style={[
              styles.divider,
              { backgroundColor: theme.colors.border },
            ]}
          />

          {/* Trip Details */}
          <View style={styles.detailsSection}>
            <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary }]}>
              {t('tripDetails')}
            </Text>

            <View style={styles.detailRow}>
              <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>
                {t('duration')}
              </Text>
              <Text style={[styles.detailValue, { color: theme.colors.textPrimary }]}>
                {receipt.duration}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>
                {t('distance')}
              </Text>
              <Text style={[styles.detailValue, { color: theme.colors.textPrimary }]}>
                {receipt.distance}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>
                {t('vehicle')}
              </Text>
              <Text style={[styles.detailValue, { color: theme.colors.textPrimary }]}>
                {receipt.vehicleType} • {receipt.licensePlate}
              </Text>
            </View>
          </View>

          {/* Divider */}
          <View
            style={[
              styles.divider,
              { backgroundColor: theme.colors.border },
            ]}
          />

          {/* Driver Info */}
          <View style={styles.driverSection}>
            <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary }]}>
              {t('driver')}
            </Text>

            <View style={styles.driverCard}>
              <View
                style={[
                  styles.driverAvatar,
                  { backgroundColor: theme.colors.lime },
                ]}
              >
                <Text style={styles.driverInitial}>{receipt.driverName.charAt(0)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.driverName, { color: theme.colors.textPrimary }]}>
                  {receipt.driverName}
                </Text>
                <View style={styles.ratingRow}>
                  <Text style={styles.ratingStar}>⭐</Text>
                  <Text style={[styles.ratingText, { color: theme.colors.textSecondary }]}>
                    {receipt.driverRating}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Divider */}
          <View
            style={[
              styles.divider,
              { backgroundColor: theme.colors.border },
            ]}
          />

          {/* Fare Breakdown */}
          <View style={styles.fareSection}>
            <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary }]}>
              {t('fareBreakdown')}
            </Text>

            <View style={styles.fareRow}>
              <Text style={[styles.fareLabel, { color: theme.colors.textSecondary }]}>
                {t('baseFare')}
              </Text>
              <Text style={[styles.fareValue, { color: theme.colors.textPrimary }]}>
                ${receipt.baseFare.toFixed(2)}
              </Text>
            </View>

            <View style={styles.fareRow}>
              <Text style={[styles.fareLabel, { color: theme.colors.textSecondary }]}>
                {t('distanceWithValue', { distance: receipt.distance })}
              </Text>
              <Text style={[styles.fareValue, { color: theme.colors.textPrimary }]}>
                ${receipt.distanceFare.toFixed(2)}
              </Text>
            </View>

            <View style={styles.fareRow}>
              <Text style={[styles.fareLabel, { color: theme.colors.textSecondary }]}>
                {t('timeWithValue', { duration: receipt.duration })}
              </Text>
              <Text style={[styles.fareValue, { color: theme.colors.textPrimary }]}>
                ${receipt.timeFare.toFixed(2)}
              </Text>
            </View>

            {receipt.surgeFare > 0 && (
              <View style={styles.fareRow}>
                <Text style={[styles.fareLabel, { color: theme.colors.error }]}>
                  {t('surgeCharge')}
                </Text>
                <Text style={[styles.fareValue, { color: theme.colors.error }]}>
                  ${receipt.surgeFare.toFixed(2)}
                </Text>
              </View>
            )}

            {receipt.discount > 0 && (
              <View style={styles.fareRow}>
                <Text style={[styles.fareLabel, { color: theme.colors.lime }]}>
                  {t('discount')}
                </Text>
                <Text style={[styles.fareValue, { color: theme.colors.lime }]}>
                  -${receipt.discount.toFixed(2)}
                </Text>
              </View>
            )}

            <View style={styles.fareRow}>
              <Text style={[styles.fareLabel, { color: theme.colors.textSecondary }]}>
                {t('tax')}
              </Text>
              <Text style={[styles.fareValue, { color: theme.colors.textPrimary }]}>
                ${receipt.tax.toFixed(2)}
              </Text>
            </View>

            <View
              style={[
                styles.totalRow,
                { backgroundColor: theme.colors.lime + '10', borderColor: theme.colors.lime },
              ]}
            >
              <Text style={[styles.totalLabel, { color: theme.colors.lime }]}>{t('total')}</Text>
              <Text style={[styles.totalValue, { color: theme.colors.lime }]}>
                ${receipt.total.toFixed(2)}
              </Text>
            </View>
          </View>

          {/* Divider */}
          <View
            style={[
              styles.divider,
              { backgroundColor: theme.colors.border },
            ]}
          />

          {/* Payment & Carbon */}
          <View style={styles.footerSection}>
            <View style={styles.footerRow}>
              <Text style={[styles.footerLabel, { color: theme.colors.textSecondary }]}>
                {t('paymentMethod')}
              </Text>
              <Text style={[styles.footerValue, { color: theme.colors.textPrimary }]}>
                {receipt.paymentMethod}
              </Text>
            </View>

            <View style={styles.footerRow}>
              <Text style={[styles.footerLabel, { color: theme.colors.textSecondary }]}>
                {t('environmentalImpact')}
              </Text>
              <Text style={[styles.footerValue, { color: theme.colors.success }]}>
                🌱 {receipt.carbonFootprint}
              </Text>
            </View>
          </View>
        </View>

        {/* Expense Category */}
        <View style={styles.categorySection}>
          <Text style={[styles.categoryTitle, { color: theme.colors.textPrimary }]}>
            {t('expenseCategory.title')}
          </Text>
          <View style={styles.categoryButtons}>
            <TouchableOpacity
              style={[
                styles.categoryButton,
                expenseCategory === 'personal' && [
                  styles.categoryButtonActive,
                  { backgroundColor: theme.colors.lime },
                ],
                expenseCategory !== 'personal' && {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                  borderWidth: 1,
                },
              ]}
              onPress={() => handleCategoryChange('personal')}
            >
              <Text
                style={[
                  styles.categoryButtonText,
                  expenseCategory === 'personal'
                    ? { color: '#1F1F1F', fontWeight: '700' }
                    : { color: theme.colors.textSecondary },
                ]}
              >
                {t('expenseCategory.personal')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.categoryButton,
                expenseCategory === 'business' && [
                  styles.categoryButtonActive,
                  { backgroundColor: theme.colors.lime },
                ],
                expenseCategory !== 'business' && {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                  borderWidth: 1,
                },
              ]}
              onPress={() => handleCategoryChange('business')}
            >
              <Text
                style={[
                  styles.categoryButtonText,
                  expenseCategory === 'business'
                    ? { color: '#1F1F1F', fontWeight: '700' }
                    : { color: theme.colors.textSecondary },
                ]}
              >
                {t('expenseCategory.business')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.categoryButton,
                expenseCategory === 'uncategorized' && [
                  styles.categoryButtonActive,
                  { backgroundColor: theme.colors.lime },
                ],
                expenseCategory !== 'uncategorized' && {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                  borderWidth: 1,
                },
              ]}
              onPress={() => handleCategoryChange('uncategorized')}
            >
              <Text
                style={[
                  styles.categoryButtonText,
                  expenseCategory === 'uncategorized'
                    ? { color: '#1F1F1F', fontWeight: '700' }
                    : { color: theme.colors.textSecondary },
                ]}
              >
                {t('expenseCategory.other')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[
              styles.actionButton,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderWidth: 1 },
            ]}
            onPress={handleShareReceipt}
          >
            <Text style={[styles.actionButtonText, { color: theme.colors.textPrimary }]}>
              {t('share')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.actionButton,
              { backgroundColor: theme.colors.lime },
            ]}
            onPress={handleDownloadInvoice}
          >
            <Text style={[styles.actionButtonText, { color: '#1F1F1F', fontWeight: '700' }]}>
              {t('downloadPdf')}
            </Text>
          </TouchableOpacity>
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
  receiptCard: {
    marginHorizontal: 16,
    marginVertical: 20,
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  receiptHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  receiptId: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  receiptDate: {
    fontSize: 14,
    fontWeight: '700',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  routeSection: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  routePoint: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 12,
  },
  routeIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  routeIconText: {
    fontSize: 16,
  },
  routeLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 2,
  },
  routePlace: {
    fontSize: 13,
    fontWeight: '600',
  },
  routeConnector: {
    width: 2,
    height: 30,
    marginLeft: 17,
    marginVertical: 4,
  },
  divider: {
    height: 1,
    marginHorizontal: 16,
  },
  detailsSection: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  detailLabel: {
    fontSize: 12,
  },
  detailValue: {
    fontSize: 12,
    fontWeight: '600',
  },
  driverSection: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  driverCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  driverAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  driverInitial: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F1F1F',
  },
  driverName: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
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
  fareSection: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  fareRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  fareLabel: {
    fontSize: 13,
  },
  fareValue: {
    fontSize: 13,
    fontWeight: '700',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 12,
  },
  totalLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  totalValue: {
    fontSize: 16,
    fontWeight: '700',
  },
  footerSection: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  footerLabel: {
    fontSize: 12,
  },
  footerValue: {
    fontSize: 12,
    fontWeight: '600',
  },
  categorySection: {
    marginHorizontal: 16,
    marginVertical: 20,
  },
  categoryTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 12,
  },
  categoryButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  categoryButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  categoryButtonActive: {
    borderRadius: 8,
  },
  categoryButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  actionButtons: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '700',
  },
  bottomSpacer: {
    height: 20,
  },
});
