import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../theme/ThemeProvider';
import { useSessionStore } from '../../store/session.store';
import { getConversations } from '@companion/shared';
import { Avatar } from '../../components/home/Avatar';

// Raw shape from getConversations: one row per trip, already deduped to the
// latest message server-side, with the other participant's name/avatar and
// an unread count computed by the same RPC.
interface RawConversationSummary {
  trip_id: string;
  from_location: string;
  to_location: string;
  last_message_body: string;
  last_message_created_at: string;
  other_first_name: string | null;
  other_last_name: string | null;
  other_avatar_url: string | null;
  unread_count: number;
}

interface ConversationRow {
  tripId: string;
  passengerName: string;
  passengerAvatar: string | null;
  route: string;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
}

export function ConversationsScreen({ navigation }: any) {
  const theme = useTheme();
  const { t } = useTranslation('chat');
  const insets = useSafeAreaInsets();
  const userId = useSessionStore((s) => s.userId);
  const driverId = useSessionStore((s) => s.driverId);

  const [conversations, setConversations] = useState<ConversationRow[]>([]);

  const {
    data: response,
    isLoading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['conversations', userId],
    queryFn: () => getConversations(),
    enabled: !!userId && !!driverId,
    staleTime: 15_000,
  });

  const error = queryError ? (queryError as Error).message : response?.error ? t('conversations.errorFallback') : '';

  useEffect(() => {
    if (!response || response.error) return;
    const rows = (response.data || []) as unknown as RawConversationSummary[];
    setConversations(
      rows.map((row) => ({
        tripId: row.trip_id,
        passengerName: [row.other_first_name, row.other_last_name].filter(Boolean).join(' ') || t('conversations.defaultPassengerName'),
        passengerAvatar: row.other_avatar_url,
        route: `${row.from_location} → ${row.to_location}`,
        lastMessage: row.last_message_body,
        lastMessageTime: row.last_message_created_at,
        unreadCount: row.unread_count,
      }))
    );
  }, [response, t]);

  // Preserves the original behavior of refreshing whenever this tab regains
  // focus (e.g. after sending/receiving a message in a chat thread), while
  // still benefiting from react-query's cache/staleTime on quick tab-switches.
  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch])
  );

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    if (date.toDateString() === now.toDateString()) {
      return date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
    }
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View
        style={[
          styles.header,
          { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border, paddingTop: insets.top + 16 },
        ]}
      >
        <Text style={[styles.headerTitle, { color: theme.colors.textPrimary }]}>{t('conversations.headerTitle')}</Text>
      </View>

      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={theme.colors.lime} />
        </View>
      ) : error ? (
        <View style={styles.centerContainer}>
          <Text style={[styles.emptyText, { color: theme.colors.error }]}>{error}</Text>
        </View>
      ) : conversations.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={[styles.emptyIcon, { color: theme.colors.lime }]}>💬</Text>
          <Text style={[styles.emptyHeading, { color: theme.colors.textPrimary }]}>{t('conversations.emptyHeading')}</Text>
          <Text style={[styles.emptySubtext, { color: theme.colors.textSecondary }]}>
            {t('conversations.emptySubtext')}
          </Text>
        </View>
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={(item) => item.tripId}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.row, { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border }]}
              onPress={() =>
                navigation.navigate('Chat', {
                  tripId: item.tripId,
                  participantName: item.passengerName,
                  participantAvatar: item.passengerAvatar,
                })
              }
            >
              <Avatar imageUri={item.passengerAvatar} name={item.passengerName} size={56} showBorder />
              <View style={styles.rowContent}>
                <View style={styles.rowTop}>
                  <Text style={[styles.name, { color: theme.colors.textPrimary }]} numberOfLines={1}>
                    {item.passengerName}
                  </Text>
                  <Text style={[styles.time, { color: theme.colors.textSecondary }]}>
                    {formatTime(item.lastMessageTime)}
                  </Text>
                </View>
                {!!item.route && (
                  <Text style={[styles.route, { color: theme.colors.textTertiary }]} numberOfLines={1}>
                    {item.route}
                  </Text>
                )}
                <Text
                  style={[
                    styles.lastMessage,
                    {
                      color: item.unreadCount > 0 ? theme.colors.textPrimary : theme.colors.textSecondary,
                      fontWeight: item.unreadCount > 0 ? '600' : '400',
                    },
                  ]}
                  numberOfLines={1}
                >
                  {item.lastMessage}
                </Text>
              </View>
              {item.unreadCount > 0 && (
                <View style={[styles.unreadBadge, { backgroundColor: theme.colors.lime }]}>
                  <Text style={styles.unreadBadgeText}>{item.unreadCount}</Text>
                </View>
              )}
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '700',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 32,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyHeading: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 6,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 13,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
  },
  listContent: {
    paddingBottom: 20,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    gap: 12,
  },
  rowContent: {
    flex: 1,
  },
  rowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    flexShrink: 1,
  },
  time: {
    fontSize: 12,
  },
  route: {
    fontSize: 12,
    marginBottom: 2,
  },
  lastMessage: {
    fontSize: 13,
  },
  unreadBadge: {
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  unreadBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1F1F1F',
  },
});
