import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../theme/ThemeProvider';
import { useSessionStore } from '../../store/session.store';
import { getMessages, sendMessage, markMessagesRead, getTripParticipantProfile, supabase, type Message } from '@companion/shared';
import { Avatar } from '../../components/home/Avatar';
import { translateErrorMessage } from '../../i18n';

export function ChatScreen({ route, navigation }: any) {
  const theme = useTheme();
  const { t } = useTranslation('chat');
  const insets = useSafeAreaInsets();
  const userId = useSessionStore((s) => s.userId);
  const { tripId, participantName: initialName, participantAvatar: initialAvatar } = route.params as {
    tripId: string;
    participantName: string;
    participantAvatar: string | null;
  };

  // The nav params above are a one-time snapshot from whenever this screen
  // was opened. If the other participant changes their name/photo while
  // this chat is already open, that snapshot goes stale - so we refresh it
  // from the DB whenever the screen (re)gains focus.
  const [participantName, setParticipantName] = useState(initialName);
  const [participantAvatar, setParticipantAvatar] = useState(initialAvatar);

  useFocusEffect(
    useCallback(() => {
      getTripParticipantProfile(tripId).then(({ data }) => {
        if (!data) return;
        const freshName = [data.first_name, data.last_name].filter(Boolean).join(' ') || initialName;
        setParticipantName(freshName);
        setParticipantAvatar(data.avatar_url ?? null);
      });
    }, [tripId, initialName])
  );

  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [text, setText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const listRef = useRef<FlatList>(null);

  const loadMessages = useCallback(async () => {
    const response = await getMessages(tripId);
    if (response.data) setMessages(response.data as unknown as Message[]);
    setIsLoading(false);
  }, [tripId]);

  useFocusEffect(
    useCallback(() => {
      loadMessages();
      if (userId) markMessagesRead(tripId, userId);
    }, [loadMessages, tripId, userId])
  );

  useEffect(() => {
    const channel = supabase
      .channel(`chat-${tripId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `trip_id=eq.${tripId}` },
        (payload) => {
          const incoming = payload.new as Message;
          setMessages((prev) => (prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]));
          if (userId && incoming.sender_id !== userId) {
            markMessagesRead(tripId, userId);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [tripId, userId]);

  const handleSend = async () => {
    const body = text.trim();
    if (!body || isSending) return;
    setIsSending(true);
    setText('');
    const response = await sendMessage(tripId, body);
    setIsSending(false);
    if (response.error) {
      const message = (response.error as any)?.message;
      Alert.alert(t('chat.errorTitle'), message ? translateErrorMessage(message) : t('chat.sendErrorFallback'));
      setText(body);
      return;
    }
    if (response.data) {
      setMessages((prev) => (prev.some((m) => m.id === response.data.id) ? prev : [...prev, response.data]));
    }
  };

  const formatTime = (dateString: string) =>
    new Date(dateString).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <View
        style={[
          styles.header,
          { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border, paddingTop: insets.top + 12 },
        ]}
      >
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Text style={[styles.backButton, { color: theme.colors.textPrimary }]}>←</Text>
        </TouchableOpacity>
        <Avatar imageUri={participantAvatar} name={participantName} size={44} showBorder />
        <View style={styles.headerInfo}>
          <Text style={[styles.headerName, { color: theme.colors.textPrimary }]} numberOfLines={1}>
            {participantName}
          </Text>
          <Text style={[styles.headerSubtitle, { color: theme.colors.textSecondary }]} numberOfLines={1}>
            {t('chat.participantRole')}
          </Text>
        </View>
      </View>

      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={theme.colors.lime} />
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
          ListEmptyComponent={
            <View style={styles.centerContainer}>
              <Text style={[styles.emptyIcon, { color: theme.colors.lime }]}>💬</Text>
              <Text style={[styles.emptyText, { color: theme.colors.textPrimary }]}>
                {t('chat.emptyGreeting', { name: participantName })}
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const isOwn = item.sender_id === userId;
            return (
              <View style={[styles.bubbleRow, isOwn ? styles.bubbleRowOwn : styles.bubbleRowOther]}>
                {!isOwn && <Avatar imageUri={participantAvatar} name={participantName} size={32} />}
                <View
                  style={[
                    styles.bubble,
                    { backgroundColor: isOwn ? theme.colors.lime : theme.colors.surface, borderColor: theme.colors.border },
                  ]}
                >
                  <Text style={[styles.bubbleText, { color: isOwn ? '#1F1F1F' : theme.colors.textPrimary }]}>
                    {item.body}
                  </Text>
                  <Text style={[styles.bubbleTime, { color: isOwn ? '#1F1F1F' : theme.colors.textSecondary }]}>
                    {formatTime(item.created_at)}
                  </Text>
                </View>
              </View>
            );
          }}
        />
      )}

      <View
        style={[
          styles.inputRow,
          { borderTopColor: theme.colors.border, backgroundColor: theme.colors.background, paddingBottom: Math.max(insets.bottom, 10) },
        ]}
      >
        <TextInput
          style={[styles.input, { backgroundColor: theme.colors.surface, color: theme.colors.textPrimary, borderColor: theme.colors.border }]}
          placeholder={t('chat.inputPlaceholder')}
          placeholderTextColor={theme.colors.textHint}
          value={text}
          onChangeText={setText}
          multiline
          maxLength={2000}
        />
        <TouchableOpacity
          style={[styles.sendButton, { backgroundColor: theme.colors.lime, opacity: text.trim() && !isSending ? 1 : 0.5 }]}
          onPress={handleSend}
          disabled={!text.trim() || isSending}
        >
          <Text style={styles.sendIcon}>➤</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerInfo: {
    flex: 1,
  },
  headerName: {
    fontSize: 17,
    fontWeight: '700',
    flexShrink: 1,
  },
  headerSubtitle: {
    fontSize: 12,
    marginTop: 1,
  },
  backButton: {
    fontSize: 22,
    fontWeight: '700',
    marginRight: 2,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    flexGrow: 1,
  },
  bubbleRow: {
    marginBottom: 10,
    flexDirection: 'row',
  },
  bubbleRowOwn: {
    justifyContent: 'flex-end',
  },
  bubbleRowOther: {
    justifyContent: 'flex-start',
    gap: 8,
  },
  bubble: {
    maxWidth: '80%',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  bubbleText: {
    fontSize: 14,
    lineHeight: 19,
  },
  bubbleTime: {
    fontSize: 11,
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    maxHeight: 100,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendIcon: {
    fontSize: 16,
    color: '#1F1F1F',
    fontWeight: '700',
  },
});
