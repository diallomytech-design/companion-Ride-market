import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
} from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { ScreenContainer } from '@/components/ScreenContainer';

interface Transaction {
  id: string;
  type: 'ride' | 'refund' | 'credit_added' | 'promotion';
  description: string;
  amount: number;
  date: string;
  status: 'completed' | 'pending';
}

const TRANSACTIONS: Transaction[] = [
  {
    id: '1',
    type: 'ride',
    description: 'Ride to Baltimore',
    amount: -28,
    date: '3 Jul 2026',
    status: 'completed',
  },
  {
    id: '2',
    type: 'promotion',
    description: 'Summer Promo Code',
    amount: 10,
    date: '2 Jul 2026',
    status: 'completed',
  },
  {
    id: '3',
    type: 'ride',
    description: 'Ride to Washington DC',
    amount: -45,
    date: '28 Jun 2026',
    status: 'completed',
  },
  {
    id: '4',
    type: 'credit_added',
    description: 'Added Credit Card',
    amount: 50,
    date: '25 Jun 2026',
    status: 'completed',
  },
  {
    id: '5',
    type: 'refund',
    description: 'Trip Cancellation Refund',
    amount: 35,
    date: '20 Jun 2026',
    status: 'completed',
  },
];

export function WalletScreen({ navigation }: any) {
  const theme = useTheme();
  const [selectedTab, setSelectedTab] = useState<'overview' | 'history'>('overview');

  // Calculate balance
  const balance = TRANSACTIONS.reduce((sum, t) => sum + t.amount, 0);
  const spent = Math.abs(TRANSACTIONS.filter((t) => t.type === 'ride').reduce((sum, t) => sum + t.amount, 0));
  const credits = TRANSACTIONS.filter((t) => t.type !== 'ride').reduce((sum, t) => sum + t.amount, 0);

  const renderTransaction = ({ item }: { item: Transaction }) => (
    <View
      style={[
        styles.transactionItem,
        {
          backgroundColor: theme.colors.surface,
          borderBottomColor: theme.colors.border,
        },
      ]}
    >
      <Text style={styles.transactionIcon}>
        {item.type === 'ride'
          ? '🚗'
          : item.type === 'refund'
            ? '💰'
            : item.type === 'credit_added'
              ? '💳'
              : '🎁'}
      </Text>

      <View style={{ flex: 1 }}>
        <Text style={[styles.transactionDesc, { color: theme.colors.textPrimary }]}>
          {item.description}
        </Text>
        <Text style={[styles.transactionDate, { color: theme.colors.textSecondary }]}>
          {item.date}
        </Text>
      </View>

      <Text
        style={[
          styles.transactionAmount,
          { color: item.amount > 0 ? theme.colors.lime : theme.colors.textPrimary },
        ]}
      >
        {item.amount > 0 ? '+' : ''} ${Math.abs(item.amount)}
      </Text>
    </View>
  );

  return (
    <ScreenContainer edges={['top']}>
      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
      >
        {/* Header */}
        <View style={[styles.header, { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border }]}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={[styles.backButton, { color: theme.colors.textPrimary }]}>
              ← Back
            </Text>
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.colors.textPrimary }]}>
            Wallet
          </Text>
          <View style={{ width: 50 }} />
        </View>

        {/* Balance Card */}
        <View style={[styles.balanceCard, { backgroundColor: theme.colors.lime }]}>
          <Text style={[styles.balanceLabel, { color: '#1F1F1F' }]}>
            Account Balance
          </Text>
          <Text style={[styles.balanceAmount, { color: '#1F1F1F' }]}>
            ${Math.abs(balance)}
          </Text>
          <Text style={[styles.balanceNote, { color: '#1F1F1F' }]}>
            {balance >= 0 ? 'Ready to book rides' : 'Add funds to continue'}
          </Text>

          <TouchableOpacity
            style={[styles.addFundsButton, { backgroundColor: '#1F1F1F' }]}
          >
            <Text style={[styles.addFundsText, { color: theme.colors.lime }]}>
              + Add Funds
            </Text>
          </TouchableOpacity>
        </View>

        {/* Stats */}
        <View style={styles.statsContainer}>
          <View
            style={[
              styles.statCard,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
            ]}
          >
            <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
              Total Spent
            </Text>
            <Text style={[styles.statValue, { color: theme.colors.textPrimary }]}>
              ${spent}
            </Text>
          </View>

          <View
            style={[
              styles.statCard,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
            ]}
          >
            <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
              Credits Earned
            </Text>
            <Text style={[styles.statValue, { color: theme.colors.lime }]}>
              ${credits}
            </Text>
          </View>
        </View>

        {/* Tab Navigation */}
        <View style={[styles.tabContainer, { backgroundColor: theme.colors.background }]}>
          <TouchableOpacity
            style={[
              styles.tab,
              selectedTab === 'overview' && [
                styles.tabActive,
                { backgroundColor: theme.colors.lime },
              ],
            ]}
            onPress={() => setSelectedTab('overview')}
          >
            <Text
              style={[
                styles.tabText,
                selectedTab === 'overview'
                  ? { color: '#1F1F1F', fontWeight: '700' }
                  : { color: theme.colors.textSecondary },
              ]}
            >
              Overview
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tab,
              selectedTab === 'history' && [
                styles.tabActive,
                { backgroundColor: theme.colors.lime },
              ],
            ]}
            onPress={() => setSelectedTab('history')}
          >
            <Text
              style={[
                styles.tabText,
                selectedTab === 'history'
                  ? { color: '#1F1F1F', fontWeight: '700' }
                  : { color: theme.colors.textSecondary },
              ]}
            >
              History
            </Text>
          </TouchableOpacity>
        </View>

        {/* Content */}
        {selectedTab === 'history' && (
          <FlatList
            data={TRANSACTIONS}
            keyExtractor={(item) => item.id}
            renderItem={renderTransaction}
            scrollEnabled={false}
            contentContainerStyle={styles.listContainer}
          />
        )}

        {selectedTab === 'overview' && (
          <View style={styles.overviewContainer}>
            <View style={[styles.overviewCard, { backgroundColor: theme.colors.surface }]}>
              <Text style={[styles.overviewTitle, { color: theme.colors.textPrimary }]}>
                Payment Methods
              </Text>
              <TouchableOpacity style={styles.paymentMethod}>
                <Text style={styles.paymentIcon}>💳</Text>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.paymentName, { color: theme.colors.textPrimary }]}>
                    Visa •••• 4242
                  </Text>
                  <Text style={[styles.paymentType, { color: theme.colors.textSecondary }]}>
                    Primary
                  </Text>
                </View>
              </TouchableOpacity>
            </View>

            <View style={[styles.overviewCard, { backgroundColor: theme.colors.surface }]}>
              <Text style={[styles.overviewTitle, { color: theme.colors.textPrimary }]}>
                Promotions
              </Text>
              <View style={styles.promotionBox}>
                <Text style={styles.promotionIcon}>🎁</Text>
                <Text style={[styles.promotionText, { color: theme.colors.textPrimary }]}>
                  You have $10 in credits from promotions
                </Text>
              </View>
            </View>
          </View>
        )}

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
  balanceCard: {
    marginHorizontal: 16,
    marginVertical: 20,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
  },
  balanceLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  balanceAmount: {
    fontSize: 40,
    fontWeight: '700',
    marginBottom: 8,
  },
  balanceNote: {
    fontSize: 13,
    marginBottom: 20,
  },
  addFundsButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  addFundsText: {
    fontSize: 14,
    fontWeight: '700',
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 12,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  tabActive: {
    borderRadius: 8,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
  },
  listContainer: {
    paddingVertical: 12,
  },
  transactionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  transactionIcon: {
    fontSize: 24,
  },
  icon: {
    fontSize: 24,
  },
  transactionDesc: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  transactionDate: {
    fontSize: 12,
  },
  transactionAmount: {
    fontSize: 15,
    fontWeight: '700',
  },
  overviewContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 16,
  },
  overviewCard: {
    borderRadius: 12,
    padding: 16,
  },
  overviewTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  paymentMethod: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  paymentIcon: {
    fontSize: 24,
  },
  paymentName: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  paymentType: {
    fontSize: 12,
  },
  promotionBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  promotionIcon: {
    fontSize: 24,
  },
  promotionText: {
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
  },
  bottomSpacer: {
    height: 20,
  },
});
