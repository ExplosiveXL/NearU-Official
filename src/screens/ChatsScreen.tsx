import { FormEvent, useEffect, useState } from 'react';
import { IoArrowBack, IoArrowForward, IoChevronForward, IoHomeOutline } from 'react-icons/io5';
import { COLORS } from '../constants/theme';
import { NearULogo } from '../components/NearULogo';
import { useNearU } from '../context/NearUContext';

interface ChatsScreenProps {
  onOpenChat: (conversationId: string) => void;
}

export function ChatsScreen({ onOpenChat }: ChatsScreenProps) {
  const { user, conversations, markChatRead } = useNearU();

  return (
    <div className="nearu-screen">
      <header className="nearu-header">
        <NearULogo size={30} lightText />
      </header>
      <div className="nearu-body-surface">
        <div className="nearu-scroll">
          <div className="nearu-content">
            <h2 className="page-title">Messages</h2>
            <p className="hub-sub" style={{ marginBottom: 12 }}>
              In-app messaging synced securely through Appwrite. Viewing requests appear right inside your thread.
            </p>
            {conversations.length > 0 ? (
              conversations.map((item) => {
                const otherName =
                  user?.uid === item.landlordId ? item.studentName : item.landlordName;
                const timeLabel = new Date(item.updatedAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                });
                return (
                  <button
                    key={item.conversationId}
                    type="button"
                    onClick={() => {
                      markChatRead(item.conversationId);
                      onOpenChat(item.conversationId);
                    }}
                    className="chat-row"
                  >
                    <div className="chat-avatar">{otherName.slice(0, 1).toUpperCase()}</div>
                    <div className="chat-row-body">
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                        <p className="chat-name">{otherName}</p>
                        <span className="chat-time">{timeLabel}</span>
                      </div>
                      <p className="chat-listing-meta">{item.listingTitle}</p>
                      <p className="chat-last-msg">{item.lastMessage}</p>
                    </div>
                    <IoChevronForward size={18} color={COLORS.mutedInk} />
                  </button>
                );
              })
            ) : (
              <p className="empty-text">No conversations yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

const QUICK_REPLIES = [
  'Is this still available?',
  'Can I schedule a viewing this week?',
  'Are utilities & Wi-Fi included?',
  'What is the security deposit?',
];

interface ChatThreadScreenProps {
  conversationId: string;
  onBack: () => void;
  onOpenListing: (listingId: string) => void;
}

export function ChatThreadScreen({
  conversationId,
  onBack,
  onOpenListing,
}: ChatThreadScreenProps) {
  const { user, conversations, sendMessage, markChatRead } = useNearU();
  const [draft, setDraft] = useState('');

  const conv = conversations.find((c) => c.conversationId === conversationId);

  useEffect(() => {
    markChatRead(conversationId);
  }, [conversationId, conv?.messages.length, markChatRead]);

  if (!conv) {
    return (
      <div className="nearu-screen">
        <header className="nearu-header">
          <button type="button" onClick={onBack} className="nearu-icon-btn" aria-label="Back">
            <IoArrowBack size={22} color="#FFFFFF" />
          </button>
          <span className="nearu-header-title">Conversation</span>
          <div style={{ width: 40 }} />
        </header>
        <div className="nearu-body-surface">
          <p className="empty-text">Conversation not found.</p>
        </div>
      </div>
    );
  }

  const otherName = user?.uid === conv.landlordId ? conv.studentName : conv.landlordName;

  const handleSend = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    sendMessage(conv.conversationId, draft);
    setDraft('');
  };

  return (
    <div className="nearu-screen">
      <header className="nearu-header" style={{ justifyContent: 'flex-start', gap: 8 }}>
        <button type="button" onClick={onBack} className="nearu-icon-btn" aria-label="Back">
          <IoArrowBack size={22} color="#FFFFFF" />
        </button>
        <div style={{ minWidth: 0, flex: 1 }}>
          <p style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#FFFFFF' }}>{otherName}</p>
          <p
            style={{
              margin: 0,
              fontSize: 12,
              color: 'rgba(255,255,255,0.85)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {conv.listingTitle}
          </p>
        </div>
      </header>

      <div className="nearu-body-surface">
        <button
          type="button"
          onClick={() => onOpenListing(conv.listingId)}
          className="chat-listing-banner"
        >
          <IoHomeOutline size={16} color={COLORS.deepGreen} />
          <span>{conv.listingTitle}</span>
          <span className="chat-banner-link">View Property →</span>
        </button>

        <div className="thread-messages">
          {conv.messages.length === 0 ? (
            <p className="empty-text">Start the conversation using a quick reply below.</p>
          ) : (
            conv.messages.map((item) => {
              const isMine = item.senderId === user?.uid;
              return (
                <div key={item.messageId} className={`bubble-wrap ${isMine ? 'mine' : 'other'}`}>
                  <div className={`bubble ${isMine ? 'mine' : 'other'}`}>{item.messageText}</div>
                  <span className="bubble-time">
                    {new Date(item.sentAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              );
            })
          )}
        </div>

        <div className="quick-replies-bar">
          {QUICK_REPLIES.map((qr) => (
            <button
              key={qr}
              type="button"
              onClick={() => sendMessage(conv.conversationId, qr)}
              className="chip"
            >
              {qr}
            </button>
          ))}
        </div>

        <form className="chat-input-bar-wrap" onSubmit={handleSend}>
          <div className="chat-input-bar">
            <input
              type="text"
              className="chat-input"
              placeholder="Send message..."
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            <button type="submit" className="chat-send-btn" aria-label="Send message">
              <IoArrowForward size={20} color="#FFFFFF" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
