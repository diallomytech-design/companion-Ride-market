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
import { useTheme } from '@/theme/ThemeProvider';
import { ScreenContainer } from '@/components/ScreenContainer';

interface SavedPlace {
  id: string;
  type: 'home' | 'work' | 'favorite';
  label: string;
  address: string;
  icon: string;
}

const INITIAL_PLACES: SavedPlace[] = [
  {
    id: '1',
    type: 'home',
    label: 'Home',
    address: '123 Main Street, Philadelphia, PA',
    icon: '🏠',
  },
  {
    id: '2',
    type: 'work',
    label: 'Work',
    address: '456 Office Ave, Philadelphia, PA',
    icon: '💼',
  },
  {
    id: '3',
    type: 'favorite',
    label: 'Mom\'s House',
    address: '789 Family Lane, Cherry Hill, NJ',
    icon: '❤️',
  },
];

export function SavedPlacesScreen({ navigation }: any) {
  const theme = useTheme();
  const [places, setPlaces] = useState<SavedPlace[]>(INITIAL_PLACES);

  const handleAddPlace = () => {
    Alert.alert('Add New Place', 'Add a saved location', [
      {
        text: 'Home',
        onPress: () =>
          Alert.prompt('Home Address', 'Enter your home address', (text) => {
            if (text) {
              const newPlace: SavedPlace = {
                id: `${Date.now()}`,
                type: 'home',
                label: 'Home',
                address: text,
                icon: '🏠',
              };
              setPlaces([...places, newPlace]);
            }
          }),
      },
      {
        text: 'Work',
        onPress: () =>
          Alert.prompt('Work Address', 'Enter your work address', (text) => {
            if (text) {
              const newPlace: SavedPlace = {
                id: `${Date.now()}`,
                type: 'work',
                label: 'Work',
                address: text,
                icon: '💼',
              };
              setPlaces([...places, newPlace]);
            }
          }),
      },
      {
        text: 'Favorite',
        onPress: () => {
          Alert.prompt('Favorite Place Name', 'Enter a name for this place', (name) => {
            if (name) {
              Alert.prompt(
                'Address',
                'Enter the address',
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
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const handleDeletePlace = (id: string) => {
    Alert.alert('Delete Place', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => setPlaces(places.filter((p) => p.id !== id)),
      },
    ]);
  };

  const handleEditPlace = (place: SavedPlace) => {
    Alert.prompt(
      'Edit Address',
      'Update the address',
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
              ← Back
            </Text>
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.colors.textPrimary }]}>
            Saved Places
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
            Save your frequently used locations for quick booking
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
              No saved places yet
            </Text>
            <Text style={[styles.emptySubtext, { color: theme.colors.textSecondary }]}>
              Add your home, work, or favorite locations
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
            Add New Place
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
