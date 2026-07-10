import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/ThemeProvider';
import { ScreenContainer } from '@/components/ScreenContainer';

interface Contact {
  id: number;
  name: string;
  phone: string;
  relation: string;
}

export function EmergencyContactsScreen({ navigation }: any) {
  const theme = useTheme();
  const { t } = useTranslation('emergencyContacts');
  const [contacts, setContacts] = useState<Contact[]>([
    { id: 1, name: 'John Doe', phone: '+1 (555) 123-4567', relation: t('demoRelation') },
  ]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [relation, setRelation] = useState('');

  const handleAddContact = async () => {
    if (!name || !phone || !relation) {
      Alert.alert(t('errors.genericTitle'), t('errors.missingFieldsMessage'));
      return;
    }

    setLoading(true);
    try {
      const newContact: Contact = {
        id: Date.now(),
        name,
        phone,
        relation,
      };
      setContacts([...contacts, newContact]);
      setName('');
      setPhone('');
      setRelation('');
      setShowForm(false);
      Alert.alert(t('successAlert.title'), t('successAlert.message'));
    } catch (error) {
      Alert.alert(t('errors.genericTitle'), t('errors.addFailedMessage'));
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteContact = (id: number) => {
    Alert.alert(
      t('deleteAlert.title'),
      t('deleteAlert.message'),
      [
        { text: t('deleteAlert.cancel'), style: 'cancel' },
        {
          text: t('deleteAlert.delete'),
          style: 'destructive',
          onPress: () => {
            setContacts(contacts.filter((c) => c.id !== id));
          },
        },
      ]
    );
  };

  return (
    <ScreenContainer edges={['top', 'bottom']}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
      >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={[styles.backButton, { color: '#1F1F1F' }]}>
            {t('back')}
          </Text>
        </TouchableOpacity>
        <Text
          style={[
            styles.title,
            { color: '#1F1F1F' },
          ]}
        >
          {t('title')}
        </Text>
      </View>

      {/* Contacts List */}
      <View style={styles.contactsContainer}>
        {contacts.length > 0 ? (
          contacts.map((contact) => (
            <View
              key={contact.id}
              style={[
                styles.contactCard,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                },
              ]}
            >
              <View style={styles.contactInfo}>
                <Text
                  style={[
                    styles.contactName,
                    { color: '#1F1F1F' },
                  ]}
                >
                  {contact.name}
                </Text>
                <Text
                  style={[
                    styles.contactRelation,
                    { color: theme.colors.textSecondary },
                  ]}
                >
                  {contact.relation}
                </Text>
                <Text
                  style={[
                    styles.contactPhone,
                    { color: theme.colors.lime },
                  ]}
                >
                  {contact.phone}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => handleDeleteContact(contact.id)}
              >
                <Text style={styles.deleteButton}>🗑️</Text>
              </TouchableOpacity>
            </View>
          ))
        ) : (
          <View style={styles.emptyState}>
            <Text
              style={[
                styles.emptyText,
                { color: theme.colors.textSecondary },
              ]}
            >
              {t('emptyText')}
            </Text>
          </View>
        )}
      </View>

      {/* Add Contact Form */}
      {showForm ? (
        <View
          style={[
            styles.formCard,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}
        >
          <Text
            style={[
              styles.formTitle,
              { color: '#1F1F1F' },
            ]}
          >
            {t('form.title')}
          </Text>

          <View style={styles.formGroup}>
            <Text
              style={[
                styles.label,
                { color: '#1F1F1F' },
              ]}
            >
              {t('form.name')}
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  borderColor: theme.colors.border,
                  color: '#1F1F1F',
                  backgroundColor: theme.colors.surface,
                },
              ]}
              placeholder={t('form.namePlaceholder')}
              placeholderTextColor={theme.colors.textHint}
              value={name}
              onChangeText={setName}
              editable={!loading}
            />
          </View>

          <View style={styles.formGroup}>
            <Text
              style={[
                styles.label,
                { color: '#1F1F1F' },
              ]}
            >
              {t('form.relation')}
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  borderColor: theme.colors.border,
                  color: '#1F1F1F',
                  backgroundColor: theme.colors.surface,
                },
              ]}
              placeholder={t('form.relationPlaceholder')}
              placeholderTextColor={theme.colors.textHint}
              value={relation}
              onChangeText={setRelation}
              editable={!loading}
            />
          </View>

          <View style={styles.formGroup}>
            <Text
              style={[
                styles.label,
                { color: '#1F1F1F' },
              ]}
            >
              {t('form.phone')}
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  borderColor: theme.colors.border,
                  color: '#1F1F1F',
                  backgroundColor: theme.colors.surface,
                },
              ]}
              placeholder="+1 (555) 123-4567"
              placeholderTextColor={theme.colors.textHint}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              editable={!loading}
            />
          </View>

          <View style={styles.formButtons}>
            <TouchableOpacity
              style={[
                styles.cancelButton,
                { borderColor: theme.colors.border },
              ]}
              onPress={() => {
                setShowForm(false);
                setName('');
                setPhone('');
                setRelation('');
              }}
              disabled={loading}
            >
              <Text
                style={[
                  styles.cancelButtonText,
                  { color: '#1F1F1F' },
                ]}
              >
                {t('form.cancel')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.addContactButton,
                { backgroundColor: theme.colors.lime },
                loading && styles.disabled,
              ]}
              onPress={handleAddContact}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={'#1F1F1F'} />
              ) : (
                <Text
                  style={[
                    styles.addContactButtonText,
                    { color: '#1F1F1F' },
                  ]}
                >
                  {t('form.addContact')}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <TouchableOpacity
          style={[
            styles.addButton,
            { backgroundColor: theme.colors.lime },
          ]}
          onPress={() => setShowForm(true)}
        >
          <Text
            style={[
              styles.addButtonText,
              { color: '#1F1F1F' },
            ]}
          >
            {t('addEmergencyContact')}
          </Text>
        </TouchableOpacity>
      )}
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
  contactsContainer: {
    marginBottom: 24,
    gap: 12,
  },
  contactCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  contactInfo: {
    flex: 1,
  },
  contactName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  contactRelation: {
    fontSize: 13,
    marginBottom: 4,
  },
  contactPhone: {
    fontSize: 13,
    fontWeight: '500',
  },
  deleteButton: {
    fontSize: 20,
  },
  emptyState: {
    paddingVertical: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
  },
  formCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 20,
    marginBottom: 24,
  },
  formTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 20,
  },
  formGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    height: 44,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  formButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
  },
  cancelButton: {
    flex: 1,
    height: 44,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  addContactButton: {
    flex: 1,
    height: 44,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addContactButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  disabled: {
    opacity: 0.7,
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
