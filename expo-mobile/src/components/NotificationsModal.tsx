import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';
import { useNearU } from '../context/NearUContext';
import { AppNotification } from '../types/models';

interface NotificationsModalProps {
  visible: boolean;
  onClose: () => void;
  onNavigateTarget: (target: NonNullable<AppNotification['target']>) => void;
}

function iconForType(type: AppNotification['type']): keyof typeof Ionicons.glyphMap {
  if (type === 'message') return 'chatbubble-ellipses';
  if (type === 'viewing') return 'calendar';
  if (type === 'match') return 'people';
  if (type === 'safety') return 'shield-checkmark';
  return 'notifications';
}

export function NotificationsModal({
  visible,
  onClose,
  onNavigateTarget,
}: NotificationsModalProps) {
  const {
    notifications,
    pushNotifyEnabled,
    enableMobileNotifications,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
  } = useNearU();
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleEnable = async () => {
    const res = await enableMobileNotifications();
    if (res === 'granted') setStatusMsg('Mobile push alerts enabled.');
    else setStatusMsg('Permission denied. You can enable it in device Settings.');
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Notifications</Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <Ionicons name="close" size={22} color={COLORS.ink} />
            </Pressable>
          </View>

          <View style={styles.pushRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.pushTitle}>
                {pushNotifyEnabled ? 'Push Notifications Active' : 'Enable Push Notifications'}
              </Text>
              <Text style={styles.pushSub}>
                {pushNotifyEnabled
                  ? 'Alerts enabled for new messages & viewing updates.'
                  : 'Get instant alerts on your phone for messages & tours.'}
              </Text>
            </View>
            <Pressable
              onPress={handleEnable}
              style={[styles.pushBtn, pushNotifyEnabled && styles.pushBtnDone]}
            >
              <Text style={styles.pushBtnText}>
                {pushNotifyEnabled ? 'Enabled' : 'Enable'}
              </Text>
            </Pressable>
          </View>

          {statusMsg ? <Text style={styles.statusMsg}>{statusMsg}</Text> : null}

          {notifications.length > 0 ? (
            <View style={styles.actionRow}>
              <Pressable onPress={markAllNotificationsRead}>
                <Text style={styles.link}>Mark all read</Text>
              </Pressable>
              <Pressable onPress={clearNotifications}>
                <Text style={[styles.link, { color: COLORS.danger }]}>Clear all</Text>
              </Pressable>
            </View>
          ) : null}

          <ScrollView style={styles.list} contentContainerStyle={{ gap: 8, paddingBottom: 24 }}>
            {notifications.length === 0 ? (
              <View style={styles.empty}>
                <Ionicons name="notifications-off-outline" size={34} color={COLORS.mutedInk} />
                <Text style={styles.emptyText}>No notifications yet.</Text>
              </View>
            ) : (
              notifications.map((n) => (
                <Pressable
                  key={n.id}
                  onPress={() => {
                    markNotificationRead(n.id);
                    if (n.target) {
                      onClose();
                      onNavigateTarget(n.target);
                    }
                  }}
                  style={[styles.item, !n.read && styles.itemUnread]}
                >
                  <View style={styles.iconCircle}>
                    <Ionicons name={iconForType(n.type)} size={16} color={COLORS.deepGreen} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemTitle}>{n.title}</Text>
                    <Text style={styles.itemBody}>{n.body}</Text>
                    <Text style={styles.itemTime}>
                      {new Date(n.createdAt).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </Text>
                  </View>
                  {!n.read ? <View style={styles.unreadDot} /> : null}
                </Pressable>
              ))
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    maxHeight: '82%',
    padding: 16,
    gap: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: { fontSize: 18, fontWeight: '900', color: COLORS.ink },
  pushRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.softGreenBg,
    borderRadius: 12,
    padding: 12,
  },
  pushTitle: { fontSize: 13, fontWeight: '800', color: COLORS.deepGreen },
  pushSub: { fontSize: 11, color: COLORS.ink, marginTop: 2 },
  pushBtn: {
    backgroundColor: COLORS.accentGold,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  pushBtnDone: { backgroundColor: COLORS.softGreenBg, borderWidth: 1, borderColor: COLORS.primaryGreen },
  pushBtnText: { color: COLORS.ink, fontSize: 12, fontWeight: '700' },
  statusMsg: { fontSize: 12, color: COLORS.deepGreen, fontWeight: '600' },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  link: { fontSize: 12, fontWeight: '700', color: COLORS.deepGreen },
  list: { maxHeight: 380 },
  empty: { alignItems: 'center', paddingVertical: 36, gap: 8 },
  emptyText: { fontSize: 13, color: COLORS.mutedInk, fontWeight: '600' },
  item: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 10,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  itemUnread: {
    backgroundColor: COLORS.softGreenBg,
    borderColor: 'rgba(56, 176, 0, 0.35)',
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemTitle: { fontSize: 13, fontWeight: '700', color: COLORS.ink },
  itemBody: { fontSize: 12, color: COLORS.mutedInk, marginTop: 2 },
  itemTime: { fontSize: 10, color: COLORS.mutedInk, marginTop: 4 },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.primaryGreen,
    marginTop: 6,
  },
});
