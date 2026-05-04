import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, Modal } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../lib/AuthContext';
import { apiGet, apiPost, apiDelete } from '../lib/api';

export default function GroupsScreen() {
  const [schoolId, setSchoolId] = useState<string | null>(null);
  const [myGroups, setMyGroups] = useState<any[]>([]);
  const [allGroups, setAllGroups] = useState<any[]>([]);
  const [joinCode, setJoinCode] = useState('');
  const [showJoin, setShowJoin] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [createName, setCreateName] = useState('');
  const [createCategory, setCreateCategory] = useState('sport');
  const [loading, setLoading] = useState(false);

  const { session } = useAuth();
  const currentUserId = session?.userId ?? null;

  const load = useCallback(async () => {
    if (!currentUserId) return;
    try {
      const profile = await apiGet<{ school_id: string }>(`/profile/${currentUserId}`);
      setSchoolId(profile.school_id || null);
      const mine = await apiGet<any[]>(`/groups/my`);
      setMyGroups(mine || []);
      if (profile.school_id) {
        const all = await apiGet<any[]>(`/groups/school/${profile.school_id}`);
        setAllGroups(all || []);
      } else setAllGroups([]);
    } catch {
      setMyGroups([]);
      setAllGroups([]);
    }
  }, [currentUserId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function handleJoin() {
    if (!joinCode.trim() || !currentUserId) return;
    setLoading(true);
    try {
      await apiPost('/groups/join', { join_code: joinCode.trim().toUpperCase() });
      setJoinCode('');
      setShowJoin(false);
      await load();
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Invalid join code');
    }
    setLoading(false);
  }

  async function handleCreateGroup() {
    if (!createName.trim() || !currentUserId || !schoolId) {
      Alert.alert('Error', 'Enter group name and ensure you have a school.');
      return;
    }
    setLoading(true);
    try {
      await apiPost('/groups/', { name: createName.trim(), category: createCategory, school_id: schoolId });
      setCreateName('');
      setShowCreate(false);
      await load();
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Could not create group');
    }
    setLoading(false);
  }

  async function leaveGroup(groupId: string) {
    if (!currentUserId) return;
    Alert.alert('Leave group?', undefined, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Leave', onPress: async () => {
        try {
          await apiDelete(`/groups/${groupId}/leave`);
          await load();
        } catch (e: any) {
          Alert.alert('Error', e?.message || 'Could not leave');
        }
      } },
    ]);
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.sectionTitle}>My groups</Text>
      {myGroups.length === 0 ? <Text style={styles.muted}>You haven’t joined any groups yet.</Text> : myGroups.map(g => (
        <View key={g.id} style={styles.card}>
          <Text style={styles.cardTitle}>{g.name}</Text>
          <Text style={styles.cardMeta}>{g.category} • Code: {g.join_code}</Text>
          <TouchableOpacity style={styles.leaveBtn} onPress={() => leaveGroup(g.id)}>
            <Text style={styles.leaveBtnText}>Leave</Text>
          </TouchableOpacity>
        </View>
      ))}
      {!showJoin && !showCreate && (
        <View style={styles.row}>
          <TouchableOpacity style={styles.primaryBtn} onPress={() => setShowJoin(true)}>
            <Text style={styles.primaryBtnText}>Join with code</Text>
          </TouchableOpacity>
          {schoolId && (
            <TouchableOpacity style={[styles.primaryBtn, styles.secondaryBtn]} onPress={() => setShowCreate(true)}>
              <Text style={styles.primaryBtnText}>Create group</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
      {showJoin ? (
        <View style={styles.joinBox}>
          <TextInput placeholder="Enter 6-letter code" placeholderTextColor="#888" value={joinCode} onChangeText={setJoinCode} style={styles.input} maxLength={6} autoCapitalize="characters" />
          <View style={styles.row}>
            <TouchableOpacity style={styles.cancelBtn} onPress={() => { setShowJoin(false); setJoinCode(''); }}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.primaryBtn} onPress={handleJoin} disabled={loading || joinCode.trim().length < 4}>
              <Text style={styles.primaryBtnText}>{loading ? 'Joining...' : 'Join'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : showCreate ? (
        <View style={styles.joinBox}>
          <Text style={styles.sectionTitle}>Create group</Text>
          <TextInput placeholder="Group name (e.g. WSU Track Team)" placeholderTextColor="#888" value={createName} onChangeText={setCreateName} style={styles.input} />
          <Text style={styles.label}>Category</Text>
          <View style={styles.row}>
            {['sport', 'club', 'organization'].map(cat => (
              <TouchableOpacity key={cat} style={[styles.option, createCategory === cat && styles.optionSelected]} onPress={() => setCreateCategory(cat)}>
                <Text style={styles.optionText}>{cat}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.row}>
            <TouchableOpacity style={styles.cancelBtn} onPress={() => { setShowCreate(false); setCreateName(''); }}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.primaryBtn} onPress={handleCreateGroup} disabled={loading || !createName.trim()}>
              <Text style={styles.primaryBtnText}>{loading ? 'Creating...' : 'Create'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}
      {schoolId && allGroups.length > 0 && (
        <>
          <Text style={[styles.sectionTitle, { marginTop: 24 }]}>Groups at your school</Text>
          {allGroups.filter(ag => !myGroups.some(m => m.id === ag.id)).map(g => (
            <View key={g.id} style={styles.card}>
              <Text style={styles.cardTitle}>{g.name}</Text>
              <Text style={styles.cardMeta}>{g.category} • Code: {g.join_code}</Text>
            </View>
          ))}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 16 },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: '#1F4E79', marginBottom: 12 },
  muted: { color: '#888', marginBottom: 16 },
  card: { backgroundColor: '#f8f9fa', padding: 16, borderRadius: 12, marginBottom: 12 },
  cardTitle: { fontSize: 16, fontWeight: '600', color: '#1F4E79' },
  cardMeta: { fontSize: 12, color: '#666', marginTop: 4 },
  leaveBtn: { marginTop: 8, alignSelf: 'flex-start' },
  leaveBtnText: { color: '#c62828', fontSize: 14 },
  primaryBtn: { backgroundColor: '#1F4E79', padding: 14, borderRadius: 8, alignItems: 'center', marginTop: 8 },
  primaryBtnText: { color: '#fff', fontWeight: '600' },
  joinBox: { marginTop: 12 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 14, fontSize: 16, marginBottom: 8 },
  row: { flexDirection: 'row', gap: 12, flexWrap: 'wrap' },
  cancelBtn: { flex: 1, minWidth: 100, padding: 14, alignItems: 'center', borderRadius: 8, backgroundColor: '#eee' },
  cancelBtnText: { color: '#666' },
  secondaryBtn: { backgroundColor: '#34cfeb' },
  label: { fontSize: 14, color: '#1F4E79', marginBottom: 6 },
  option: { padding: 10, borderRadius: 8, backgroundColor: '#f5f5f5', marginRight: 8 },
  optionSelected: { backgroundColor: '#e0f4fc' },
  optionText: { fontSize: 14 },
});
