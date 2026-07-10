import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  TextInput,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/ThemeProvider';
import { ScreenContainer } from '@/components/ScreenContainer';

interface ReferralCode {
  code: string;
  reward: number;
  referrals: number;
}

interface ReferredFriend {
  id: string;
  name: string;
  referralDate: string;
  status: 'pending' | 'completed';
  reward: number;
}

export function ReferralScreen({ navigation }: any) {
  const theme = useTheme();
  const { t } = useTranslation('referral');
  const [referralCode] = useState<ReferralCode>({
    code: 'MYTURN25',
    reward: 25,
    referrals: 3,
  });

  const [referredFriends] = useState<ReferredFriend[]>([
    {
      id: '1',
      name: 'John Smith',
      referralDate: 'Jul 1, 2026',
      status: 'completed',
      reward: 25,
    },
    {
      id: '2',
      name: 'Sarah Johnson',
      referralDate: 'Jun 28, 2026',
      status: 'completed',
      reward: 25,
    },
    {
      id: '3',
      name: 'Mike Davis',
      referralDate: 'Jun 20, 2026',
      status: 'pending',
      reward: 0,
    },
  ]);

  const handleCopyCode = () => {
    Alert.alert(t('copiedAlert.title'), t('copiedAlert.message', { code: referralCode.code }));
  };

  const handleShareCode = () => {
    Alert.alert(
      t('shareAlert.title'),
      t('shareAlert.message', { code: referralCode.code, amount: referralCode.reward })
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
            {t('title')}
          </Text>
          <View style={{ width: 50 }} />
        </View>

        {/* Bonus Section */}
        <View
          style={[
            styles.bonusCard,
            { backgroundColor: theme.colors.lime },
          ]}
        >
          <Text style={styles.bonusLabel}>{t('lifetimeEarnings')}</Text>
          <Text style={styles.bonusAmount}>$75</Text>
          <Text style={styles.bonusText}>
            {t('bonusText', { count: referralCode.referrals, amount: referralCode.referrals * referralCode.reward })}
          </Text>
        </View>

        {/* Referral Code */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: theme.colors.textSecondary }]}>
            {t('yourReferralCode')}
          </Text>

          <View
            style={[
              styles.codeCard,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
            ]}
          >
            <View style={styles.codeContainer}>
              <Text style={[styles.codeLabel, { color: theme.colors.textSecondary }]}>
                {t('codeLabel')}
              </Text>
              <Text style={[styles.codeText, { color: theme.colors.lime }]}>
                {referralCode.code}
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.copyButton, { backgroundColor: theme.colors.lime }]}
              onPress={handleCopyCode}
            >
              <Text style={styles.copyButtonText}>{t('copy')}</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.shareButton, { backgroundColor: theme.colors.lime }]}
            onPress={handleShareCode}
          >
            <Text style={styles.shareButtonText}>{t('shareCode')}</Text>
          </TouchableOpacity>
        </View>

        {/* How It Works */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: theme.colors.textSecondary }]}>
            {t('howItWorks')}
          </Text>

          <View
            style={[
              styles.stepCard,
              { backgroundColor: theme.colors.surface, borderLeftColor: theme.colors.lime },
            ]}
          >
            <Text style={styles.stepNumber}>1</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.stepTitle, { color: theme.colors.textPrimary }]}>
                {t('steps.step1.title')}
              </Text>
              <Text style={[styles.stepDesc, { color: theme.colors.textSecondary }]}>
                {t('steps.step1.desc')}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.stepCard,
              { backgroundColor: theme.colors.surface, borderLeftColor: theme.colors.lime },
            ]}
          >
            <Text style={styles.stepNumber}>2</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.stepTitle, { color: theme.colors.textPrimary }]}>
                {t('steps.step2.title')}
              </Text>
              <Text style={[styles.stepDesc, { color: theme.colors.textSecondary }]}>
                {t('steps.step2.desc')}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.stepCard,
              { backgroundColor: theme.colors.surface, borderLeftColor: theme.colors.lime },
            ]}
          >
            <Text style={styles.stepNumber}>3</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.stepTitle, { color: theme.colors.textPrimary }]}>
                {t('steps.step3.title')}
              </Text>
              <Text style={[styles.stepDesc, { color: theme.colors.textSecondary }]}>
                {t('steps.step3.desc')}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.stepCard,
              { backgroundColor: theme.colors.surface },
            ]}
          >
            <Text style={styles.stepNumber}>4</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.stepTitle, { color: theme.colors.textPrimary }]}>
                {t('steps.step4.title')}
              </Text>
              <Text style={[styles.stepDesc, { color: theme.colors.textSecondary }]}>
                {t('steps.step4.desc', { amount: referralCode.reward })}
              </Text>
            </View>
          </View>
        </View>

        {/* Referred Friends */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: theme.colors.textSecondary }]}>
            {t('referredFriends', { count: referralCode.referrals })}
          </Text>

          {referredFriends.map((friend) => (
            <View
              key={friend.id}
              style={[
                styles.friendCard,
                { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.friendName, { color: theme.colors.textPrimary }]}>
                  {friend.name}
                </Text>
                <Text style={[styles.friendDate, { color: theme.colors.textSecondary }]}>
                  {friend.referralDate}
                </Text>
              </View>

              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor:
                      friend.status === 'completed' ? theme.colors.lime : theme.colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.statusText,
                    {
                      color: friend.status === 'completed' ? '#1F1F1F' : theme.colors.textSecondary,
                    },
                  ]}
                >
                  {friend.status === 'completed' ? `+$${friend.reward}` : t('pending')}
                </Text>
              </View>
            </View>
          ))}
        </View>

        {/* Info Card */}
        <View
          style={[
            styles.infoCard,
            {
              backgroundColor: theme.colors.lime + '15',
              borderColor: theme.colors.lime + '40',
            },
          ]}
        >
          <Text style={styles.infoIcon}>ℹ️</Text>
          <Text style={[styles.infoText, { color: theme.colors.textPrimary }]}>
            {t('infoText')}
          </Text>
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
  bonusCard: {
    marginHorizontal: 16,
    marginVertical: 20,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
  },
  bonusLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1F1F1F',
    marginBottom: 8,
  },
  bonusAmount: {
    fontSize: 40,
    fontWeight: '700',
    color: '#1F1F1F',
    marginBottom: 8,
  },
  bonusText: {
    fontSize: 13,
    color: '#1F1F1F',
  },
  section: {
    marginVertical: 12,
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.5,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  codeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
  },
  codeContainer: {
    flex: 1,
  },
  codeLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  codeText: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 2,
  },
  copyButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  copyButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1F1F1F',
  },
  shareButton: {
    marginHorizontal: 16,
    marginVertical: 12,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  shareButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1F1F1F',
  },
  stepCard: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginVertical: 8,
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderRadius: 12,
    borderLeftWidth: 4,
    gap: 12,
  },
  stepNumber: {
    fontSize: 20,
    fontWeight: '700',
    width: 30,
    textAlign: 'center',
    opacity: 0.5,
  },
  stepTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  stepDesc: {
    fontSize: 12,
  },
  friendCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginVertical: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  friendName: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  friendDate: {
    fontSize: 12,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  infoCard: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginVertical: 20,
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  infoIcon: {
    fontSize: 20,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
  },
  bottomSpacer: {
    height: 20,
  },
});
