import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  Share,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/ThemeProvider';
import { ScreenContainer } from '@/components/ScreenContainer';

interface DriverReview {
  id: string;
  passengerName: string;
  rating: number;
  avatar: string;
}

interface DriverStats {
  totalTrips: number;
  yearsActive: number;
  acceptanceRate: number;
  cancellationRate: number;
  avgResponseTime: number;
  completionRate: number;
}

const MOCK_REVIEWS: DriverReview[] = [
  {
    id: '1',
    passengerName: 'Alex J.',
    rating: 5.0,
    avatar: 'https://api.dicebear.com/7.x/avataaars/png?seed=Alex&backgroundColor=A4FF00&scale=80',
  },
  {
    id: '2',
    passengerName: 'Maria S.',
    rating: 5.0,
    avatar: 'https://api.dicebear.com/7.x/avataaars/png?seed=Maria&backgroundColor=A4FF00&scale=80',
  },
  {
    id: '3',
    passengerName: 'James T.',
    rating: 4.0,
    avatar: 'https://api.dicebear.com/7.x/avataaars/png?seed=James&backgroundColor=A4FF00&scale=80',
  },
];

const DRIVER_STATS: DriverStats = {
  totalTrips: 2847,
  yearsActive: 4,
  acceptanceRate: 98,
  cancellationRate: 1,
  avgResponseTime: 2,
  completionRate: 99,
};

export function DriverProfileScreen({ navigation, route }: any) {
  const theme = useTheme();
  const { t } = useTranslation('driverProfile');
  const { driverId = '3' } = route.params || {};
  const [reviewsExpanded, setReviewsExpanded] = useState(false);

  // Mock driver data
  const driver = {
    id: driverId,
    name: 'Maria L.',
    rating: 5.0,
    reviews: 203,
    profileImage: 'https://api.dicebear.com/7.x/avataaars/png?seed=Maria&backgroundColor=A4FF00&scale=80',
    phone: '+1 (555) 234-5678',
    carType: 'Tesla Model 3',
    carLicense: 'PAB 9876',
    carImage: 'https://images.unsplash.com/photo-1560958089-b8a63dd89c94?w=400&h=300&fit=crop',
    aboutMe: t('aboutMe'),
    verified: true,
    backgroundChecked: true,
    insuranceVerified: true,
    responseTime: '2 min',
  };

  const handleCall = () => {
    Alert.alert(t('callAlert.title'), t('callAlert.message', { name: driver.name }), [
      { text: t('callAlert.cancel'), style: 'cancel' },
      { text: t('callAlert.call'), onPress: () => Alert.alert(t('callingAlert.title'), t('callingAlert.message', { phone: driver.phone })) },
    ]);
  };

  const handleMessage = () => {
    navigation.navigate('Messages');
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: t('shareMessage', { name: driver.name, reviews: driver.reviews, rating: driver.rating }),
        title: t('shareTitle', { name: driver.name }),
      });
    } catch (error) {
      Alert.alert(t('shareError.title'), t('shareError.message'));
    }
  };

  const handleReport = () => {
    Alert.alert(
      t('reportAlert.title'),
      t('reportAlert.message'),
      [
        { text: t('reportAlert.cancel'), style: 'cancel' },
        {
          text: t('reportAlert.unsafeDriving'),
          onPress: () => Alert.alert(t('reportSubmittedAlert.title'), t('reportSubmittedAlert.message')),
        },
        {
          text: t('reportAlert.inappropriateBehavior'),
          onPress: () => Alert.alert(t('reportSubmittedAlert.title'), t('reportSubmittedAlert.message')),
        },
        {
          text: t('reportAlert.otherIssue'),
          onPress: () => Alert.alert(t('reportSubmittedAlert.title'), t('reportSubmittedAlert.message')),
        },
      ]
    );
  };

  return (
    <ScreenContainer edges={['top', 'bottom']}>
      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Text style={[styles.backButtonText, { color: theme.colors.lime }]}>{t('back')}</Text>
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.colors.textPrimary }]}>
            {t('title')}
          </Text>
          <TouchableOpacity onPress={handleShare} style={styles.shareButton}>
            <Text style={styles.shareIcon}>↗️</Text>
          </TouchableOpacity>
        </View>

        {/* Driver Header Card */}
        <View style={[styles.headerCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <View style={styles.profileImageContainer}>
            <Image source={{ uri: driver.profileImage }} style={styles.profileImage} />
            {driver.verified && (
              <View style={[styles.verifiedBadge, { backgroundColor: theme.colors.lime }]}>
                <Text style={styles.verifiedIcon}>✓</Text>
              </View>
            )}
          </View>

          <View style={styles.driverInfoContainer}>
            <View style={styles.nameRow}>
              <Text style={[styles.driverName, { color: theme.colors.textPrimary }]}>
                {driver.name}
              </Text>
            </View>

            <View style={styles.ratingSection}>
              <View style={styles.ratingDisplay}>
                <Text style={styles.ratingStars}>⭐ {driver.rating}</Text>
                <Text style={[styles.ratingCount, { color: theme.colors.textSecondary }]}>
                  {t('reviewsSuffix', { count: driver.reviews })}
                </Text>
              </View>
              <View
                style={[
                  styles.responseTimeBadge,
                  { backgroundColor: theme.colors.lime + '20', borderColor: theme.colors.lime },
                ]}
              >
                <Text style={[styles.responseTimeText, { color: theme.colors.lime }]}>
                  ⚡ {driver.responseTime}
                </Text>
              </View>
            </View>

            <Text style={[styles.aboutText, { color: theme.colors.textSecondary }]}>
              {driver.aboutMe}
            </Text>
          </View>
        </View>

        {/* Verification Badges */}
        <View style={styles.badgesSection}>
          <View
            style={[
              styles.badge,
              {
                backgroundColor: theme.colors.lime + '15',
                borderColor: theme.colors.lime,
              },
            ]}
          >
            <Text style={styles.badgeIcon}>🔐</Text>
            <View style={styles.badgeContent}>
              <Text style={[styles.badgeTitle, { color: theme.colors.textPrimary }]}>
                {t('badges.idVerified.title')}
              </Text>
              <Text style={[styles.badgeSubtitle, { color: theme.colors.textSecondary }]}>
                {t('badges.idVerified.subtitle')}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.badge,
              {
                backgroundColor: theme.colors.lime + '15',
                borderColor: theme.colors.lime,
              },
            ]}
          >
            <Text style={styles.badgeIcon}>✓</Text>
            <View style={styles.badgeContent}>
              <Text style={[styles.badgeTitle, { color: theme.colors.textPrimary }]}>
                {t('badges.backgroundChecked.title')}
              </Text>
              <Text style={[styles.badgeSubtitle, { color: theme.colors.textSecondary }]}>
                {t('badges.backgroundChecked.subtitle')}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.badge,
              {
                backgroundColor: theme.colors.lime + '15',
                borderColor: theme.colors.lime,
              },
            ]}
          >
            <Text style={styles.badgeIcon}>🛡️</Text>
            <View style={styles.badgeContent}>
              <Text style={[styles.badgeTitle, { color: theme.colors.textPrimary }]}>
                {t('badges.insuranceVerified.title')}
              </Text>
              <Text style={[styles.badgeSubtitle, { color: theme.colors.textSecondary }]}>
                {t('badges.insuranceVerified.subtitle')}
              </Text>
            </View>
          </View>
        </View>

        {/* Vehicle Information */}
        <View style={[styles.section, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <Text style={[styles.sectionTitle, { color: theme.colors.textPrimary }]}>
            {t('vehicleSection.title')}
          </Text>

          <View style={styles.vehicleImage}>
            <Image
              source={{ uri: driver.carImage }}
              style={{ width: '100%', height: 180, borderRadius: 8 }}
              resizeMode="cover"
            />
          </View>

          <View style={styles.vehicleDetails}>
            <View style={styles.vehicleDetailRow}>
              <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>
                {t('vehicleSection.carModel')}
              </Text>
              <Text style={[styles.detailValue, { color: theme.colors.textPrimary }]}>
                {driver.carType}
              </Text>
            </View>

            <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />

            <View style={styles.vehicleDetailRow}>
              <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>
                {t('vehicleSection.licensePlate')}
              </Text>
              <Text style={[styles.detailValue, { color: theme.colors.textPrimary }]}>
                {driver.carLicense}
              </Text>
            </View>

            <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />

            <View style={styles.vehicleDetailRow}>
              <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>
                {t('vehicleSection.carFeatures')}
              </Text>
              <View style={styles.featureTags}>
                {[t('features.wifi'), t('features.charger'), t('features.ac'), t('features.music')].map((feature, index) => (
                  <View key={index} style={[styles.featureTag, { backgroundColor: theme.colors.lime + '20' }]}>
                    <Text style={[styles.featureTagText, { color: theme.colors.lime }]}>
                      {feature}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          </View>
        </View>

        {/* Driver Statistics */}
        <View style={[styles.statsGrid, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <Text style={[styles.sectionTitle, { color: theme.colors.textPrimary, marginBottom: 12 }]}>
            {t('statsSection.title')}
          </Text>

          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={[styles.statValue, { color: theme.colors.lime }]}>
                {DRIVER_STATS.totalTrips}
              </Text>
              <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
                {t('statsSection.trips')}
              </Text>
            </View>

            <View style={styles.statBox}>
              <Text style={[styles.statValue, { color: theme.colors.lime }]}>
                {DRIVER_STATS.yearsActive}
              </Text>
              <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
                {t('statsSection.yearsActive')}
              </Text>
            </View>

            <View style={styles.statBox}>
              <Text style={[styles.statValue, { color: theme.colors.lime }]}>
                {DRIVER_STATS.acceptanceRate}%
              </Text>
              <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
                {t('statsSection.acceptanceRate')}
              </Text>
            </View>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={[styles.statValue, { color: theme.colors.lime }]}>
                {DRIVER_STATS.completionRate}%
              </Text>
              <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
                {t('statsSection.completionRate')}
              </Text>
            </View>

            <View style={styles.statBox}>
              <Text style={[styles.statValue, { color: theme.colors.lime }]}>
                {DRIVER_STATS.cancellationRate}%
              </Text>
              <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
                {t('statsSection.cancellationRate')}
              </Text>
            </View>

            <View style={styles.statBox}>
              <Text style={[styles.statValue, { color: theme.colors.lime }]}>
                {DRIVER_STATS.avgResponseTime}m
              </Text>
              <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
                {t('statsSection.avgResponse')}
              </Text>
            </View>
          </View>
        </View>

        {/* Reviews Section */}
        <View style={styles.reviewsSection}>
          <TouchableOpacity
            style={[
              styles.reviewsHeader,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
              },
            ]}
            onPress={() => setReviewsExpanded(!reviewsExpanded)}
          >
            <View style={styles.reviewsHeaderContent}>
              <Text style={[styles.sectionTitle, { color: theme.colors.textPrimary }]}>
                {t('reviewsSection.title')}
              </Text>
              <Text style={[styles.reviewsCount, { color: theme.colors.textSecondary }]}>
                {t('reviewsSection.count', { count: MOCK_REVIEWS.length })}
              </Text>
            </View>
            <Text style={{ color: theme.colors.textSecondary }}>
              {reviewsExpanded ? '▼' : '▶'}
            </Text>
          </TouchableOpacity>

          {reviewsExpanded && (
            <View style={styles.reviewsList}>
              {MOCK_REVIEWS.map((review) => (
                <View
                  key={review.id}
                  style={[
                    styles.reviewCard,
                    {
                      backgroundColor: theme.colors.surface,
                      borderColor: theme.colors.border,
                    },
                  ]}
                >
                  <View style={styles.reviewHeader}>
                    <Image source={{ uri: review.avatar }} style={styles.reviewerAvatar} />
                    <View style={{ flex: 1 }}>
                      <View style={styles.reviewerNameRow}>
                        <Text style={[styles.reviewerName, { color: theme.colors.textPrimary }]}>
                          {review.passengerName}
                        </Text>
                        <Text style={styles.reviewRating}>⭐ {review.rating}</Text>
                      </View>
                      <Text style={[styles.reviewDate, { color: theme.colors.textSecondary }]}>
                        {t(`mockReviews.review${review.id}.date`)}
                      </Text>
                    </View>
                  </View>
                  <Text style={[styles.reviewText, { color: theme.colors.textSecondary }]}>
                    {t(`mockReviews.review${review.id}.text`)}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Action Buttons */}
        <View style={styles.actionsSection}>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: theme.colors.lime }]}
            onPress={handleCall}
          >
            <Text style={styles.actionIcon}>📞</Text>
            <Text style={[styles.actionButtonText, { color: '#1F1F1F' }]}>{t('actions.callDriver')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.actionButton,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                borderWidth: 1,
              },
            ]}
            onPress={handleMessage}
          >
            <Text style={styles.actionIcon}>💬</Text>
            <Text style={[styles.actionButtonText, { color: theme.colors.textPrimary }]}>
              {t('actions.message')}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Report Button */}
        <TouchableOpacity
          style={[
            styles.reportButton,
            {
              backgroundColor: theme.colors.error + '10',
              borderColor: theme.colors.error + '30',
            },
          ]}
          onPress={handleReport}
        >
          <Text style={[styles.reportText, { color: theme.colors.error }]}>
            {t('actions.reportIssue')}
          </Text>
        </TouchableOpacity>

        <View style={styles.spacer} />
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backButton: {
    paddingHorizontal: 8,
  },
  backButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  shareButton: {
    paddingHorizontal: 8,
  },
  shareIcon: {
    fontSize: 18,
  },
  headerCard: {
    flexDirection: 'row',
    marginHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    gap: 12,
    marginBottom: 16,
  },
  profileImageContainer: {
    position: 'relative',
  },
  profileImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  verifiedBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  verifiedIcon: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F1F1F',
  },
  driverInfoContainer: {
    flex: 1,
  },
  nameRow: {
    marginBottom: 8,
  },
  driverName: {
    fontSize: 18,
    fontWeight: '700',
  },
  ratingSection: {
    gap: 8,
    marginBottom: 8,
  },
  ratingDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingStars: {
    fontSize: 14,
    fontWeight: '700',
  },
  ratingCount: {
    fontSize: 12,
  },
  responseTimeBadge: {
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignSelf: 'flex-start',
    borderWidth: 1,
  },
  responseTimeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  aboutText: {
    fontSize: 12,
    lineHeight: 16,
  },
  badgesSection: {
    paddingHorizontal: 16,
    marginBottom: 16,
    gap: 12,
  },
  badge: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    gap: 12,
    alignItems: 'center',
  },
  badgeIcon: {
    fontSize: 24,
  },
  badgeContent: {
    flex: 1,
  },
  badgeTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 2,
  },
  badgeSubtitle: {
    fontSize: 11,
  },
  section: {
    marginHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 12,
  },
  vehicleImage: {
    marginBottom: 12,
  },
  vehicleDetails: {
    gap: 0,
  },
  vehicleDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  detailValue: {
    fontSize: 13,
    fontWeight: '700',
  },
  divider: {
    height: 1,
  },
  featureTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: 6,
  },
  featureTag: {
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  featureTagText: {
    fontSize: 11,
    fontWeight: '600',
  },
  statsGrid: {
    marginHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 12,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  reviewsSection: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  reviewsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    marginBottom: 12,
  },
  reviewsHeaderContent: {
    flex: 1,
  },
  reviewsCount: {
    fontSize: 12,
    marginTop: 2,
  },
  reviewsList: {
    gap: 12,
  },
  reviewCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 8,
  },
  reviewerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  reviewerNameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reviewerName: {
    fontSize: 13,
    fontWeight: '700',
  },
  reviewRating: {
    fontSize: 12,
  },
  reviewDate: {
    fontSize: 11,
    marginTop: 2,
  },
  reviewText: {
    fontSize: 12,
    lineHeight: 16,
  },
  actionsSection: {
    paddingHorizontal: 16,
    marginBottom: 16,
    gap: 12,
    flexDirection: 'row',
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
    paddingVertical: 12,
    gap: 8,
  },
  actionIcon: {
    fontSize: 16,
  },
  actionButtonText: {
    fontSize: 13,
    fontWeight: '700',
  },
  reportButton: {
    marginHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 16,
  },
  reportText: {
    fontSize: 13,
    fontWeight: '600',
  },
  spacer: {
    height: 20,
  },
});
