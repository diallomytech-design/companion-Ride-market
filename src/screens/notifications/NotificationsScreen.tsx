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

interface Notification {
  id: string;
  type: 'trip' | 'driver' | 'promo' | 'system';
  icon: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  actionLabel?: string;
}

const NOTIFICATIONS: Notification[] = [
  {
    id: '1',
    type: 'driver',
    icon: '🚗',
    title: 'Driver Arriving Soon',
    message: 'Sarah Miller is 5 minutes away. Be ready at the pickup location.',
    timestamp: '2 min ago',
    read: false,
    actionLabel: 'Track Driver',
  },
  {
    id: '2',
    type: 'trip',
    icon: '✓',
    title: 'Trip Completed',
    message: 'Your ride to Baltimore is complete. Total cost: $45.50',
    timestamp: '1 hour ago',
    read: false,
    actionLabel: 'Rate Trip',
  },
  {
    id: '3',
    type: 'promo',
    icon: '🎉',
    title: 'Special Offer',
    message: 'Get 25% off your next ride with code SUMMER25',
    timestamp: '3 hours ago',
    read: true,
    actionLabel: 'Apply Code',
  },
  {
    id: '4',
    type: 'system',
    icon: '🔔',
    title: 'Enable Notifications',
    message: 'Turn on notifications to get real-time updates about your rides',
    timestamp: 'Yesterday',
    read: true,
  },
  {
    id: '5',
    type: 'trip',
    icon: '⭐',
    title: 'Rate Your Driver',
    message: 'How was your experience with Mike Johnson? Leave a review.',
    timestamp: '2 days ago',
    read: true,
    actionLabel: 'Rate Now',
  },
];

export function NotificationsScreen({ navigation }: any) {
  const theme = useTheme();
  const [notifications, setNotifications] = useState<Notification[]>(NOTIFICATIONS);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const handleMarkAsRead = (id: string) => {
    setNotifications(
      notifications.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const handleDeleteNotification = (id: string) => {
    setNotifications(notifications.filter((n) => n.id !== id));
  };

  const handleClearAll = () => {
    Alert.alert('Clear All', 'Delete all notifications?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => setNotifications([]),
      },
    ]);
  };

  const filteredNotifications =
    filter === 'unread' ? notifications.filter((n) => !n.read) : notifications;

  const unreadCount = notifications.filter((n) => !n.read).length;

  const renderNotification = ({ item }: { item: Notification }) => (
    <TouchableOpacity
      style={[
        styles.notificationItem,
        {
          backgroundColor: item.read ? theme.colors.background : theme.colors.surface,
          borderLeftColor: item.read ? theme.colors.border : theme.colors.lime,
          borderBottomColor: theme.colors.border,
        },
      ]}
      onPress={() => handleMarkAsRead(item.id)}
    >
      <Text style={styles.icon}>{item.icon}</Text>

      <View style={{ flex: 1 }}>
        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: theme.colors.textPrimary }]}>
            {item.title}
          </Text>
          {!item.read && (
            <View
              style={[
                styles.unreadDot,
                { backgroundColor: theme.colors.lime },
              ]}
            />
          )}
        </View>
        <Text
          style={[
            styles.message,
            { color: theme.colors.textSecondary },
          ]}
          numberOfLines={2}
        >
          {item.message}
        </Text>
        <Text style={[styles.timestamp, { color: theme.colors.textHint }]}>
          {item.timestamp}
        </Text>
      </View>

      <View style={styles.notificationActions}>
        {item.actionLabel && (
          <TouchableOpacity
            style={[
              styles.actionButton,
              { backgroundColor: theme.colors.lime },
            ]}
            onPress={() =>
              Alert.alert('Action', `Perform: ${item.actionLabel}`)
            }
          >
            <Text style={styles.actionButtonText}>{item.actionLabel}</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          onPress={() => handleDeleteNotification(item.id)}
          activeOpacity={0.7}
        >
          <Text style={[styles.deleteIcon, { color: theme.colors.textSecondary }]}>
            ✕
          </Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  return (
    <ScreenContainer edges={['top', 'bottom']}>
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
        <View style={styles.headerTitle}>
          <Text style={[styles.title, { color: theme.colors.textPrimary }]}>
            Notifications
          </Text>
          {unreadCount > 0 && (
            <View
              style={[
                styles.badgeCount,
                { backgroundColor: theme.colors.error },
              ]}
            >
              <Text style={styles.badgeText}>{unreadCount}</Text>
            </View>
          )}
        </View>
        {notifications.length > 0 && (
          <TouchableOpacity onPress={handleClearAll}>
            <Text style={[styles.clearButton, { color: theme.colors.error }]}>
              Clear All
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Filter Tabs */}
      {notifications.length > 0 && (
        <View style={[styles.filterContainer, { backgroundColor: theme.colors.background }]}>
          <TouchableOpacity
            style={[
              styles.filterTab,
              filter === 'all' && [
                styles.filterTabActive,
                { backgroundColor: theme.colors.lime },
              ],
            ]}
            onPress={() => setFilter('all')}
          >
            <Text
              style={[
                styles.filterTabText,
                filter === 'all'
                  ? { color: '#1F1F1F', fontWeight: '700' }
                  : { color: theme.colors.textSecondary },
              ]}
            >
              All ({notifications.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.filterTab,
              filter === 'unread' && [
                styles.filterTabActive,
                { backgroundColor: theme.colors.lime },
              ],
            ]}
            onPress={() => setFilter('unread')}
          >
            <Text
              style={[
                styles.filterTabText,
                filter === 'unread'
                  ? { color: '#1F1F1F', fontWeight: '700' }
                  : { color: theme.colors.textSecondary },
              ]}
            >
              Unread ({unreadCount})
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Notifications List */}
      {filteredNotifications.length > 0 ? (
        <FlatList
          data={filteredNotifications}
          keyExtractor={(item) => item.id}
          renderItem={renderNotification}
          scrollEnabled={true}
          showsVerticalScrollIndicator={true}
          contentContainerStyle={styles.listContainer}
        />
      ) : (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>🔔</Text>
          <Text
            style={[styles.emptyText, { color: theme.colors.textPrimary }]}
          >
            {filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
          </Text>
          <Text
            style={[
              styles.emptySubtext,
              { color: theme.colors.textSecondary },
            ]}
          >
            {filter === 'unread'
              ? 'Check back later for updates'
              : 'We\'ll notify you about your trips and offers'}
          </Text>
        </View>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  backButton: {
    fontSize: 14,
    fontWeight: '600',
  },
  headerTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
  },
  badgeCount: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    minWidth: 24,
    alignItems: 'center',
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  clearButton: {
    fontSize: 14,
    fontWeight: '600',
  },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  filterTab: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  filterTabActive: {
    borderRadius: 8,
  },
  filterTabText: {
    fontSize: 12,
    fontWeight: '600',
  },
  listContainer: {
    paddingVertical: 12,
  },
  notificationItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderLeftWidth: 4,
    gap: 12,
  },
  icon: {
    fontSize: 28,
    marginTop: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  message: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 6,
  },
  timestamp: {
    fontSize: 11,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  notificationActions: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  actionButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  actionButtonText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1F1F1F',
  },
  deleteIcon: {
    fontSize: 16,
    fontWeight: '600',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
    textAlign: 'center',
  },
});
