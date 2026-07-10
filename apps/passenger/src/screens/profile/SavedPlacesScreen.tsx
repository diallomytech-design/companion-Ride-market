import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Alert,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { useTheme } from '@/theme/ThemeProvider';
import { ScreenContainer } from '@/components/ScreenContainer';

interface SavedPlace {
  id: string;
  type: 'home' | 'work' | 'favorite';
  label: string;
  address: string;
  icon: string;
}

function buildInitialPlaces(t: TFunction): SavedPlace[] {
  return [
    {
      id: '1',
      type: 'home',
      label: t('labels.home'),
      address: '123 Main Street, Philadelphia, PA',
      icon: '🏠',
    },
    {
      id: '2',
      type: 'work',
      label: t('labels.work'),
      address: '456 Office Ave, Philadelphia, PA',
      icon: '💼',
    },
    {
      id: '3',
      type: 'favorite',
      label: t('labels.momsHouse'),
      address: '789 Family Lane, Cherry Hill, NJ',
      icon: '❤️',
    },
  ];
}

export function SavedPlacesScreen({ navigation }: any) {
  const theme = useTheme();
  const { t } = useTranslation('savedPlaces');
  const [places, setPlaces] = useState<SavedPlace[]>(() => buildInitialPlaces(t));

  const handleAddPlace = () => {
    Alert.alert(t('addPlaceAlert.title'), t('addPlaceAlert.message'), [
      {
        text: t('addPlaceAlert.home'),
        onPress: () =>
          Alert.prompt(t('homeAddressPrompt.title'), t('homeAddressPrompt.message'), (text) => {
            if (text) {
              const newPlace: SavedPlace = {
                id: `${Date.now()}`,
                type: 'home',
                label: t('labels.home'),
                address: text,
                icon: '🏠',
              };
              setPlaces([...places, newPlace]);
            }
          }),
      },
      {
        text: t('addPlaceAlert.work'),
        onPress: () =>
          Alert.prompt(t('workAddressPrompt.title'), t('workAddressPrompt.message'), (text) => {
            if (text) {
              const newPlace: SavedPlace = {
                id: `${Date.now()}`,
                type: 'work',
                label: t('labels.work'),
                address: text,
                icon: '💼',
              };
              setPlaces([...places, newPlace]);
            }
          }),
      },
      {
        text: t('addPlaceAlert.favorite'),
        onPress: () => {
          Alert.prompt(t('favoriteNamePrompt.title'), t('favoriteNamePrompt.message'), (name) => {
            if (name) {
              Alert.prompt(
                t('addressPrompt.title'),
                t('addressPrompt.message'),
                (address) => {
                  if (address) {
                    const newPlace: SavedPlace = {
                      id: `${Date.now()}`,
                      type: 'favorite',
                      label: name,
                      address: address,
                      icon: '❤️',
                    };
                    setPlaces([...places, newPlace]);
                  }
                }
              );
            }
          });
        },
      },
      { text: t('addPlaceAlert.cancel'), style: 'cancel' },
    ]);
  };

  const handleDeletePlace = (id: string) => {
    Alert.alert(t('deleteAlert.title'), t('deleteAlert.message'), [
      { text: t('deleteAlert.cancel'), style: 'cancel' },
      {
        text: t('deleteAlert.delete'),
        style: 'destructive',
        onPress: () => setPlaces(places.filter((p) => p.id !== id)),
      },
    ]);
  };

  const handleEditPlace = (place: SavedPlace) => {
    Alert.prompt(
      t('editAddressPrompt.title'),
      t('editAddressPrompt.message'),
      (newAddress) => {
        if (newAddress) {
          setPlaces(
            places.map((p) =>
              p.id === place.id ? { ...p, address: newAddress } : p
            )
          );
        }
      },
      'plain-text',
      place.address
    );
  };

  const renderPlace = ({ item }: { item: SavedPlace }) => (
    <View
      style={[
        styles.placeItem,
        {
          backgroundColor: theme.colors.surface,
          borderBottomColor: theme.colors.border,
        },
      ]}
    >
      <Text style={styles.placeIcon}>{item.icon}</Text>

      <View style={{ flex: 1 }}>
        <Text style={[styles.placeLabel, { color: theme.colors.textPrimary }]}>
          {item.label}
        </Text>
        <Text style={[styles.placeAddress, { color: theme.colors.textSecondary }]}>
          {item.address}
        </Text>
      </View>

      <View style={styles.placeActions}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => handleEditPlace(item)}
        >
          <Text style={styles.actionIcon}>✏️</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => handleDeletePlace(item.id)}
        >
          <Text style={styles.actionIcon}>🗑️</Text>
        </TouchableOpacity>
      </View>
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
              {t('back')}
            </Text>
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.colors.textPrimary }]}>
            {t('title')}
          </Text>
          <View style={{ width: 50 }} />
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
          <Text style={[styles.infoIcon, { color: theme.colors.lime }]}>
            📍
          </Text>
          <Text style={[styles.infoText, { color: theme.colors.textPrimary }]}>
            {t('infoText')}
          </Text>
        </View>

        {/* Places List */}
        {places.length > 0 ? (
          <FlatList
            data={places}
            keyExtractor={(item) => item.id}
            renderItem={renderPlace}
            scrollEnabled={false}
            contentContainerStyle={styles.listContainer}
          />
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>📍</Text>
            <Text style={[styles.emptyText, { color: theme.colors.textPrimary }]}>
              {t('emptyText')}
            </Text>
            <Text style={[styles.emptySubtext, { color: theme.colors.textSecondary }]}>
              {t('emptySubtext')}
            </Text>
          </View>
        )}

        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* Add Button */}
      <View
        style={[
          styles.addButtonContainer,
          { backgroundColor: theme.colors.background },
        ]}
      >
        <TouchableOpacity
          style={[styles.addButton, { backgroundColor: theme.colors.lime }]}
          onPress={handleAddPlace}
        >
          <Text style={styles.addButtonIcon}>+</Text>
          <Text style={[styles.addButtonText, { color: '#1F1F1F' }]}>
            {t('addNewPlace')}
          </Text>
        </TouchableOpacity>
      </View>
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
  infoCard: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginVertical: 20,
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    alignItems: 'center',
    gap: 12,
  },
  infoIcon: {
    fontSize: 24,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
  },
  listContainer: {
    paddingVertical: 12,
  },
  placeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  placeIcon: {
    fontSize: 24,
  },
  icon: {
    fontSize: 24,
  },
  placeLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  placeAddress: {
    fontSize: 12,
  },
  placeActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    padding: 8,
  },
  actionIcon: {
    fontSize: 18,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    gap: 12,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
  },
  emptySubtext: {
    fontSize: 13,
  },
  bottomSpacer: {
    height: 20,
  },
  addButtonContainer: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  addButton: {
    flexDirection: 'row',
    paddingVertical: 14,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  addButtonIcon: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F1F1F',
  },
  addButtonText: {
    fontSize: 16,
    fontWeight: '700',
  },
});
