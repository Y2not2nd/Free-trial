import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, RefreshControl, ActivityIndicator } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { differenceInDays, parseISO } from 'date-fns';
import { api } from '../lib/api';

type Trial = {
  id: string;
  service_name: string;
  end_date: string;
  cost_after_trial: number | null;
  currency: string;
  status: string;
  category: string;
  source: string;
};

type Filter = 'active' | 'all' | 'cancelled' | 'expired';

export default function TrialListScreen() {
  const navigation = useNavigation<any>();
  const [trials, setTrials] = useState<Trial[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<Filter>('active');

  const fetchTrials = useCallback(async () => {
    try {
      const params: Record<string, string> = { sort_by: 'end_date', sort_order: 'asc' };
      if (filter !== 'all') params.status = filter;
      const res = await api.getTrials(params);
      setTrials(res.data || []);
    } catch (err) {
      console.error('Failed to fetch trials:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filter]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      fetchTrials();
    }, [fetchTrials])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchTrials();
  };

  const getDaysLeft = (endDate: string) => {
    return differenceInDays(parseISO(endDate), new Date());
  };

  const getDaysColor = (days: number) => {
    if (days <= 0) return '#ef4444';
    if (days <= 3) return '#f59e0b';
    if (days <= 7) return '#eab308';
    return '#22c55e';
  };

  const renderTrial = ({ item }: { item: Trial }) => {
    const daysLeft = getDaysLeft(item.end_date);
    const isActive = item.status === 'active';

    return (
      <TouchableOpacity
        style={styles.trialCard}
        onPress={() => navigation.navigate('TrialDetail', { id: item.id })}
      >
        <View style={styles.trialHeader}>
          <Text style={styles.serviceName} numberOfLines={1}>{item.service_name}</Text>
          {isActive && (
            <View style={[styles.badge, { backgroundColor: getDaysColor(daysLeft) + '20' }]}>
              <Text style={[styles.badgeText, { color: getDaysColor(daysLeft) }]}>
                {daysLeft <= 0 ? 'Expired' : `${daysLeft}d left`}
              </Text>
            </View>
          )}
          {!isActive && (
            <View style={[styles.badge, { backgroundColor: '#666' + '20' }]}>
              <Text style={[styles.badgeText, { color: '#888' }]}>{item.status}</Text>
            </View>
          )}
        </View>

        <View style={styles.trialMeta}>
          <Text style={styles.metaText}>Ends: {item.end_date}</Text>
          {item.cost_after_trial && (
            <Text style={styles.metaText}>
              Then: {item.currency === 'USD' ? '$' : item.currency}{item.cost_after_trial}/mo
            </Text>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#4f46e5" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.filterRow}>
        {(['active', 'all', 'cancelled', 'expired'] as Filter[]).map(f => (
          <TouchableOpacity
            key={f}
            style={[styles.filterChip, filter === f && styles.filterChipActive]}
            onPress={() => setFilter(f)}
          >
            <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={trials}
        keyExtractor={item => item.id}
        renderItem={renderTrial}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#4f46e5" />}
        contentContainerStyle={trials.length === 0 ? styles.center : styles.list}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>No trials yet</Text>
            <Text style={styles.emptySubtitle}>Tap + to add your first free trial</Text>
          </View>
        }
      />

      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('AddTrial')}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a0a' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0a0a0a' },
  list: { paddingHorizontal: 16, paddingBottom: 100 },
  filterRow: { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  filterChipActive: { backgroundColor: '#4f46e5', borderColor: '#4f46e5' },
  filterText: { color: '#888', fontSize: 13, fontWeight: '500' },
  filterTextActive: { color: '#fff' },
  trialCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  trialHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  serviceName: { fontSize: 17, fontWeight: '600', color: '#fff', flex: 1, marginRight: 8 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeText: { fontSize: 12, fontWeight: '600' },
  trialMeta: { flexDirection: 'row', justifyContent: 'space-between' },
  metaText: { fontSize: 13, color: '#888' },
  emptyState: { alignItems: 'center', marginTop: 60 },
  emptyTitle: { fontSize: 20, fontWeight: '600', color: '#fff', marginBottom: 8 },
  emptySubtitle: { fontSize: 14, color: '#888' },
  fab: {
    position: 'absolute',
    bottom: 30,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#4f46e5',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#4f46e5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  fabText: { color: '#fff', fontSize: 28, fontWeight: '400', marginTop: -2 },
});
