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
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 10) + 6 }]}>
        <Text style={styles.headerTitle}>Messages</Text>
      </View>

      <View style={styles.bodySurface}>
        <FlatList
          data={conversations}
          keyExtractor={(c) => c.conversationId}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}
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
                style={styles.convRow}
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
      <View style={[styles.screen, { paddingTop: Math.max(insets.top, 20), alignItems: 'center', justifyContent: 'center' }]}>
        <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '700' }}>Conversation not found</Text>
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
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={0}
    >
      <View style={[styles.threadHeader, { paddingTop: Math.max(insets.top, 10) + 6 }]}>
        <Pressable onPress={() => navigation.goBack()} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>{otherName}</Text>
      </View>

      <View style={styles.bodySurface}>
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
          contentContainerStyle={{ padding: 16, gap: 10 }}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
          renderItem={({ item }) => {
            const isMe = item.senderId === user?.uid;
            return (
              <View style={[styles.bubbleWrap, isMe ? styles.bubbleRight : styles.bubbleLeft]}>
                <View style={[styles.bubble, isMe ? styles.bubbleMe : styles.bubbleThem]}>
                  <Text style={[styles.bubbleText, isMe ? { color: COLORS.ink } : { color: '#FFFFFF' }]}>
                    {item.messageText}
                  </Text>
                </View>
                <Text style={styles.bubbleTime}>
                  {new Date(item.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Text>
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
              placeholderTextColor={COLORS.mutedInk}
            />
            <Pressable onPress={() => handleSend()} style={styles.sendBtn}>
              <Ionicons name="send" size={18} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.primaryGreen },
  header: {
    backgroundColor: COLORS.primaryGreen,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  threadHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.primaryGreen,
    paddingHorizontal: 12,
    paddingBottom: 12,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { flex: 1, fontSize: 18, fontWeight: '800', color: '#FFFFFF' },
  bodySurface: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  empty: { alignItems: 'center', paddingVertical: 60, gap: 8, paddingHorizontal: 24 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: COLORS.ink },
  emptySub: { fontSize: 13, color: COLORS.mutedInk, textAlign: 'center' },
  convRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.softGreenBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: COLORS.deepGreen, fontSize: 16, fontWeight: '800' },
  convTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  convName: { fontSize: 15, fontWeight: '700', color: COLORS.ink, flex: 1 },
  convTime: { fontSize: 11, color: COLORS.mutedInk },
  convListing: { fontSize: 11, color: COLORS.primaryGreen, fontWeight: '600' },
  convLast: { fontSize: 13, color: COLORS.mutedInk },
  pinnedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.softGreenBg,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  pinnedText: { flex: 1, fontSize: 12, fontWeight: '700', color: COLORS.deepGreen },
  pinnedLink: { fontSize: 12, fontWeight: '700', color: COLORS.deepGreen, textDecorationLine: 'underline' },
  bubbleWrap: { flexDirection: 'column' },
  bubbleRight: { alignItems: 'flex-end' },
  bubbleLeft: { alignItems: 'flex-start' },
  bubble: { maxWidth: '78%', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10 },
  bubbleMe: { backgroundColor: COLORS.accentGold },
  bubbleThem: { backgroundColor: COLORS.ink },
  bubbleText: { fontSize: 14, lineHeight: 19 },
  bubbleTime: { fontSize: 10, color: COLORS.mutedInk, marginTop: 3, paddingHorizontal: 4 },
  composerArea: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  quickRow: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 6,
    backgroundColor: COLORS.background,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  quickChip: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  quickChipText: { fontSize: 12, fontWeight: '600', color: COLORS.ink },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingTop: 10 },
  chatInput: {
    flex: 1,
    height: 44,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 22,
    paddingHorizontal: 16,
    fontSize: 14,
    color: COLORS.ink,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primaryGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
