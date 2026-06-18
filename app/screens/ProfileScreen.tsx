import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../lib/AuthContext';
import { apiGet, apiPut } from '../lib/api';

const CATEGORY_LABELS: Record<string, string> = {
  classes: 'Classes',
  school_events: 'School events',
  sports: 'Sports',
  group: 'Group',
  personal: 'Personal',
  dining: 'Dining',
};

const DEFAULT_PREFS = Object.keys(CATEGORY_LABELS);

export default function ProfileScreen() {
  const [profile, setProfile] = useState<any>(null);
  const [prefs, setPrefs] = useState<string[]>(DEFAULT_PREFS);

  const { session, signOut: authSignOut } = useAuth();
  const userId = session?.userId ?? null;

  const load = useCallback(async () => {
    if (!userId) return;
    try {
      const p = await apiGet<any>(`/profile/${userId}`);
      setProfile(p);
    } catch (err) {
      console.warn('Failed to load profile', { userId, err });
      setProfile({ id: userId, email: '', full_name: '', role: 'student' });
    }
    try {
      const pr = await apiGet<{ categories_visible: string[] }>(`/profile/${userId}/preferences`);
      setPrefs(pr.categories_visible ?? DEFAULT_PREFS);
    } catch (err) {
      console.warn('Failed to load profile preferences', { userId, err });
    }
  }, [userId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const toggleCategory = (cat: string) => {
    const previous = prefs;
    const next = previous.includes(cat) ? previous.filter(c => c !== cat) : [...previous, cat];
    setPrefs(next);
    if (userId) {
      apiPut(`/profile/${userId}/preferences`, { categories_visible: next }).catch((err) => {
        console.warn('Failed to save preferences', err);
        setPrefs(previous);
        Alert.alert('Could not save', 'Your preference change was not saved.');
      });
    }
  };

  if (!profile) return <View style={styles.centered}><Text>Loading...</Text></View>;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{(profile.full_name || profile.email || '?').charAt(0).toUpperCase()}</Text>
      </View>
      <Text style={styles.name}>{profile.full_name || 'Student'}</Text>
      <Text style={styles.email}>{profile.email}</Text>
      <Text style={styles.role}>{profile.role === 'school_admin' ? 'School Admin' : 'Student'}</Text>

      <Text style={styles.sectionTitle}>Calendar visibility</Text>
      {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
        <View key={key} style={styles.row}>
          <Text style={styles.label}>{label}</Text>
          <Switch value={prefs.includes(key)} onValueChange={() => toggleCategory(key)} trackColor={{ false: '#ccc', true: '#34cfeb' }} thumbColor="#fff" />
        </View>
      ))}

      <TouchableOpacity style={styles.signOutBtn} onPress={() => Alert.alert('Sign out', 'Are you sure?', [{ text: 'Cancel' }, { text: 'Sign out', style: 'destructive', onPress: authSignOut }])}>
        <Text style={styles.signOutText}>Sign out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 16 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#1F4E79', justifyContent: 'center', alignItems: 'center', alignSelf: 'center', marginBottom: 12 },
  avatarText: { fontSize: 32, color: '#fff', fontWeight: '600' },
  name: { fontSize: 22, fontWeight: '600', color: '#1F4E79', textAlign: 'center' },
  email: { fontSize: 14, color: '#666', textAlign: 'center', marginTop: 4 },
  role: { fontSize: 12, color: '#888', textAlign: 'center', marginBottom: 24 },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: '#1F4E79', marginBottom: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#eee' },
  label: { fontSize: 15 },
  signOutBtn: { marginTop: 32, padding: 14, backgroundColor: '#f5f5f5', borderRadius: 8, alignItems: 'center' },
  signOutText: { color: '#c62828', fontWeight: '600' },
});
