import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/ThemeProvider';
import { ScreenContainer } from '@/components/ScreenContainer';

export function PaymentMethodsScreen({ navigation }: any) {
  const theme = useTheme();
  const { t } = useTranslation('payments');
  const [paymentMethods] = useState([
    { id: 1, type: 'Visa', last4: '4242', isDefault: true },
    { id: 2, type: 'Mastercard', last4: '5555', isDefault: false },
  ]);

  return (
    <ScreenContainer edges={['top', 'bottom']}>
      <ScrollView
      contentContainerStyle={styles.contentContainer}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={[styles.backButton, { color: theme.colors.textPrimary }]}>
            {t('methods.back')}
          </Text>
        </TouchableOpacity>
        <Text
          style={[
            styles.title,
            { color: theme.colors.textPrimary },
          ]}
        >
          {t('methods.title')}
        </Text>
      </View>

      {/* Payment Methods */}
      <View style={styles.methodsContainer}>
        {paymentMethods.map((method) => (
          <TouchableOpacity
            key={method.id}
            activeOpacity={0.7}
            onPress={() => {
              Alert.alert(
                t('methods.alerts.detailsTitle'),
                t('methods.alerts.detailsMessage', { type: method.type, last4: method.last4 })
              );
            }}
          >
            <View
              style={[
                styles.methodCard,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: method.isDefault
                    ? theme.colors.lime
                    : theme.colors.border,
                },
              ]}
            >
              <View style={styles.methodInfo}>
                <Text
                  style={[
                    styles.methodType,
                    { color: theme.colors.textPrimary },
                  ]}
                >
                  {method.type === 'Visa' ? '💳' : '💳'} {method.type}
                </Text>
                <Text
                  style={[
                    styles.methodLast4,
                    { color: theme.colors.textSecondary },
                  ]}
                >
                  {t('methods.cardEndingIn', { last4: method.last4 })}
                </Text>
              </View>
              {method.isDefault && (
                <Text
                  style={[
                    styles.defaultBadge,
                    { color: theme.colors.lime },
                  ]}
                >
                  {t('methods.default')}
                </Text>
              )}
            </View>
          </TouchableOpacity>
        ))}
      </View>

      {/* Add Payment Method Button */}
      <TouchableOpacity
        style={[
          styles.addButton,
          { backgroundColor: theme.colors.lime },
        ]}
        onPress={() => {
          Alert.alert(
            t('methods.alerts.addTitle'),
            t('methods.alerts.addMessage')
          );
        }}
      >
        <Text
          style={[
            styles.addButtonText,
            { color: theme.colors.textPrimary },
          ]}
        >
          {t('methods.addPaymentMethod')}
        </Text>
      </TouchableOpacity>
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
    paddingBottom: 40,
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
  methodsContainer: {
    marginBottom: 24,
    gap: 12,
  },
  methodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
  },
  methodInfo: {
    flex: 1,
  },
  methodType: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  methodLast4: {
    fontSize: 14,
  },
  defaultBadge: {
    fontSize: 12,
    fontWeight: '600',
  },
  addButton: {
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
