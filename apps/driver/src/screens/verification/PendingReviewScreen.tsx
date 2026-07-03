import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { useSessionStore } from '../../store/session.store';

export function PendingReviewScreen({ navigation }: any) {
  const theme = useTheme();
  const verificationStatus = useSessionStore((s) => s.verificationStatus);
  const setSession = useSessionStore((s) => s.setSession);

  useEffect(() => {
    // Simulate polling or realtime subscription to verify status changes
    const checkVerificationInterval = setInterval(async () => {
      // In a real app, this would subscribe to realtime changes on driver_documents
      // For now, we're relying on the parent component's navigation logic to handle transitions
    }, 2000);

    return () => clearInterval(checkVerificationInterval);
  }, []);

  // Auto-advance when verification status changes
  useEffect(() => {
    if (verificationStatus === 'verified') {
      navigation.getParent().navigate('Main');
    }
  }, [verificationStatus, navigation]);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <Text style={styles.icon}>📋</Text>
        </View>

        <Text style={[styles.title, { color: theme.colors.textPrimary }]}>
          Documents Under Review
        </Text>

        <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
          Our team is verifying your documents. This usually takes 24-48 hours.
        </Text>

        <View style={styles.loaderContainer}>
          <ActivityIndicator
            size="large"
            color={theme.colors.lime}
            style={styles.loader}
          />
          <Text style={[styles.loaderText, { color: theme.colors.textSecondary }]}>
            Waiting for review...
          </Text>
        </View>

        <View style={styles.infoBox}>
          <Text style={[styles.infoTitle, { color: theme.colors.textPrimary }]}>
            What happens next?
          </Text>
          <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
            • Your documents will be reviewed by our team{'\n'}
            • You'll receive a notification when approved{'\n'}
            • Once verified, you can start accepting rides
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingVertical: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconContainer: {
    marginBottom: 30,
  },
  icon: {
    fontSize: 80,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
    marginBottom: 40,
  },
  loaderContainer: {
    alignItems: 'center',
    marginBottom: 50,
  },
  loader: {
    marginBottom: 16,
  },
  loaderText: {
    fontSize: 14,
  },
  infoBox: {
    width: '100%',
    paddingHorizontal: 16,
    paddingVertical: 20,
    borderRadius: 12,
    backgroundColor: 'rgba(204, 255, 0, 0.1)',
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 13,
    lineHeight: 20,
  },
});
