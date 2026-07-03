import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { ScreenContainer } from '@/components/ScreenContainer';

interface Message {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: string;
  isOwn: boolean;
}

interface Conversation {
  id: string;
  participantName: string;
  participantImage: string;
  participantRating: number;
  tripId: string;
  isDriver: boolean;
}

const MOCK_MESSAGES: Message[] = [
  {
    id: '1',
    senderId: '1',
    senderName: 'Sarah M.',
    text: 'Hi! I\'m the driver for your trip tomorrow',
    timestamp: '2:10 PM',
    isOwn: false,
  },
  {
    id: '2',
    senderId: 'you',
    senderName: 'You',
    text: 'Great! What time will you arrive?',
    timestamp: '2:12 PM',
    isOwn: true,
  },
  {
    id: '3',
    senderId: '1',
    senderName: 'Sarah M.',
    text: 'I\'ll pick you up at 2:30 PM at Starbucks',
    timestamp: '2:13 PM',
    isOwn: false,
  },
  {
    id: '4',
    senderId: 'you',
    senderName: 'You',
    text: 'Perfect! See you then 👍',
    timestamp: '2:15 PM',
    isOwn: true,
  },
  {
    id: '5',
    senderId: '1',
    senderName: 'Sarah M.',
    text: 'See you at 2:30 PM at Starbucks!',
    timestamp: '2:20 PM',
    isOwn: false,
  },
];

export function ConversationScreen({ navigation, route }: any) {
  const theme = useTheme();
  const conversation: Conversation = route?.params?.conversation || {};
  const [messages, setMessages] = useState(MOCK_MESSAGES);
  const [messageText, setMessageText] = useState('');
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    // Scroll to bottom when messages update
    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, [messages]);

  const handleSendMessage = () => {
    if (!messageText.trim()) return;

    const newMessage: Message = {
      id: `${messages.length + 1}`,
      senderId: 'you',
      senderName: 'You',
      text: messageText,
      timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      isOwn: true,
    };

    setMessages([...messages, newMessage]);
    setMessageText('');

    // Simulate response
    setTimeout(() => {
      const responses = [
        'Got it!',
        'Sounds good!',
        'See you soon!',
        'Thanks for letting me know',
        'Perfect!',
      ];
      const randomResponse = responses[Math.floor(Math.random() * responses.length)];

      const replyMessage: Message = {
        id: `${messages.length + 2}`,
        senderId: '1',
        senderName: conversation.participantName,
        text: randomResponse,
        timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
        isOwn: false,
      };

      setMessages((prev) => [...prev, replyMessage]);
    }, 1500);
  };

  const renderMessage = ({ item }: { item: Message }) => (
    <View
      style={[
        styles.messageContainer,
        item.isOwn ? styles.ownMessageContainer : styles.otherMessageContainer,
      ]}
    >
      {!item.isOwn && (
        <Image
          source={{ uri: conversation.participantImage }}
          style={styles.messageAvatar}
        />
      )}

      <View
        style={[
          styles.messageBubble,
          {
            backgroundColor: item.isOwn ? theme.colors.lime : theme.colors.surface,
            borderColor: theme.colors.border,
          },
        ]}
      >
        <Text
          style={[
            styles.messageText,
            {
              color: item.isOwn ? '#1F1F1F' : theme.colors.textPrimary,
            },
          ]}
        >
          {item.text}
        </Text>
        <Text
          style={[
            styles.messageTime,
            {
              color: item.isOwn ? '#1F1F1F' : theme.colors.textSecondary,
            },
          ]}
        >
          {item.timestamp}
        </Text>
      </View>
    </View>
  );

  return (
    <ScreenContainer edges={['top']}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={[styles.backButton, { color: theme.colors.textPrimary }]}>← Back</Text>
        </TouchableOpacity>

        <View style={styles.headerInfo}>
          <Text style={[styles.participantName, { color: theme.colors.textPrimary }]}>
            {conversation.participantName}
          </Text>
          <View style={styles.ratingRow}>
            <Text style={styles.ratingStar}>⭐</Text>
            <Text style={[styles.ratingText, { color: theme.colors.textSecondary }]}>
              {conversation.participantRating}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.callButton, { backgroundColor: theme.colors.lime }]}
          onPress={() => alert('Calling ' + conversation.participantName)}
        >
          <Text style={styles.callIcon}>☎️</Text>
        </TouchableOpacity>
      </View>

      {/* Messages */}
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={renderMessage}
        contentContainerStyle={styles.messagesList}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
      />

      {/* Message Input */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={[styles.inputContainer, { backgroundColor: theme.colors.background, borderTopColor: theme.colors.border }]}
      >
        <TextInput
          style={[
            styles.messageInput,
            {
              backgroundColor: theme.colors.surface,
              color: theme.colors.textPrimary,
              borderColor: theme.colors.border,
            },
          ]}
          placeholder="Type a message..."
          placeholderTextColor={theme.colors.textHint}
          value={messageText}
          onChangeText={setMessageText}
          multiline
          maxLength={500}
        />

        <TouchableOpacity
          style={[styles.sendButton, { backgroundColor: theme.colors.lime }]}
          onPress={handleSendMessage}
          disabled={!messageText.trim()}
        >
          <Text style={styles.sendIcon}>📤</Text>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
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
  headerInfo: {
    flex: 1,
  },
  participantName: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 2,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingStar: {
    fontSize: 12,
  },
  ratingText: {
    fontSize: 12,
    fontWeight: '600',
  },
  callButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  callIcon: {
    fontSize: 18,
  },
  messagesList: {
    paddingVertical: 16,
    paddingHorizontal: 16,
    gap: 12,
  },
  messageContainer: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  ownMessageContainer: {
    justifyContent: 'flex-end',
  },
  otherMessageContainer: {
    justifyContent: 'flex-start',
    gap: 8,
  },
  messageAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#A4FF00',
  },
  messageBubble: {
    maxWidth: '80%',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  messageText: {
    fontSize: 14,
    lineHeight: 18,
  },
  messageTime: {
    fontSize: 11,
    marginTop: 4,
  },
  inputContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    gap: 8,
  },
  messageInput: {
    flex: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    maxHeight: 100,
    borderWidth: 1,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendIcon: {
    fontSize: 18,
  },
});
