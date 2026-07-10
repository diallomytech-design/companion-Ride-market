import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/ThemeProvider';
import { ScreenContainer } from '@/components/ScreenContainer';
import { Avatar } from '@/components/Avatar';
import { useSessionStore } from '@/store/session.store';
import { getConversations } from '@companion/shared';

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
  driverName: string;
  driverAvatar: string | null;
  route: string;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
}

export function MessagesScreen({ navigation }: any) {
  const theme = useTheme();
  const { t } = useTranslation('chat');
  const userId = useSessionStore((s) => s.userId);

  const [conversations, setConversations] = useState<ConversationRow[]>([]);

  const {
    data: response,
    isLoading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['conversations', userId],
    queryFn: () => getConversations(),
    enabled: !!userId,
    staleTime: 15_000,
  });

  const error = queryError ? (queryError as Error).message : response?.error ? t('conversations.errorFallback') : '';

  useEffect(() => {
    if (!response || response.error) return;
    const rows = (response.data || []) as unknown as RawConversationSummary[];
    setConversations(
      rows.map((row) => ({
        tripId: row.trip_id,
        driverName: [row.other_first_name, row.other_last_name].filter(Boolean).join(' ') || t('conversations.defaultDriverName'),
        driverAvatar: row.other_avatar_url,
        route: `${row.from_location} → ${row.to_location}`,
        lastMessage: row.last_message_body,
        lastMessageTime: row.last_message_created_at,
        unreadCount: row.unread_count,
      }))
    );
  }, [response, t]);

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
    <ScreenContainer edges={['top']}>
      <View style={[styles.header, { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border }]}>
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
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={(item) => item.tripId}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[
                styles.conversationItem,
                { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border },
              ]}
              onPress={() =>
                navigation.navigate('Conversation', {
                  tripId: item.tripId,
                  participantName: item.driverName,
                  participantAvatar: item.driverAvatar,
                })
              }
            >
              <Avatar imageUri={item.driverAvatar} name={item.driverName} size={56} showBorder />

              <View style={{ flex: 1 }}>
                <View style={styles.nameRow}>
                  <Text style={[styles.participantName, { color: theme.colors.textPrimary }]} numberOfLines={1}>
                    {item.driverName}
                  </Text>
                  <Text style={[styles.timestamp, { color: theme.colors.textSecondary }]}>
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
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={[styles.emptyIcon, { color: theme.colors.lime }]}>💬</Text>
              <Text style={[styles.emptyText, { color: theme.colors.textPrimary }]}>{t('conversations.emptyHeading')}</Text>
              <Text style={[styles.emptySubtext, { color: theme.colors.textSecondary }]}>
                {t('conversations.emptySubtext')}
              </Text>
            </View>
          }
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  conversationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  nameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  participantName: {
    fontSize: 16,
    fontWeight: '700',
    flexShrink: 1,
  },
  timestamp: {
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
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 32,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 6,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 13,
    textAlign: 'center',
  },
});
