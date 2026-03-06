import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Switch, Alert, ScrollView } from 'react-native';
import { useAuth } from '../lib/auth-context';
import { api } from '../lib/api';

export default function SettingsScreen() {
  const { user, signOut } = useAuth();
  const [notifyPush, setNotifyPush] = useState(true);
  const [notifyEmail, setNotifyEmail] = useState(false);
  const [timezone, setTimezone] = useState('');

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const res = await api.getProfile();
      if (res.data) {
        setNotifyPush(res.data.notify_push);
        setNotifyEmail(res.data.notify_email);
        setTimezone(res.data.timezone);
      }
    } catch {
      // Profile may not exist yet
    }
  };

  const updatePreference = async (key: string, value: boolean) => {
    try {
      await api.updateProfile({ [key]: value });
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to update');
    }
  };

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: signOut },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Account</Text>
        <View style={styles.row}>
          <Text style={styles.label}>Email</Text>
          <Text style={styles.value}>{user?.email}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Timezone</Text>
          <Text style={styles.value}>{timezone || 'Not set'}</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Notifications</Text>
        <View style={styles.switchRow}>
          <Text style={styles.label}>Push Notifications</Text>
          <Switch
            value={notifyPush}
            onValueChange={(v) => { setNotifyPush(v); updatePreference('notify_push', v); }}
            trackColor={{ true: '#4f46e5' }}
          />
        </View>
        <View style={styles.switchRow}>
          <Text style={styles.label}>Email Reminders</Text>
          <Switch
            value={notifyEmail}
            onValueChange={(v) => { setNotifyEmail(v); updatePreference('notify_email', v); }}
            trackColor={{ true: '#4f46e5' }}
          />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>About</Text>
        <View style={styles.row}>
          <Text style={styles.label}>Version</Text>
          <Text style={styles.value}>1.0.0</Text>
        </View>
      </View>

      <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
        <Text style={styles.signOutText}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a0a' },
  content: { padding: 20, paddingBottom: 40 },
  section: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  sectionTitle: { color: '#fff', fontSize: 16, fontWeight: '600', marginBottom: 12 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a2a',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a2a',
  },
  label: { color: '#888', fontSize: 15 },
  value: { color: '#fff', fontSize: 15 },
  signOutButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#ef444430',
  },
  signOutText: { color: '#ef4444', fontSize: 16, fontWeight: '600' },
});
