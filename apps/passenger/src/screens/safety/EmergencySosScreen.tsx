import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Animated,
} from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { ScreenContainer } from '@/components/ScreenContainer';

interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
  relation: string;
}

const DEFAULT_CONTACTS: EmergencyContact[] = [
  {
    id: '1',
    name: 'Mom',
    phone: '(555) 123-4567',
    relation: 'Family',
  },
  {
    id: '2',
    name: 'Best Friend Sarah',
    phone: '(555) 234-5678',
    relation: 'Friend',
  },
  {
    id: '3',
    name: 'Emergency Services',
    phone: '911',
    relation: 'Police',
  },
];

export function EmergencySosScreen({ navigation }: any) {
  const theme = useTheme();
  const [scaleAnim] = useState(new Animated.Value(1));
  const [contacts, setContacts] = useState<EmergencyContact[]>(DEFAULT_CONTACTS);
  const [sosTriggered, setSosTriggered] = useState(false);

  const handleSosPress = () => {
    setSosTriggered(true);
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 1.1,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();

    Alert.alert(
      '🚨 SOS Activated',
      'Emergency contacts will be notified with your location.\n\nTrip location shared for 5 minutes.',
      [
        {
          text: 'Cancel SOS',
          style: 'cancel',
          onPress: () => setSosTriggered(false),
        },
        {
          text: 'Contact Police',
          onPress: () => Alert.alert('Emergency', 'Contacting emergency services...'),
        },
      ]
    );
  };

  const handleDeleteContact = (id: string) => {
    Alert.alert('Delete Contact', 'Remove this emergency contact?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => setContacts(contacts.filter((c) => c.id !== id)),
      },
    ]);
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
              ← Back
            </Text>
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.colors.textPrimary }]}>
            Safety
          </Text>
          <View style={{ width: 50 }} />
        </View>

        {/* SOS Button */}
        <View style={styles.sosSection}>
          <Text style={[styles.sosLabel, { color: theme.colors.textSecondary }]}>
            EMERGENCY SOS
          </Text>
          <Animated.View
            style={[
              styles.sosButtonContainer,
              {
                transform: [{ scale: scaleAnim }],
              },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.sosButton,
                {
                  backgroundColor: sosTriggered ? theme.colors.error : theme.colors.error,
                  opacity: sosTriggered ? 0.8 : 1,
                },
              ]}
              onPress={handleSosPress}
            >
              <Text style={styles.sosIcon}>🚨</Text>
              <Text style={styles.sosButtonText}>
                {sosTriggered ? 'SOS ACTIVE' : 'TAP FOR SOS'}
              </Text>
            </TouchableOpacity>
          </Animated.View>
          <Text style={[styles.sosDescription, { color: theme.colors.textSecondary }]}>
            Press and hold to trigger emergency. Notifies all emergency contacts with your location.
          </Text>
        </View>

        {/* Status */}
        {sosTriggered && (
          <View
            style={[
              styles.statusCard,
              {
                backgroundColor: theme.colors.error + '20',
                borderColor: theme.colors.error,
              },
            ]}
          >
            <Text style={[styles.statusText, { color: theme.colors.error }]}>
              🔴 SOS ACTIVE - Location shared for 5 minutes
            </Text>
          </View>
        )}

        {/* Safety Features */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: theme.colors.textSecondary }]}>
            SAFETY FEATURES
          </Text>

          <TouchableOpacity
            style={[
              styles.featureCard,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
            ]}
          >
            <Text style={styles.featureIcon}>📍</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.featureTitle, { color: theme.colors.textPrimary }]}>
                Share Trip Details
              </Text>
              <Text style={[styles.featureDesc, { color: theme.colors.textSecondary }]}>
                Share live location with friends & family
              </Text>
            </View>
            <Text style={[styles.featureArrow, { color: theme.colors.textSecondary }]}>→</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.featureCard,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
            ]}
          >
            <Text style={styles.featureIcon}>🤖</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.featureTitle, { color: theme.colors.textPrimary }]}>
                Fake Call
              </Text>
              <Text style={[styles.featureDesc, { color: theme.colors.textSecondary }]}>
                Get an automated call to exit uncomfortable situations
              </Text>
            </View>
            <Text style={[styles.featureArrow, { color: theme.colors.textSecondary }]}>→</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.featureCard,
              { backgroundColor: theme.colors.surface },
            ]}
          >
            <Text style={styles.featureIcon}>🎙️</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.featureTitle, { color: theme.colors.textPrimary }]}>
                Audio Recording
              </Text>
              <Text style={[styles.featureDesc, { color: theme.colors.textSecondary }]}>
                Automatically record trip audio for your safety
              </Text>
            </View>
            <Text style={[styles.featureArrow, { color: theme.colors.textSecondary }]}>→</Text>
          </TouchableOpacity>
        </View>

        {/* Emergency Contacts */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: theme.colors.textSecondary }]}>
            EMERGENCY CONTACTS
          </Text>

          {contacts.map((contact) => (
            <View
              key={contact.id}
              style={[
                styles.contactCard,
                { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.contactName, { color: theme.colors.textPrimary }]}>
                  {contact.name}
                </Text>
                <Text style={[styles.contactPhone, { color: theme.colors.textSecondary }]}>
                  {contact.phone} • {contact.relation}
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.callButton, { backgroundColor: theme.colors.lime }]}
                onPress={() => Alert.alert('Call', `Calling ${contact.name}...`)}
              >
                <Text style={styles.callIcon}>☎️</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => handleDeleteContact(contact.id)}
                style={{ padding: 8 }}
              >
                <Text style={[styles.deleteIcon, { color: theme.colors.error }]}>✕</Text>
              </TouchableOpacity>
            </View>
          ))}

          <TouchableOpacity
            style={[
              styles.addButton,
              { backgroundColor: theme.colors.lime, borderColor: theme.colors.border },
            ]}
          >
            <Text style={styles.addButtonText}>+ Add Emergency Contact</Text>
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
  sosSection: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 16,
  },
  sosLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.5,
    marginBottom: 20,
  },
  sosButtonContainer: {
    marginBottom: 16,
  },
  sosButton: {
    width: 140,
    height: 140,
    borderRadius: 70,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#FF6B6B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  sosIcon: {
    fontSize: 48,
    marginBottom: 8,
  },
  sosButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  sosDescription: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  statusCard: {
    marginHorizontal: 16,
    marginVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    alignItems: 'center',
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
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
  featureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    gap: 12,
  },
  featureIcon: {
    fontSize: 24,
  },
  featureTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  featureDesc: {
    fontSize: 12,
  },
  featureArrow: {
    fontSize: 16,
  },
  contactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  contactName: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  contactPhone: {
    fontSize: 12,
  },
  callButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  callIcon: {
    fontSize: 16,
  },
  deleteIcon: {
    fontSize: 18,
    fontWeight: '600',
  },
  addButton: {
    marginHorizontal: 16,
    marginVertical: 12,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  addButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1F1F1F',
  },
  bottomSpacer: {
    height: 20,
  },
});
