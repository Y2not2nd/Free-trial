import React, { useEffect, useRef } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text } from 'react-native';
import * as Notifications from 'expo-notifications';
import { useNavigation } from '@react-navigation/native';

import { useAuth } from '../lib/auth-context';
import { api } from '../lib/api';
import { registerForPushNotificationsAsync } from '../lib/notifications';
import AuthScreen from '../screens/AuthScreen';
import TrialListScreen from '../screens/TrialListScreen';
import AddTrialScreen from '../screens/AddTrialScreen';
import TrialDetailScreen from '../screens/TrialDetailScreen';
import SettingsScreen from '../screens/SettingsScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const screenOptions = {
  headerStyle: { backgroundColor: '#0a0a0a' },
  headerTintColor: '#fff',
  headerTitleStyle: { fontWeight: '600' as const },
};

function TabIcon({ label, focused }: { label: string; focused: boolean }) {
  return (
    <Text style={{ color: focused ? '#4f46e5' : '#666', fontSize: 20 }}>
      {label}
    </Text>
  );
}

function HomeTabs() {
  const navigation = useNavigation<any>();
  const responseListener = useRef<Notifications.EventSubscription>();

  useEffect(() => {
    // Register for push notifications and save token
    registerForPushNotificationsAsync().then(token => {
      if (token) {
        api.updateProfile({ expo_push_token: token }).catch(() => {});
      }
    });

    // Handle notification tap -> navigate to trial detail
    responseListener.current = Notifications.addNotificationResponseReceivedListener(response => {
      const trialId = response.notification.request.content.data?.trialId;
      if (trialId) {
        navigation.navigate('TrialDetail', { id: trialId });
      }
    });

    // Check if app was opened by tapping a notification (cold start)
    Notifications.getLastNotificationResponseAsync().then(response => {
      if (response) {
        const trialId = response.notification.request.content.data?.trialId;
        if (trialId) {
          navigation.navigate('TrialDetail', { id: trialId });
        }
      }
    });

    return () => {
      if (responseListener.current) {
        Notifications.removeNotificationSubscription(responseListener.current);
      }
    };
  }, [navigation]);

  return (
    <Tab.Navigator
      screenOptions={{
        tabBarStyle: { backgroundColor: '#0a0a0a', borderTopColor: '#1a1a1a' },
        tabBarActiveTintColor: '#4f46e5',
        tabBarInactiveTintColor: '#666',
        ...screenOptions,
      }}
    >
      <Tab.Screen
        name="Trials"
        component={TrialListScreen}
        options={{
          title: 'My Trials',
          tabBarIcon: ({ focused }) => <TabIcon label="T" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon label="S" focused={focused} />,
        }}
      />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { session, loading } = useAuth();

  if (loading) return null;

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      {!session ? (
        <Stack.Screen name="Auth" component={AuthScreen} options={{ headerShown: false }} />
      ) : (
        <>
          <Stack.Screen name="Home" component={HomeTabs} options={{ headerShown: false }} />
          <Stack.Screen name="AddTrial" component={AddTrialScreen} options={{ title: 'Add Trial' }} />
          <Stack.Screen name="TrialDetail" component={TrialDetailScreen} options={{ title: 'Trial Details' }} />
        </>
      )}
    </Stack.Navigator>
  );
}
