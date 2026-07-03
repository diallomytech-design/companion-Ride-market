import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { ScreenContainer } from '@/components/ScreenContainer';

export function PaymentHistoryScreen({ navigation }: any) {
  const theme = useTheme();
  const [transactions] = useState([
    {
      id: 1,
      date: 'Jul 2, 2026',
      description: 'Ride to Airport',
      amount: '18.50',
      status: 'Completed',
    },
    {
      id: 2,
      date: 'Jul 1, 2026',
      description: 'Ride to Downtown',
      amount: '12.30',
      status: 'Completed',
    },
    {
      id: 3,
      date: 'Jun 30, 2026',
      description: 'Ride to Restaurant',
      amount: '8.75',
      status: 'Completed',
    },
  ]);

  return (
    <ScreenContainer edges={['top', 'bottom']}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
      >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={[styles.backButton, { color: theme.colors.textPrimary }]}>
            ← Back
          </Text>
        </TouchableOpacity>
        <Text
          style={[
            styles.title,
            { color: theme.colors.textPrimary },
          ]}
        >
          Payment History
        </Text>
      </View>

      {/* Transactions List */}
      <View style={styles.transactionsContainer}>
        {transactions.length > 0 ? (
          transactions.map((transaction) => (
            <TouchableOpacity
              key={transaction.id}
              activeOpacity={0.7}
              onPress={() => {
                Alert.alert(
                  'Transaction Details',
                  `${transaction.description}\n$${transaction.amount}\nStatus: ${transaction.status}`
                );
              }}
            >
              <View
                style={[
                  styles.transactionCard,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.border,
                  },
                ]}
              >
                <View style={styles.transactionInfo}>
                  <Text
                    style={[
                      styles.transactionDesc,
                      { color: theme.colors.textPrimary },
                    ]}
                  >
                    {transaction.description}
                  </Text>
                  <Text
                    style={[
                      styles.transactionDate,
                      { color: theme.colors.textSecondary },
                    ]}
                  >
                    {transaction.date}
                  </Text>
                </View>
                <View style={styles.transactionAmount}>
                  <Text
                    style={[
                      styles.amount,
                      { color: theme.colors.textPrimary },
                    ]}
                  >
                    ${transaction.amount}
                  </Text>
                  <Text
                    style={[
                      styles.status,
                      { color: '#00C896' },
                    ]}
                  >
                    ✓ {transaction.status}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          ))
        ) : (
          <View style={styles.emptyState}>
            <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
              No transactions yet
            </Text>
          </View>
        )}
      </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    padding: 24,
    paddingBottom: 20,
  },
  header: {
    marginBottom: 32,
  },
  backButton: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
  },
  transactionsContainer: {
    gap: 12,
  },
  transactionCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  transactionInfo: {
    flex: 1,
  },
  transactionDesc: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  transactionDate: {
    fontSize: 13,
  },
  transactionAmount: {
    alignItems: 'flex-end',
  },
  amount: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  status: {
    fontSize: 12,
    fontWeight: '500',
  },
  emptyState: {
    paddingVertical: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
  },
});
