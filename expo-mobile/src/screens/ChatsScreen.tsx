import React, { useEffect, useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';
import { useNearU } from '../context/NearUContext';
import { RootStackParamList } from '../navigation/AppNavigator';

const QUICK_REPLIES = [
  'Is this unit still available?',
  'Are utilities included in rent?',
  'Can I schedule a viewing this week?',
  'What is the deposit requirement?',
];

export function ChatsScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { user, conversations } = useNearU();

  return (
    <View style={[styles.flex, { paddingTop: Math.max(insets.top, 8) }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Messages</Text>
      </View>

      <FlatList
        data={conversations}
        keyExtractor={(c) => c.conversationId}
        contentContainerStyle={{ padding: 16, gap: 10 }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="chatbubbles-outline" size={40} color={COLORS.mutedInk} />
            <Text style={styles.emptyTitle}>No conversations yet</Text>
            <Text style={styles.emptySub}>Open a listing and tap Message to chat with the landlord.</Text>
          </View>
        }
        renderItem={({ item }) => {
          const otherName = user?.uid === item.landlordId ? item.studentName : item.landlordName;
          return (
            <Pressable
              onPress={() =>
                navigation.navigate('ChatThread', { conversationId: item.conversationId })
              }
              style={styles.convCard}
            >
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{otherName.charAt(0).toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <View style={styles.convTop}>
                  <Text style={styles.convName} numberOfLines={1}>{otherName}</Text>
                  <Text style={styles.convTime}>
                    {new Date(item.updatedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                  </Text>
                </View>
                <Text style={styles.convListing} numberOfLines={1}>{item.listingTitle}</Text>
                <Text style={styles.convLast} numberOfLines={1}>{item.lastMessage}</Text>
              </View>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

export function ChatThreadScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'ChatThread'>>();
  const { user, conversations, sendMessage, markChatRead } = useNearU();

  const conv = conversations.find((c) => c.conversationId === route.params.conversationId);
  const [draft, setDraft] = useState('');
  const listRef = useRef<FlatList>(null);

  useEffect(() => {
    if (conv) markChatRead(conv.conversationId);
  }, [conv?.conversationId, conv?.messages.length, markChatRead]);

  if (!conv) {
    return (
      <View style={[styles.empty, { paddingTop: Math.max(insets.top, 20) }]}>
        <Text style={styles.emptyTitle}>Conversation not found</Text>
      </View>
    );
  }

  const otherName = user?.uid === conv.landlordId ? conv.studentName : conv.landlordName;

  const handleSend = (text?: string) => {
    const body = (text ?? draft).trim();
    if (!body) return;
    sendMessage(conv.conversationId, body);
    if (!text) setDraft('');
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={0}
    >
      <View style={[styles.threadHeader, { paddingTop: Math.max(insets.top, 10) + 6 }]}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color={COLORS.ink} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.threadName} numberOfLines={1}>{otherName}</Text>
          <Text style={styles.threadListing} numberOfLines={1}>{conv.listingTitle}</Text>
        </View>
      </View>

      <Pressable
        onPress={() => navigation.navigate('ListingDetail', { listingId: conv.listingId })}
        style={styles.pinnedBanner}
      >
        <Ionicons name="home-outline" size={16} color={COLORS.deepGreen} />
        <Text style={styles.pinnedText} numberOfLines={1}>{conv.listingTitle}</Text>
        <Text style={styles.pinnedLink}>View</Text>
      </Pressable>

      <FlatList
        ref={listRef}
        data={conv.messages}
        keyExtractor={(m) => m.messageId}
        contentContainerStyle={{ padding: 14, gap: 8 }}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
        renderItem={({ item }) => {
          const isMe = item.senderId === user?.uid;
          return (
            <View style={[styles.bubbleWrap, isMe ? styles.bubbleRight : styles.bubbleLeft]}>
              <View style={[styles.bubble, isMe ? styles.bubbleMe : styles.bubbleThem]}>
                <Text style={[styles.bubbleText, isMe && { color: '#fff' }]}>
                  {item.messageText}
                </Text>
                <Text style={[styles.bubbleTime, isMe && { color: '#D8F3DC' }]}>
                  {new Date(item.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Text>
              </View>
            </View>
          );
        }}
      />

      <View style={[styles.composerArea, { paddingBottom: Math.max(insets.bottom, 8) + 4 }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickRow}>
          {QUICK_REPLIES.map((q) => (
            <Pressable key={q} onPress={() => handleSend(q)} style={styles.quickChip}>
              <Text style={styles.quickChipText}>{q}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.inputRow}>
          <TextInput
            style={styles.chatInput}
            value={draft}
            onChangeText={setDraft}
            placeholder="Write a message..."
            placeholderTextColor="#94A3B8"
          />
          <Pressable onPress={() => handleSend()} style={styles.sendBtn}>
            <Ionicons name="send" size={18} color="#fff" />
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.background },
  header: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: { fontSize: 20, fontWeight: '900', color: COLORS.ink },
  empty: { alignItems: 'center', paddingVertical: 60, gap: 8, paddingHorizontal: 24 },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: COLORS.ink },
  emptySub: { fontSize: 13, color: COLORS.mutedInk, textAlign: 'center' },
  convCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.deepGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#fff', fontSize: 16, fontWeight: '900' },
  convTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  convName: { fontSize: 14, fontWeight: '800', color: COLORS.ink, flex: 1 },
  convTime: { fontSize: 10, color: COLORS.mutedInk, fontWeight: '600' },
  convListing: { fontSize: 11, color: COLORS.primaryGreen, fontWeight: '700' },
  convLast: { fontSize: 12, color: COLORS.mutedInk },
  threadHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  threadName: { fontSize: 15, fontWeight: '800', color: COLORS.ink },
  threadListing: { fontSize: 11, color: COLORS.mutedInk, fontWeight: '600' },
  pinnedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.softGreenBg,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#D1E7C8',
  },
  pinnedText: { flex: 1, fontSize: 12, fontWeight: '700', color: COLORS.deepGreen },
  pinnedLink: { fontSize: 12, fontWeight: '900', color: COLORS.primaryGreen },
  bubbleWrap: { flexDirection: 'row' },
  bubbleRight: { justifyContent: 'flex-end' },
  bubbleLeft: { justifyContent: 'flex-start' },
  bubble: { maxWidth: '80%', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8, gap: 3 },
  bubbleMe: { backgroundColor: COLORS.deepGreen, borderBottomRightRadius: 4 },
  bubbleThem: { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border, borderBottomLeftRadius: 4 },
  bubbleText: { fontSize: 13, color: COLORS.ink, lineHeight: 18 },
  bubbleTime: { fontSize: 9, color: COLORS.mutedInk, alignSelf: 'flex-end' },
  composerArea: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 8,
    gap: 8,
  },
  quickRow: { paddingHorizontal: 12, gap: 6 },
  quickChip: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  quickChipText: { fontSize: 11, fontWeight: '700', color: COLORS.deepGreen },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12 },
  chatInput: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 9,
    fontSize: 13,
    color: COLORS.ink,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primaryGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
