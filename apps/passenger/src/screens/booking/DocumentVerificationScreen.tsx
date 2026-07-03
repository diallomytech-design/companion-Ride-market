import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { ScreenContainer } from '@/components/ScreenContainer';

export function DocumentVerificationScreen({ navigation, route }: any) {
  const theme = useTheme();
  const { rideId, driverName, from, to } = route?.params || {};
  const [verified, setVerified] = useState(false);
  const scaleAnim = React.useRef(new Animated.Value(0.8)).current;
  const opacityAnim = React.useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Auto-verify after 3 seconds (simulating admin verification)
    const timer = setTimeout(() => {
      setVerified(true);
      // Animate checkmark
      Animated.parallel([
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
      ]).start();

      // Navigate to payment after 2 more seconds
      const navigationTimer = setTimeout(() => {
        navigation.navigate('Payment', {
          rideId,
          driverName,
          from,
          to,
        });
      }, 2000);

      return () => clearTimeout(navigationTimer);
    }, 3000);

    return () => clearTimeout(timer);
  }, [scaleAnim, opacityAnim, navigation, rideId, driverName, from, to]);

  return (
    <ScreenContainer edges={['top', 'bottom']}>
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        {/* Status Icon */}
        <View style={styles.iconContainer}>
          {verified ? (
            <Animated.View
              style={[
                styles.checkmark,
                {
                  backgroundColor: theme.colors.lime,
                  transform: [{ scale: scaleAnim }],
                  opacity: opacityAnim,
                },
              ]}
            >
              <Text style={styles.checkmarkText}>✓</Text>
            </Animated.View>
          ) : (
            <View style={[styles.spinner, { borderTopColor: theme.colors.lime }]}>
              <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>
                ⏳
              </Text>
            </View>
          )}
        </View>

        {/* Status Text */}
        <Text style={[styles.title, { color: theme.colors.textPrimary }]}>
          {verified ? 'Identity Verified!' : 'Verifying Your Identity'}
        </Text>
        <Text style={[styles.description, { color: theme.colors.textSecondary }]}>
          {verified
            ? 'Your documents have been approved by our team. Proceeding to payment...'
            : 'Our team is reviewing your documents. This usually takes a few seconds.'}
        </Text>

        {/* Status Details */}
        <View
          style={[
            styles.statusBox,
            {
              backgroundColor: theme.colors.surface,
              borderColor: verified ? theme.colors.lime : theme.colors.border,
            },
          ]}
        >
          <View style={styles.statusItem}>
            <Text style={[styles.statusIcon, { color: theme.colors.lime }]}>
              {verified ? '✓' : '⏳'}
            </Text>
            <View>
              <Text style={[styles.statusLabel, { color: theme.colors.textPrimary }]}>
                Document Verification
              </Text>
              <Text style={[styles.statusValue, { color: theme.colors.textSecondary }]}>
                {verified ? 'Approved' : 'Processing...'}
              </Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />

          <View style={styles.statusItem}>
            <Text style={[styles.statusIcon, { color: theme.colors.textSecondary }]}>
              →
            </Text>
            <View>
              <Text style={[styles.statusLabel, { color: theme.colors.textPrimary }]}>
                Next Step
              </Text>
              <Text style={[styles.statusValue, { color: theme.colors.textSecondary }]}>
                Payment Processing
              </Text>
            </View>
          </View>
        </View>

        {/* Info Box */}
        <View
          style={[
            styles.infoBox,
            {
              backgroundColor: theme.colors.lime,
            },
          ]}
        >
          <Text style={styles.infoIcon}>ℹ️</Text>
          <Text style={[styles.infoText, { color: '#1F1F1F' }]}>
            After verification, you'll proceed to secure payment with Stripe.
          </Text>
        </View>

        {/* Timer */}
        {!verified && (
          <Text style={[styles.timerText, { color: theme.colors.textSecondary }]}>
            ⏱️ Verification in progress...
          </Text>
        )}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  iconContainer: {
    marginBottom: 32,
  },
  checkmark: {
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkmarkText: {
    fontSize: 64,
    fontWeight: '700',
    color: '#1F1F1F',
  },
  spinner: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 4,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 12,
    textAlign: 'center',
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 32,
  },
  statusBox: {
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 16,
    paddingHorizontal: 16,
    width: '100%',
    marginBottom: 24,
  },
  statusItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  statusIcon: {
    fontSize: 28,
    fontWeight: '700',
  },
  statusLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 2,
  },
  statusValue: {
    fontSize: 12,
  },
  divider: {
    height: 1,
    marginVertical: 12,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 12,
    marginBottom: 24,
    width: '100%',
  },
  infoIcon: {
    fontSize: 20,
  },
  infoText: {
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  timerText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
