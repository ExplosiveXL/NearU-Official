import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { NavigationContainer, NavigatorScreenParams } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS } from '../constants/theme';
import { useNearU } from '../context/NearUContext';
import { AuthScreen } from '../screens/AuthScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { ListingsScreen } from '../screens/ListingsScreen';
import { ToolsScreen } from '../screens/ToolsScreen';
import { SavedListingsScreen } from '../screens/SavedListingsScreen';
import { ChatsScreen, ChatThreadScreen } from '../screens/ChatsScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { ListingDetailScreen } from '../screens/ListingDetailScreen';
import { AddListingScreen } from '../screens/AddListingScreen';

export type HubSection = 'roommates' | 'budget' | 'viewings' | 'safety';

export type MainTabParamList = {
  Home: undefined;
  Listings: { initialUniversityId?: string; viewMode?: 'list' | 'map' } | undefined;
  Hub: { initialSection?: HubSection } | undefined;
  Saved: undefined;
  Chats: undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  ListingDetail: { listingId: string };
  AddListing: { editListingId?: string } | undefined;
  ChatThread: { conversationId: string };
};

const Tab = createBottomTabNavigator<MainTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

function MainTabs() {
  const { unreadChatCount } = useNearU();
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: COLORS.ink,
        tabBarInactiveTintColor: 'rgba(15, 23, 42, 0.55)',
        tabBarStyle: {
          backgroundColor: COLORS.primaryGreen,
          borderTopWidth: 0,
          elevation: 0,
          shadowOpacity: 0,
          height: 60 + Math.max(insets.bottom, 6),
          paddingBottom: Math.max(insets.bottom, 8),
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
        },
        tabBarIcon: ({ color, size, focused }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'home-outline';
          if (route.name === 'Home') iconName = focused ? 'home' : 'home-outline';
          else if (route.name === 'Listings') iconName = focused ? 'list' : 'list-outline';
          else if (route.name === 'Hub') iconName = focused ? 'compass' : 'compass-outline';
          else if (route.name === 'Saved') iconName = focused ? 'heart' : 'heart-outline';
          else if (route.name === 'Chats') iconName = focused ? 'chatbubble-ellipses' : 'chatbubble-ellipses-outline';
          else if (route.name === 'Profile') iconName = focused ? 'settings' : 'settings-outline';
          return <Ionicons name={iconName} size={size - 2} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Listings" component={ListingsScreen} />
      <Tab.Screen name="Hub" component={ToolsScreen} />
      <Tab.Screen name="Saved" component={SavedListingsScreen} />
      <Tab.Screen
        name="Chats"
        component={ChatsScreen}
        options={{
          tabBarBadge: unreadChatCount > 0 ? unreadChatCount : undefined,
          tabBarBadgeStyle: { backgroundColor: COLORS.danger, color: '#fff', fontSize: 10, fontWeight: '800' },
        }}
      />
      <Tab.Screen name="Profile" component={SettingsScreen} />
    </Tab.Navigator>
  );
}

export function AppNavigator() {
  const { user, authLoading, syncError, clearSyncError } = useNearU();
  const insets = useSafeAreaInsets();

  if (authLoading) {
    return (
      <View style={styles.loadingWrap}>
        <ActivityIndicator size="large" color="#FFFFFF" />
      </View>
    );
  }

  return (
    <View style={styles.flex}>
      {syncError ? (
        <View style={[styles.errorBanner, { paddingTop: Math.max(insets.top, 8) + 6 }]}>
          <Ionicons name="alert-circle" size={16} color={COLORS.danger} />
          <Text style={styles.errorText} numberOfLines={2}>
            {syncError}
          </Text>
          <Pressable onPress={clearSyncError} hitSlop={8}>
            <Text style={styles.errorDismiss}>Dismiss</Text>
          </Pressable>
        </View>
      ) : null}

      <NavigationContainer>
        {!user ? (
          <AuthScreen />
        ) : (
          <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="MainTabs" component={MainTabs} />
            <Stack.Screen name="ListingDetail" component={ListingDetailScreen} />
            <Stack.Screen name="AddListing" component={AddListingScreen} />
            <Stack.Screen name="ChatThread" component={ChatThreadScreen} />
          </Stack.Navigator>
        )}
      </NavigationContainer>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.primaryGreen },
  loadingWrap: {
    flex: 1,
    backgroundColor: COLORS.primaryGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderBottomWidth: 1,
    borderBottomColor: '#FECACA',
    paddingHorizontal: 14,
    paddingBottom: 8,
  },
  errorText: {
    flex: 1,
    color: COLORS.danger,
    fontSize: 12,
    fontWeight: '600',
  },
  errorDismiss: {
    color: COLORS.danger,
    fontSize: 12,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
});
