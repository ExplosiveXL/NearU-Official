import { useState } from 'react';
import {
  IoChatbubbleEllipses,
  IoChatbubbleEllipsesOutline,
  IoCompass,
  IoCompassOutline,
  IoHeart,
  IoHeartOutline,
  IoHome,
  IoHomeOutline,
  IoList,
  IoListOutline,
  IoSettings,
  IoSettingsOutline,
} from 'react-icons/io5';
import { NearUProvider, useNearU } from './context/NearUContext';
import { AuthScreen } from './screens/AuthScreen';
import { HomeScreen } from './screens/HomeScreen';
import { ListingsScreen } from './screens/ListingsScreen';
import { SavedListingsScreen } from './screens/SavedListingsScreen';
import { ChatsScreen, ChatThreadScreen } from './screens/ChatsScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { ListingDetailScreen } from './screens/ListingDetailScreen';
import { AddListingScreen } from './screens/AddListingScreen';
import { HubSection, ToolsScreen } from './screens/ToolsScreen';
import { NotificationsDrawer } from './components/NotificationsDrawer';
import { AppNotification } from './types/models';

type TabName = 'Home' | 'Listings' | 'Hub' | 'Saved' | 'Chats' | 'Settings';

type Route =
  | { name: 'MainTabs' }
  | { name: 'ListingDetail'; listingId: string }
  | { name: 'AddListing'; listingId?: string }
  | { name: 'ChatThread'; conversationId: string };

function AppNavigator() {
  const { user, authLoading, syncError, clearSyncError, unreadChatCount } = useNearU();
  const [activeTab, setActiveTab] = useState<TabName>('Home');
  const [hubSection, setHubSection] = useState<HubSection>('roommates');
  const [listingsUniFilter, setListingsUniFilter] = useState<string | undefined>(undefined);
  const [notifOpen, setNotifOpen] = useState(false);
  const [stack, setStack] = useState<Route[]>([{ name: 'MainTabs' }]);

  if (authLoading) {
    return (
      <div className="nearu-loading" aria-label="Loading NearU">
        <div className="nearu-spinner" />
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  const current = stack[stack.length - 1];
  const push = (route: Route) => setStack((prev) => [...prev, route]);
  const pop = () => setStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  const goToHub = (section: HubSection) => {
    setHubSection(section);
    setStack([{ name: 'MainTabs' }]);
    setActiveTab('Hub');
  };

  const handleNotificationNavigate = (n: AppNotification) => {
    if (!n.target) return;
    switch (n.target.kind) {
      case 'listing':
        if (n.target.id) push({ name: 'ListingDetail', listingId: n.target.id });
        break;
      case 'chat':
        if (n.target.id) push({ name: 'ChatThread', conversationId: n.target.id });
        break;
      case 'appointments':
        goToHub('viewings');
        break;
      case 'roommates':
        goToHub('roommates');
        break;
      case 'safety':
        goToHub('safety');
        break;
    }
  };

  const renderScreen = () => {
    switch (current.name) {
      case 'ListingDetail':
        return (
          <ListingDetailScreen
            listingId={current.listingId}
            onBack={pop}
            onEdit={(id) => push({ name: 'AddListing', listingId: id })}
            onOpenChat={(conversationId) => push({ name: 'ChatThread', conversationId })}
            onOpenSafety={() => goToHub('safety')}
          />
        );
      case 'AddListing':
        return <AddListingScreen listingId={current.listingId} onBack={pop} />;
      case 'ChatThread':
        return (
          <ChatThreadScreen
            conversationId={current.conversationId}
            onBack={pop}
            onOpenListing={(listingId) => push({ name: 'ListingDetail', listingId })}
          />
        );
      case 'MainTabs':
      default:
        switch (activeTab) {
          case 'Listings':
            return (
              <ListingsScreen
                initialUniversityId={listingsUniFilter}
                onOpenListing={(listingId) => push({ name: 'ListingDetail', listingId })}
                onAddListing={() => push({ name: 'AddListing' })}
              />
            );
          case 'Hub':
            return (
              <ToolsScreen
                key={hubSection}
                initialSection={hubSection}
                onOpenListing={(listingId) => push({ name: 'ListingDetail', listingId })}
                onOpenSettings={() => setActiveTab('Settings')}
              />
            );
          case 'Saved':
            return (
              <SavedListingsScreen
                onOpenListing={(listingId) => push({ name: 'ListingDetail', listingId })}
              />
            );
          case 'Chats':
            return (
              <ChatsScreen
                onOpenChat={(conversationId) => push({ name: 'ChatThread', conversationId })}
              />
            );
          case 'Settings':
            return <SettingsScreen />;
          case 'Home':
          default:
            return (
              <HomeScreen
                onOpenTab={(tab, uniId) => {
                  if (tab === 'Listings' && uniId) setListingsUniFilter(uniId);
                  setActiveTab(tab);
                }}
                onOpenHub={goToHub}
                onOpenListing={(listingId) => push({ name: 'ListingDetail', listingId })}
                onOpenNotifications={() => setNotifOpen(true)}
              />
            );
        }
    }
  };

  const tabs: { name: TabName; label: string }[] = [
    { name: 'Home', label: 'Home' },
    { name: 'Listings', label: 'Listings' },
    { name: 'Hub', label: 'Hub' },
    { name: 'Saved', label: 'Saved' },
    { name: 'Chats', label: 'Chats' },
    { name: 'Settings', label: 'Profile' },
  ];

  const renderIcon = (name: TabName, focused: boolean) => {
    const size = 21;
    switch (name) {
      case 'Home':
        return focused ? <IoHome size={size} /> : <IoHomeOutline size={size} />;
      case 'Listings':
        return focused ? <IoList size={size} /> : <IoListOutline size={size} />;
      case 'Hub':
        return focused ? <IoCompass size={size} /> : <IoCompassOutline size={size} />;
      case 'Saved':
        return focused ? <IoHeart size={size} /> : <IoHeartOutline size={size} />;
      case 'Chats':
        return focused ? (
          <IoChatbubbleEllipses size={size} />
        ) : (
          <IoChatbubbleEllipsesOutline size={size} />
        );
      case 'Settings':
        return focused ? <IoSettings size={size} /> : <IoSettingsOutline size={size} />;
    }
  };

  return (
    <div className="nearu-app">
      {syncError && (
        <div className="nearu-sync-banner" role="alert">
          <span>{syncError}</span>
          <button type="button" onClick={clearSyncError}>
            Dismiss
          </button>
        </div>
      )}

      {renderScreen()}

      {current.name === 'MainTabs' && (
        <nav className="nearu-tabbar" aria-label="Main navigation">
          {tabs.map((tab) => {
            const focused = activeTab === tab.name;
            return (
              <button
                key={tab.name}
                type="button"
                onClick={() => setActiveTab(tab.name)}
                className={`nearu-tab${focused ? ' active' : ''}`}
                aria-current={focused ? 'page' : undefined}
                style={{ position: 'relative' }}
              >
                {renderIcon(tab.name, focused)}
                <span>{tab.label}</span>
                {tab.name === 'Chats' && unreadChatCount > 0 && (
                  <span className="tab-badge">{unreadChatCount > 9 ? '9+' : unreadChatCount}</span>
                )}
              </button>
            );
          })}
        </nav>
      )}

      <NotificationsDrawer
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        onNavigate={handleNotificationNavigate}
      />
    </div>
  );
}

export default function App() {
  return (
    <NearUProvider>
      <AppNavigator />
    </NearUProvider>
  );
}
