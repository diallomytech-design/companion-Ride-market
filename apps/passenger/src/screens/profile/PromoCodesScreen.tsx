import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Alert,
  TextInput,
} from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { ScreenContainer } from '@/components/ScreenContainer';

interface PromoCode {
  id: string;
  code: string;
  description: string;
  discount: string;
  minRide: number;
  expiresIn: string;
  isActive: boolean;
  usageLimit: number;
  used: number;
}

const PROMO_CODES: PromoCode[] = [
  {
    id: '1',
    code: 'SUMMER25',
    description: '25% off all rides this summer',
    discount: '25%',
    minRide: 15,
    expiresIn: '30 days',
    isActive: true,
    usageLimit: 5,
    used: 2,
  },
  {
    id: '2',
    code: 'WELCOME15',
    description: 'Welcome bonus - $15 off first ride',
    discount: '$15',
    minRide: 0,
    expiresIn: '7 days',
    isActive: true,
    usageLimit: 1,
    used: 0,
  },
  {
    id: '3',
    code: 'TRAVEL50',
    description: 'Get $50 in credits on your 5th trip',
    discount: '$50',
    minRide: 100,
    expiresIn: '60 days',
    isActive: false,
    usageLimit: 1,
    used: 0,
  },
  {
    id: '4',
    code: 'FRIDAY20',
    description: '20% off every Friday',
    discount: '20%',
    minRide: 20,
    expiresIn: '90 days',
    isActive: true,
    usageLimit: 8,
    used: 3,
  },
];

export function PromoCodesScreen({ navigation }: any) {
  const theme = useTheme();
  const [promoCode, setPromoCode] = useState('');
  const [appliedCodes, setAppliedCodes] = useState<string[]>([]);

  const handleApplyCode = () => {
    if (!promoCode.trim()) {
      Alert.alert('Error', 'Please enter a promo code');
      return;
    }

    const code = promoCode.toUpperCase();
    const found = PROMO_CODES.find((p) => p.code === code && p.isActive);

    if (!found) {
      Alert.alert('Invalid Code', 'This promo code is invalid or expired');
      return;
    }

    if (found.used >= found.usageLimit) {
      Alert.alert('Limit Reached', 'You have reached the usage limit for this code');
      return;
    }

    if (appliedCodes.includes(code)) {
      Alert.alert('Already Applied', 'This code is already applied');
      return;
    }

    setAppliedCodes([...appliedCodes, code]);
    setPromoCode('');
    Alert.alert('Success', `Promo code ${code} applied! ${found.description}`);
  };

  const handleRemoveCode = (code: string) => {
    setAppliedCodes(appliedCodes.filter((c) => c !== code));
  };

  const renderPromoCode = ({ item }: { item: PromoCode }) => (
    <View
      style={[
        styles.promoCard,
        {
          backgroundColor: theme.colors.surface,
          borderColor: item.isActive ? theme.colors.lime : theme.colors.border,
          borderLeftWidth: 4,
        },
      ]}
    >
      <View style={styles.promoHeader}>
        <View style={styles.codeSection}>
          <Text style={[styles.promoCode, { color: theme.colors.lime }]}>
            {item.code}
          </Text>
          {!item.isActive && (
            <View style={[styles.expiredBadge, { backgroundColor: theme.colors.error }]}>
              <Text style={styles.expiredBadgeText}>Expired</Text>
            </View>
          )}
        </View>
        <View style={styles.discountBadge}>
          <Text style={[styles.discountAmount, { color: theme.colors.lime }]}>
            {item.discount}
          </Text>
        </View>
      </View>

      <Text style={[styles.promoDescription, { color: theme.colors.textPrimary }]}>
        {item.description}
      </Text>

      <View style={styles.promoDetails}>
        <View style={styles.detailItem}>
          <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>
            Min. Ride
          </Text>
          <Text style={[styles.detailValue, { color: theme.colors.textPrimary }]}>
            ${item.minRide}
          </Text>
        </View>
        <View style={styles.detailItem}>
          <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>
            Expires In
          </Text>
          <Text style={[styles.detailValue, { color: theme.colors.textPrimary }]}>
            {item.expiresIn}
          </Text>
        </View>
        <View style={styles.detailItem}>
          <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>
            Uses Left
          </Text>
          <Text style={[styles.detailValue, { color: theme.colors.textPrimary }]}>
            {item.usageLimit - item.used}/{item.usageLimit}
          </Text>
        </View>
      </View>

      {item.isActive && (
        <TouchableOpacity
          style={[styles.applyButton, { backgroundColor: theme.colors.lime }]}
          onPress={() => {
            if (!appliedCodes.includes(item.code)) {
              handleApplyCode();
              setPromoCode(item.code);
            }
          }}
        >
          <Text style={[styles.applyButtonText, { color: '#1F1F1F' }]}>
            {appliedCodes.includes(item.code) ? '✓ Applied' : 'Apply Code'}
          </Text>
        </TouchableOpacity>
      )}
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
            Promo Codes
          </Text>
          <View style={{ width: 50 }} />
        </View>

        {/* Apply Code Section */}
        <View style={styles.applySection}>
          <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary }]}>
            HAVE A PROMO CODE?
          </Text>
          <View
            style={[
              styles.inputContainer,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <TextInput
              style={[
                styles.promoInput,
                { color: theme.colors.textPrimary },
              ]}
              placeholder="Enter promo code"
              placeholderTextColor={theme.colors.textHint}
              value={promoCode}
              onChangeText={setPromoCode}
              autoCapitalize="characters"
            />
            <TouchableOpacity
              style={[styles.applyInputButton, { backgroundColor: theme.colors.lime }]}
              onPress={handleApplyCode}
            >
              <Text style={styles.applyInputButtonText}>+</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Applied Codes */}
        {appliedCodes.length > 0 && (
          <View style={styles.appliedSection}>
            <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary }]}>
              APPLIED CODES
            </Text>
            <View style={styles.appliedCodesList}>
              {appliedCodes.map((code) => (
                <View
                  key={code}
                  style={[
                    styles.appliedCodeItem,
                    {
                      backgroundColor: theme.colors.lime + '20',
                      borderColor: theme.colors.lime + '50',
                    },
                  ]}
                >
                  <Text style={[styles.appliedCode, { color: theme.colors.lime }]}>
                    ✓ {code}
                  </Text>
                  <TouchableOpacity
                    onPress={() => handleRemoveCode(code)}
                  >
                    <Text style={[styles.removeCode, { color: theme.colors.error }]}>
                      ✕
                    </Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Available Codes */}
        <View style={styles.availableSection}>
          <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary }]}>
            AVAILABLE OFFERS
          </Text>
          <FlatList
            data={PROMO_CODES}
            keyExtractor={(item) => item.id}
            renderItem={renderPromoCode}
            scrollEnabled={false}
            contentContainerStyle={styles.listContainer}
          />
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
  applySection: {
    paddingHorizontal: 16,
    paddingVertical: 20,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  inputContainer: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
  },
  promoInput: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    fontWeight: '600',
  },
  applyInputButton: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  applyInputButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F1F1F',
  },
  appliedSection: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  appliedCodesList: {
    gap: 8,
  },
  appliedCodeItem: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  appliedCode: {
    fontSize: 14,
    fontWeight: '700',
  },
  removeCode: {
    fontSize: 16,
    fontWeight: '700',
  },
  availableSection: {
    paddingHorizontal: 16,
    paddingVertical: 12,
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
  codeSection: {
    flex: 1,
    gap: 8,
  },
  promoCode: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 1,
  },
  expiredBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  expiredBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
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
