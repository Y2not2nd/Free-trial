import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView,
  Alert, ActivityIndicator, Switch, Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { format, addDays } from 'date-fns';
import { api } from '../lib/api';

const CATEGORIES = [
  { label: 'Streaming', value: 'streaming' },
  { label: 'Productivity', value: 'productivity' },
  { label: 'Dev Tools', value: 'dev_tools' },
  { label: 'Finance', value: 'finance' },
  { label: 'Health', value: 'health' },
  { label: 'Education', value: 'education' },
  { label: 'Other', value: 'other' },
];

export default function AddTrialScreen() {
  const navigation = useNavigation<any>();
  const [loading, setLoading] = useState(false);

  const [serviceName, setServiceName] = useState('');
  const [startDate, setStartDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(addDays(new Date(), 14), 'yyyy-MM-dd'));
  const [costAfterTrial, setCostAfterTrial] = useState('');
  const [category, setCategory] = useState('other');
  const [cancellationUrl, setCancellationUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [remindT3, setRemindT3] = useState(true);
  const [remindT1, setRemindT1] = useState(true);
  const [remindT0, setRemindT0] = useState(false);

  const handleSave = async () => {
    if (!serviceName.trim()) {
      Alert.alert('Error', 'Service name is required');
      return;
    }
    if (!endDate.match(/^\d{4}-\d{2}-\d{2}$/)) {
      Alert.alert('Error', 'End date must be YYYY-MM-DD format');
      return;
    }

    setLoading(true);
    try {
      const data: any = {
        service_name: serviceName.trim(),
        start_date: startDate,
        end_date: endDate,
        category,
        remind_t3: remindT3,
        remind_t1: remindT1,
        remind_t0: remindT0,
        source: 'manual',
        platform: Platform.OS,
      };
      if (costAfterTrial) data.cost_after_trial = parseFloat(costAfterTrial);
      if (cancellationUrl.trim()) data.cancellation_url = cancellationUrl.trim();
      if (notes.trim()) data.notes = notes.trim();

      await api.createTrial(data);
      navigation.goBack();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to save trial');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.label}>Service Name *</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g., Netflix, Figma, Notion"
        placeholderTextColor="#666"
        value={serviceName}
        onChangeText={setServiceName}
        autoFocus
      />

      <Text style={styles.label}>Category</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
        {CATEGORIES.map(c => (
          <TouchableOpacity
            key={c.value}
            style={[styles.chip, category === c.value && styles.chipActive]}
            onPress={() => setCategory(c.value)}
          >
            <Text style={[styles.chipText, category === c.value && styles.chipTextActive]}>{c.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.row}>
        <View style={styles.halfField}>
          <Text style={styles.label}>Start Date</Text>
          <TextInput
            style={styles.input}
            placeholder="YYYY-MM-DD"
            placeholderTextColor="#666"
            value={startDate}
            onChangeText={setStartDate}
          />
        </View>
        <View style={styles.halfField}>
          <Text style={styles.label}>End Date *</Text>
          <TextInput
            style={styles.input}
            placeholder="YYYY-MM-DD"
            placeholderTextColor="#666"
            value={endDate}
            onChangeText={setEndDate}
          />
        </View>
      </View>

      <Text style={styles.label}>Cost After Trial (optional)</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g., 9.99"
        placeholderTextColor="#666"
        value={costAfterTrial}
        onChangeText={setCostAfterTrial}
        keyboardType="decimal-pad"
      />

      <Text style={styles.label}>Cancellation URL (optional)</Text>
      <TextInput
        style={styles.input}
        placeholder="https://..."
        placeholderTextColor="#666"
        value={cancellationUrl}
        onChangeText={setCancellationUrl}
        keyboardType="url"
        autoCapitalize="none"
      />

      <Text style={styles.label}>Notes (optional)</Text>
      <TextInput
        style={[styles.input, styles.textArea]}
        placeholder="Any notes about this trial..."
        placeholderTextColor="#666"
        value={notes}
        onChangeText={setNotes}
        multiline
        numberOfLines={3}
      />

      <Text style={styles.sectionTitle}>Reminders</Text>
      <View style={styles.switchRow}>
        <Text style={styles.switchLabel}>3 days before</Text>
        <Switch value={remindT3} onValueChange={setRemindT3} trackColor={{ true: '#4f46e5' }} />
      </View>
      <View style={styles.switchRow}>
        <Text style={styles.switchLabel}>1 day before</Text>
        <Switch value={remindT1} onValueChange={setRemindT1} trackColor={{ true: '#4f46e5' }} />
      </View>
      <View style={styles.switchRow}>
        <Text style={styles.switchLabel}>Day of expiry</Text>
        <Switch value={remindT0} onValueChange={setRemindT0} trackColor={{ true: '#4f46e5' }} />
      </View>

      <TouchableOpacity style={styles.saveButton} onPress={handleSave} disabled={loading}>
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.saveButtonText}>Save Trial</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a0a' },
  content: { padding: 20, paddingBottom: 40 },
  label: { color: '#ccc', fontSize: 14, fontWeight: '500', marginBottom: 6, marginTop: 16 },
  sectionTitle: { color: '#fff', fontSize: 17, fontWeight: '600', marginTop: 24, marginBottom: 8 },
  input: {
    backgroundColor: '#1a1a1a',
    borderRadius: 10,
    padding: 14,
    fontSize: 16,
    color: '#fff',
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  textArea: { height: 80, textAlignVertical: 'top' },
  row: { flexDirection: 'row', gap: 12 },
  halfField: { flex: 1 },
  chipScroll: { marginTop: 4, marginBottom: 4 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    marginRight: 8,
  },
  chipActive: { backgroundColor: '#4f46e5', borderColor: '#4f46e5' },
  chipText: { color: '#888', fontSize: 13 },
  chipTextActive: { color: '#fff' },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a1a',
  },
  switchLabel: { color: '#ccc', fontSize: 15 },
  saveButton: {
    backgroundColor: '#4f46e5',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 30,
  },
  saveButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
