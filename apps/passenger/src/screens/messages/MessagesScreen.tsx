import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  FlatList,
  TextInput,
  Alert,
} from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { ScreenContainer } from '@/components/ScreenContainer';

interface Message {
  id: string;
  senderId: string;
  text: string;
  timestamp: string;
  read: boolean;
}

interface Conversation {
  id: string;
  participantName: string;
  participantImage: string;
  participantRating: number;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
  tripId: string;
  isDriver: boolean;
}

const CONVERSATIONS: Conversation[] = [
  {
    id: '1',
    participantName: 'Sarah M. (Driver)',
    participantImage: 'https://api.dicebear.com/7.x/avataaars/png?seed=Sarah&backgroundColor=A4FF00&scale=80',
    participantRating: 4.9,
    lastMessage: 'See you at 2:30 PM at Starbucks!',
    lastMessageTime: '2 min ago',
    unreadCount: 0,
    tripId: '1',
    isDriver: true,
  },
  {
    id: '2',
    participantName: 'Mike J. (Passenger)',
    participantImage: 'https://api.dicebear.com/7.x/avataaars/png?seed=Mike&backgroundColor=A4FF00&scale=80',
    participantRating: 4.8,
    lastMessage: 'Thanks for the ride! Great driver.',
    lastMessageTime: '1 hour ago',
    unreadCount: 0,
    tripId: '3',
    isDriver: false,
  },
  {
    id: '3',
    participantName: 'John D. (Driver)',
    participantImage: 'https://api.dicebear.com/7.x/avataaars/png?seed=John&backgroundColor=A4FF00&scale=80',
    participantRating: 4.8,
    lastMessage: 'On my way! 5 minutes away',
    lastMessageTime: '3 hours ago',
    unreadCount: 1,
    tripId: '2',
    isDriver: true,
  },
];

export function MessagesScreen({ navigation }: any) {
  const theme = useTheme();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredConversations = CONVERSATIONS.filter((conv) =>
    conv.participantName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleOpenConversation = (conversation: Conversation) => {
    navigation.navigate('Conversation', { conversation });
  };

  const handleNewMessage = () => {
    Alert.alert('New Message', 'Select a contact to message', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Browse Contacts', onPress: () => Alert.alert('Contacts', 'Contact list would appear here') },
    ]);
  };

  const renderConversationItem = ({ item }: { item: Conversation }) => (
    <TouchableOpacity
      style={[
        styles.conversationItem,
        {
          backgroundColor: theme.colors.surface,
          borderBottomColor: theme.colors.border,
        },
      ]}
      onPress={() => handleOpenConversation(item)}
    >
      <Image
        source={{ uri: item.participantImage }}
        style={styles.avatar}
      />

      <View style={{ flex: 1 }}>
        <View style={styles.nameRow}>
          <Text style={[styles.participantName, { color: theme.colors.textPrimary }]}>
            {item.participantName}
          </Text>
          <Text style={[styles.timestamp, { color: theme.colors.textSecondary }]}>
            {item.lastMessageTime}
          </Text>
        </View>
        <Text
          style={[
            styles.lastMessage,
            { color: item.unreadCount > 0 ? theme.colors.textPrimary : theme.colors.textSecondary },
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
  );

  return (
    <ScreenContainer edges={['top']}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border }]}>
        <Text style={[styles.headerTitle, { color: theme.colors.textPrimary }]}>
          Messages
        </Text>
        <TouchableOpacity
          style={[styles.newMessageButton, { backgroundColor: theme.colors.lime }]}
          onPress={handleNewMessage}
        >
          <Text style={styles.newMessageButtonText}>✉️</Text>
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      <View style={[styles.searchContainer, { backgroundColor: theme.colors.background }]}>
        <TextInput
          style={[
            styles.searchInput,
            {
              backgroundColor: theme.colors.surface,
              color: theme.colors.textPrimary,
              borderColor: theme.colors.border,
            },
          ]}
          placeholder="Search messages..."
          placeholderTextColor={theme.colors.textHint}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* Conversations List */}
      <FlatList
        data={filteredConversations}
        keyExtractor={(item) => item.id}
        renderItem={renderConversationItem}
        scrollEnabled={true}
        showsVerticalScrollIndicator={true}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={[styles.emptyIcon, { color: theme.colors.lime }]}>
              💬
            </Text>
            <Text style={[styles.emptyText, { color: theme.colors.textPrimary }]}>
              No messages yet
            </Text>
            <TouchableOpacity
              style={[styles.startChatButton, { backgroundColor: theme.colors.lime }]}
              onPress={handleNewMessage}
            >
              <Text style={[styles.startChatButtonText, { color: '#1F1F1F' }]}>
                Start a Conversation
              </Text>
            </TouchableOpacity>
          </View>
        }
      />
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
    fontSize: 28,
    fontWeight: '700',
  },
  newMessageButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  newMessageButtonText: {
    fontSize: 18,
  },
  searchContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  searchInput: {
    height: 40,
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 14,
    borderWidth: 1,
  },
  conversationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: '#A4FF00',
  },
  nameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  participantName: {
    fontSize: 15,
    fontWeight: '700',
  },
  timestamp: {
    fontSize: 12,
  },
  lastMessage: {
    fontSize: 13,
  },
  unreadBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  unreadBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1F1F1F',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 24,
  },
  startChatButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  startChatButtonText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
