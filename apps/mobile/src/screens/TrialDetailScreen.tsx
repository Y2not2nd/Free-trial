import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, ActivityIndicator, Linking,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { differenceInDays, parseISO, format } from 'date-fns';
import { api } from '../lib/api';

const STATUS_ACTIONS = [
  { status: 'cancelled', label: 'Mark as Cancelled', color: '#ef4444' },
  { status: 'converted', label: 'Converted to Paid', color: '#f59e0b' },
  { status: 'kept', label: 'Keeping It', color: '#22c55e' },
];

export default function TrialDetailScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { id } = route.params;

  const [trial, setTrial] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTrial();
  }, [id]);

  const fetchTrial = async () => {
    try {
      const res = await api.getTrial(id);
      setTrial(res.data);
    } catch (err) {
      Alert.alert('Error', 'Failed to load trial');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    try {
      const res = await api.updateTrial(id, { status: newStatus });
      setTrial(res.data);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to update');
    }
  };

  const handleReactivate = async () => {
    try {
      const res = await api.updateTrial(id, { status: 'active' });
      setTrial(res.data);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to reactivate');
    }
  };

  const handleDelete = () => {
    Alert.alert('Delete Trial', 'Are you sure? This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.deleteTrial(id);
            navigation.goBack();
          } catch (err: any) {
            Alert.alert('Error', err.message || 'Failed to delete');
          }
        },
      },
    ]);
  };

  if (loading || !trial) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#4f46e5" />
      </View>
    );
  }

  const daysLeft = differenceInDays(parseISO(trial.end_date), new Date());
  const isActive = trial.status === 'active';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.serviceName}>{trial.service_name}</Text>

      <View style={styles.statusRow}>
        <View style={[styles.statusBadge, { backgroundColor: isActive ? '#22c55e20' : '#88888820' }]}>
          <Text style={[styles.statusText, { color: isActive ? '#22c55e' : '#888' }]}>
            {trial.status.toUpperCase()}
          </Text>
        </View>
        {isActive && (
          <Text style={[styles.daysLeft, { color: daysLeft <= 3 ? '#ef4444' : daysLeft <= 7 ? '#f59e0b' : '#22c55e' }]}>
            {daysLeft <= 0 ? 'Expired' : `${daysLeft} days left`}
          </Text>
        )}
      </View>

      <View style={styles.section}>
        <DetailRow label="Start Date" value={trial.start_date} />
        <DetailRow label="End Date" value={trial.end_date} />
        <DetailRow label="Category" value={trial.category} />
        {trial.cost_after_trial && (
          <DetailRow label="Cost After Trial" value={`${trial.currency === 'USD' ? '$' : trial.currency}${trial.cost_after_trial}${trial.billing_cycle ? '/' + trial.billing_cycle : '/mo'}`} />
        )}
        {trial.source && <DetailRow label="Source" value={trial.source.replace(/_/g, ' ')} />}
        {trial.cancellation_url && (
          <TouchableOpacity onPress={() => Linking.openURL(trial.cancellation_url)}>
            <DetailRow label="Cancel URL" value={trial.cancellation_url} isLink />
          </TouchableOpacity>
        )}
        {trial.notes && <DetailRow label="Notes" value={trial.notes} />}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Reminders</Text>
        <DetailRow label="3 days before" value={trial.remind_t3 ? 'On' : 'Off'} />
        <DetailRow label="1 day before" value={trial.remind_t1 ? 'On' : 'Off'} />
        <DetailRow label="Day of expiry" value={trial.remind_t0 ? 'On' : 'Off'} />
      </View>

      {isActive && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Actions</Text>
          {STATUS_ACTIONS.map(action => (
            <TouchableOpacity
              key={action.status}
              style={[styles.actionButton, { borderColor: action.color + '40' }]}
              onPress={() => handleStatusChange(action.status)}
            >
              <Text style={[styles.actionText, { color: action.color }]}>{action.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {!isActive && (
        <TouchableOpacity style={styles.reactivateButton} onPress={handleReactivate}>
          <Text style={styles.reactivateText}>Reactivate Trial</Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity style={styles.deleteButton} onPress={handleDelete}>
        <Text style={styles.deleteText}>Delete Trial</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

function DetailRow({ label, value, isLink }: { label: string; value: string; isLink?: boolean }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={[styles.detailValue, isLink && styles.linkValue]} numberOfLines={2}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a0a' },
  content: { padding: 20, paddingBottom: 40 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0a0a0a' },
  serviceName: { fontSize: 28, fontWeight: '700', color: '#fff', marginBottom: 12 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 24 },
  statusBadge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 },
  statusText: { fontSize: 12, fontWeight: '700' },
  daysLeft: { fontSize: 16, fontWeight: '600' },
  section: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  sectionTitle: { color: '#fff', fontSize: 16, fontWeight: '600', marginBottom: 12 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#2a2a2a' },
  detailLabel: { color: '#888', fontSize: 14, flex: 1 },
  detailValue: { color: '#fff', fontSize: 14, textAlign: 'right', flex: 1 },
  linkValue: { color: '#4f46e5', textDecorationLine: 'underline' },
  actionButton: {
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 8,
    alignItems: 'center',
  },
  actionText: { fontSize: 15, fontWeight: '600' },
  reactivateButton: {
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#4f46e530',
    alignItems: 'center',
    marginBottom: 16,
  },
  reactivateText: { color: '#4f46e5', fontSize: 15, fontWeight: '600' },
  deleteButton: {
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 8,
  },
  deleteText: { color: '#ef4444', fontSize: 15, fontWeight: '500' },
});
