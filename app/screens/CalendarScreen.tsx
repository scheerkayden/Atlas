import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, Modal, TextInput } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../lib/AuthContext';
import { apiGet, apiPost } from '../lib/api';

const CATEGORY_COLORS: Record<string, string> = {
  classes: '#5C6BC0',
  school_events: '#1F4E79',
  sports: '#2E7D32',
  group: '#34cfeb',
  personal: '#F9A825',
  dining: '#E65100',
};
const CATEGORY_LABELS: Record<string, string> = {
  classes: 'Class',
  school_events: 'School',
  sports: 'Sports',
  group: 'Group',
  personal: 'Personal',
  dining: 'Dining',
};

function getMonthDays(year: number, month: number) {
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  const startPad = first.getDay();
  const days: (number | null)[] = [];
  for (let i = 0; i < startPad; i++) days.push(null);
  for (let d = 1; d <= last.getDate(); d++) days.push(d);
  return days;
}

export default function CalendarScreen() {
  const [user, setUser] = useState<{ id: string; school_id: string } | null>(null);
  const [events, setEvents] = useState<any[]>([]);
  const [year, setYear] = useState(new Date().getFullYear());
  const [month, setMonth] = useState(new Date().getMonth());
  const [selectedDate, setSelectedDate] = useState<Date | null>(new Date());
  const [refreshing, setRefreshing] = useState(false);
  const [prefs, setPrefs] = useState<string[]>(['classes', 'school_events', 'sports', 'group', 'personal', 'dining']);
  const [dining, setDining] = useState<{ meal_period: string; items: string[] }[]>([]);
  const [addEventVisible, setAddEventVisible] = useState(false);
  const [myGroups, setMyGroups] = useState<any[]>([]);
  const [newEvent, setNewEvent] = useState({ title: '', start_at: '', end_at: '', category: 'personal', group_id: '' as string | null });

  const { session } = useAuth();
  const userId = session?.userId ?? null;

  const loadProfile = useCallback(async () => {
    if (!userId) return;
    try {
      const profile = await apiGet<{ id: string; school_id: string }>(`/profile/${userId}`);
      setUser(profile);
      const prefsRes = await apiGet<{ categories_visible: string[] }>(`/profile/${userId}/preferences`);
      setPrefs(prefsRes.categories_visible || prefs);
      const groups = await apiGet<any[]>(`/groups/my`);
      setMyGroups(Array.isArray(groups) ? groups : []);
    } catch {
      setUser({ id: userId, school_id: '' });
      setMyGroups([]);
    }
  }, [userId]);

  const loadEvents = useCallback(async () => {
    if (!user?.id) return;
    const start = selectedDate ? new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1).toISOString() : undefined;
    const end = selectedDate ? new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 0, 23, 59).toISOString() : undefined;
    const params: Record<string, string> = {};
    if (user.school_id) params.school_id = user.school_id;
    if (start) params.start = start;
    if (end) params.end = end;
    const data = await apiGet<any[]>(`/events/my`, params);
    setEvents(Array.isArray(data) ? data : []);
  }, [user?.id, user?.school_id, selectedDate?.getMonth(), selectedDate?.getFullYear()]);

  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, [loadProfile])
  );

  useEffect(() => {
    if (user?.id) loadEvents();
  }, [user?.id, loadEvents]);

  useEffect(() => {
    if (!user?.school_id || !selectedDate) return;
    const dateStr = selectedDate.toISOString().slice(0, 10);
    apiGet<any[]>(`/dining/school/${user.school_id}`, { date: dateStr })
      .then(data => setDining(Array.isArray(data) ? data : []))
      .catch(() => setDining([]));
  }, [user?.school_id, selectedDate]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadProfile();
    if (user?.id) await loadEvents();
    setRefreshing(false);
  };

  // No Realtime with SQLite; use pull-to-refresh to see new group events

  const days = getMonthDays(year, month);
  const monthLabel = new Date(year, month).toLocaleString('default', { month: 'long', year: 'numeric' });
  const dayEvents = selectedDate ? events.filter(e => {
    const d = new Date(e.start_at);
    return d.getDate() === selectedDate.getDate() && d.getMonth() === selectedDate.getMonth() && d.getFullYear() === selectedDate.getFullYear();
  }) : [];

  const filteredDayEvents = dayEvents.filter(e => prefs.includes(e.category));

  async function submitNewEvent() {
    if (!userId || !newEvent.title.trim()) return;
    const start = newEvent.start_at || (selectedDate ? new Date(selectedDate).toISOString().slice(0, 16) : '');
    const end = newEvent.end_at || (selectedDate ? new Date(selectedDate.getTime() + 60 * 60 * 1000).toISOString().slice(0, 16) : '');
    if (!start || !end) return;
    try {
      await apiPost('/events/', {
        title: newEvent.title.trim(),
        start_at: new Date(start).toISOString(),
        end_at: new Date(end).toISOString(),
        category: newEvent.category,
        source: newEvent.group_id ? 'group' : 'personal',
        group_id: newEvent.group_id || null,
      });
      setAddEventVisible(false);
      setNewEvent({ title: '', start_at: '', end_at: '', category: 'personal', group_id: '' });
      loadEvents();
    } catch (_) {}
  }

  const ownerGroups = myGroups.filter(g => g.owner_id === userId);

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#1F4E79']} />}
    >
      <View style={styles.monthHeader}>
        <TouchableOpacity onPress={() => { if (month === 0) { setYear(y => y - 1); setMonth(11); } else setMonth(m => m - 1); }}>
          <Text style={styles.navBtn}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.monthTitle}>{monthLabel}</Text>
        <TouchableOpacity onPress={() => { if (month === 11) { setYear(y => y + 1); setMonth(0); } else setMonth(m => m + 1); }}>
          <Text style={styles.navBtn}>›</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.weekStrip}>
        {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => <Text key={d} style={styles.weekDay}>{d}</Text>)}
      </View>
      <View style={styles.grid}>
        {days.map((d, i) => {
          const isSelected = selectedDate && d === selectedDate.getDate() && new Date(year, month, d).getMonth() === selectedDate.getMonth();
          const isToday = d === new Date().getDate() && month === new Date().getMonth() && year === new Date().getFullYear();
          return (
            <TouchableOpacity
              key={i}
              style={[styles.cell, isSelected && styles.cellSelected, isToday && !isSelected && styles.cellToday]}
              onPress={() => d !== null && setSelectedDate(new Date(year, month, d))}
            >
              <Text style={[styles.cellText, isSelected && styles.cellTextSelected]}>{d ?? ''}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <View style={styles.daySection}>
        <Text style={styles.dayTitle}>{selectedDate ? selectedDate.toLocaleDateString('default', { weekday: 'long', month: 'short', day: 'numeric' }) : 'Pick a day'}</Text>
        {dining.length > 0 && (
          <View style={styles.diningBox}>
            <Text style={styles.diningTitle}>Dining</Text>
            {dining.map((m, i) => (
              <View key={i} style={styles.diningRow}>
                <Text style={styles.diningPeriod}>{m.meal_period}</Text>
                <Text style={styles.diningItems}>{(m.items || []).join(', ')}</Text>
              </View>
            ))}
          </View>
        )}
        {filteredDayEvents.length === 0 ? <Text style={styles.empty}>No events</Text> : filteredDayEvents.map(e => (
          <View key={e.id} style={[styles.eventChip, { backgroundColor: CATEGORY_COLORS[e.category] || '#666' }]}>
            <Text style={styles.eventTime}>{new Date(e.start_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</Text>
            <Text style={styles.eventTitle}>{e.title}</Text>
            {e.location ? <Text style={styles.eventLoc}>{e.location}</Text> : null}
          </View>
        ))}
        <TouchableOpacity style={styles.addEventBtn} onPress={() => setAddEventVisible(true)}>
          <Text style={styles.addEventBtnText}>+ Add event</Text>
        </TouchableOpacity>
      </View>

      <Modal visible={addEventVisible} transparent animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setAddEventVisible(false)}>
          <View style={styles.modalContent} onStartShouldSetResponder={() => true}>
            <Text style={styles.modalTitle}>Add event</Text>
            <TextInput placeholder="Title" placeholderTextColor="#888" value={newEvent.title} onChangeText={t => setNewEvent(prev => ({ ...prev, title: t }))} style={styles.input} />
            <TextInput placeholder="Start (YYYY-MM-DDTHH:mm)" placeholderTextColor="#888" value={newEvent.start_at} onChangeText={t => setNewEvent(prev => ({ ...prev, start_at: t }))} style={styles.input} />
            <TextInput placeholder="End (YYYY-MM-DDTHH:mm)" placeholderTextColor="#888" value={newEvent.end_at} onChangeText={t => setNewEvent(prev => ({ ...prev, end_at: t }))} style={styles.input} />
            {ownerGroups.length > 0 && (
              <View style={styles.groupPick}>
                <Text style={styles.groupPickLabel}>Post to group (optional)</Text>
                {ownerGroups.map(g => (
                  <TouchableOpacity key={g.id} onPress={() => setNewEvent(prev => ({ ...prev, group_id: prev.group_id === g.id ? '' : g.id }))} style={[styles.groupOpt, newEvent.group_id === g.id && styles.groupOptSelected]}>
                    <Text>{g.name}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
            <TouchableOpacity style={styles.submitBtn} onPress={submitNewEvent}>
              <Text style={styles.submitBtnText}>Save</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setAddEventVisible(false)} style={styles.cancelBtn}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  monthHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#eee' },
  navBtn: { fontSize: 28, color: '#1F4E79', padding: 8 },
  monthTitle: { fontSize: 18, fontWeight: '600', color: '#1F4E79' },
  weekStrip: { flexDirection: 'row', paddingHorizontal: 8, paddingVertical: 8 },
  weekDay: { flex: 1, textAlign: 'center', fontSize: 12, color: '#666' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', padding: 4 },
  cell: { width: '14.28%', aspectRatio: 1, justifyContent: 'center', alignItems: 'center', borderRadius: 8 },
  cellSelected: { backgroundColor: '#34cfeb' },
  cellToday: { borderWidth: 2, borderColor: '#1F4E79' },
  cellText: { fontSize: 14, color: '#333' },
  cellTextSelected: { color: '#fff', fontWeight: '600' },
  daySection: { padding: 16, borderTopWidth: 1, borderTopColor: '#eee' },
  dayTitle: { fontSize: 16, fontWeight: '600', marginBottom: 12, color: '#1F4E79' },
  empty: { color: '#888' },
  eventChip: { padding: 12, borderRadius: 8, marginBottom: 8 },
  eventTime: { fontSize: 12, color: 'rgba(255,255,255,0.9)' },
  eventTitle: { fontSize: 16, fontWeight: '600', color: '#fff' },
  eventLoc: { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  diningBox: { backgroundColor: '#f0f8ff', padding: 12, borderRadius: 8, marginBottom: 16 },
  diningTitle: { fontSize: 14, fontWeight: '600', color: '#1F4E79', marginBottom: 8 },
  diningRow: { marginBottom: 6 },
  diningPeriod: { fontSize: 12, textTransform: 'capitalize', color: '#666' },
  diningItems: { fontSize: 14, color: '#333' },
  addEventBtn: { marginTop: 16, padding: 14, backgroundColor: '#34cfeb', borderRadius: 8, alignItems: 'center' },
  addEventBtnText: { color: '#fff', fontWeight: '600' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 24 },
  modalContent: { backgroundColor: '#fff', borderRadius: 16, padding: 24 },
  modalTitle: { fontSize: 18, fontWeight: '600', color: '#1F4E79', marginBottom: 16 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12, marginBottom: 12 },
  groupPick: { marginBottom: 12 },
  groupPickLabel: { fontSize: 12, color: '#666', marginBottom: 6 },
  groupOpt: { padding: 10, backgroundColor: '#f5f5f5', borderRadius: 8, marginBottom: 6 },
  groupOptSelected: { backgroundColor: '#e0f4fc' },
  submitBtn: { backgroundColor: '#1F4E79', padding: 14, borderRadius: 8, alignItems: 'center', marginTop: 8 },
  submitBtnText: { color: '#fff', fontWeight: '600' },
  cancelBtn: { marginTop: 12, alignItems: 'center' },
  cancelBtnText: { color: '#666' },
});
