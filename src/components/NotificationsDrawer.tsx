import { useState } from 'react';
import {
  IoCalendarOutline,
  IoChatbubbleEllipsesOutline,
  IoClose,
  IoNotificationsOutline,
  IoPeopleOutline,
  IoShieldCheckmarkOutline,
} from 'react-icons/io5';
import { COLORS } from '../constants/theme';
import { useNearU } from '../context/NearUContext';
import { AppNotification } from '../types/models';
import { PWAInstallButton } from './PWAInstallButton';

interface NotificationsDrawerProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (notification: AppNotification) => void;
}

export function NotificationsDrawer({ open, onClose, onNavigate }: NotificationsDrawerProps) {
  const {
    notifications,
    unreadNotificationCount,
    browserNotifyEnabled,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
    enableBrowserNotifications,
  } = useNearU();
  const [permMsg, setPermMsg] = useState('');

  if (!open) return null;

  const handleEnableBrowser = async () => {
    const result = await enableBrowserNotifications();
    if (result === 'granted') {
      setPermMsg('Push notifications enabled for messages and viewing updates.');
    } else if (result === 'denied') {
      setPermMsg('Notifications are blocked in your device or browser settings.');
    } else {
      setPermMsg(
        'On iPhone/iPad, tap Share → Add to Home Screen first to enable push notifications. On Android, open this link in Chrome.',
      );
    }
    setTimeout(() => setPermMsg(''), 5000);
  };

  const renderIcon = (type: AppNotification['type']) => {
    switch (type) {
      case 'message':
        return <IoChatbubbleEllipsesOutline size={18} color={COLORS.primaryGreen} />;
      case 'viewing':
        return <IoCalendarOutline size={18} color={COLORS.verifiedBlue} />;
      case 'match':
        return <IoPeopleOutline size={18} color={COLORS.accentGoldDark} />;
      case 'safety':
        return <IoShieldCheckmarkOutline size={18} color={COLORS.deepGreen} />;
      default:
        return <IoNotificationsOutline size={18} color={COLORS.mutedInk} />;
    }
  };

  return (
    <div
      className="modal-overlay"
      style={{ alignItems: 'center', padding: 16 }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Notifications"
    >
      <div className="notif-modal" onClick={(e) => e.stopPropagation()}>
        <div className="notif-header">
          <h3 className="modal-title" style={{ margin: 0 }}>
            Notifications {unreadNotificationCount > 0 ? `(${unreadNotificationCount})` : ''}
          </h3>
          <button type="button" onClick={onClose} aria-label="Close notifications">
            <IoClose size={22} color={COLORS.ink} />
          </button>
        </div>

        <div className="notif-controls">
          {!browserNotifyEnabled ? (
            <button type="button" onClick={handleEnableBrowser} className="notif-browser-btn">
              Enable Push Notifications
            </button>
          ) : (
            <span className="notif-enabled-tag">Push notifications active</span>
          )}
          <div style={{ display: 'flex', gap: 10 }}>
            {unreadNotificationCount > 0 && (
              <button type="button" onClick={markAllNotificationsRead} className="notif-link-btn">
                Mark all read
              </button>
            )}
            {notifications.length > 0 && (
              <button type="button" onClick={clearNotifications} className="notif-link-btn danger">
                Clear
              </button>
            )}
          </div>
        </div>

        {permMsg && <p className="notif-perm-msg">{permMsg}</p>}
        <div style={{ marginTop: 8 }}>
          <PWAInstallButton />
        </div>

        <div className="notif-list">
          {notifications.length === 0 ? (
            <p className="empty-text" style={{ margin: '28px 0' }}>
              You’re all caught up! Alerts for messages, viewings, and roommate matches appear here.
            </p>
          ) : (
            notifications.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => {
                  markNotificationRead(n.id);
                  onNavigate(n);
                  onClose();
                }}
                className={`notif-item${n.read ? '' : ' unread'}`}
              >
                <div className="notif-icon">{renderIcon(n.type)}</div>
                <div className="notif-body">
                  <p className="notif-title">{n.title}</p>
                  <p className="notif-text">{n.body}</p>
                  <span className="notif-time">
                    {new Date(n.createdAt).toLocaleString([], {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
