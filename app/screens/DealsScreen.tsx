import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../lib/AuthContext';
import { apiGet, apiPost, apiDelete } from '../lib/api';

export default function DealsScreen() {
  const { session } = useAuth();
  const userId = session?.userId ?? null;
  const [deals, setDeals] = useState<any[]>([]);
  const [selectedDeal, setSelectedDeal] = useState<any | null>(null);
  const [claimVisible, setClaimVisible] = useState(false);

  const load = useCallback(async () => {
    if (!userId) return;
    try {
      const data = await apiGet<any[]>(`/deals/`);
      setDeals(Array.isArray(data) ? data : []);
    } catch {
      setDeals([]);
    }
  }, [userId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function toggleFavorite(dealId: string, isFav: boolean) {
    if (!userId) return;
    try {
      if (isFav) await apiDelete(`/deals/${dealId}/favorite`);
      else await apiPost(`/deals/${dealId}/favorite`, {});
      await load();
    } catch (_) {}
  }

  return (
    <ScrollView style={styles.container}>
      {deals.map(d => (
        <View key={d.id} style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.business}>{d.business_name}</Text>
            {userId && (
              <TouchableOpacity onPress={() => toggleFavorite(d.id, d.is_favorite)}>
                <Text style={styles.favBtn}>{d.is_favorite ? '♥' : '♡'}</Text>
              </TouchableOpacity>
            )}
          </View>
          <Text style={styles.offer}>{d.offer_text}</Text>
          <Text style={styles.expiry}>Expires {d.expires_at}</Text>
          <TouchableOpacity style={styles.claimBtn} onPress={() => { setSelectedDeal(d); setClaimVisible(true); }}>
            <Text style={styles.claimBtnText}>Claim / Show code</Text>
          </TouchableOpacity>
        </View>
      ))}
      <Modal visible={claimVisible} transparent animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setClaimVisible(false)}>
          <View style={styles.modalContent}>
            {selectedDeal && (
              <>
                <Text style={styles.modalTitle}>{selectedDeal.business_name}</Text>
                <Text style={styles.modalCode}>{selectedDeal.code}</Text>
                <Text style={styles.modalHint}>Show this code at checkout</Text>
                <TouchableOpacity style={styles.closeBtn} onPress={() => setClaimVisible(false)}>
                  <Text style={styles.closeBtnText}>Close</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </TouchableOpacity>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 16 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: '#eee', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  business: { fontSize: 18, fontWeight: '600', color: '#1F4E79' },
  favBtn: { fontSize: 20, color: '#c62828' },
  offer: { fontSize: 15, color: '#333', marginTop: 6 },
  expiry: { fontSize: 12, color: '#888', marginTop: 4 },
  claimBtn: { backgroundColor: '#34cfeb', padding: 12, borderRadius: 8, alignItems: 'center', marginTop: 12 },
  claimBtnText: { color: '#fff', fontWeight: '600' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 24 },
  modalContent: { backgroundColor: '#fff', borderRadius: 16, padding: 24, alignItems: 'center' },
  modalTitle: { fontSize: 20, fontWeight: '600', color: '#1F4E79' },
  modalCode: { fontSize: 28, fontWeight: '700', letterSpacing: 4, marginTop: 16, color: '#333' },
  modalHint: { fontSize: 12, color: '#888', marginTop: 8 },
  closeBtn: { marginTop: 24, paddingVertical: 12, paddingHorizontal: 24, backgroundColor: '#1F4E79', borderRadius: 8 },
  closeBtnText: { color: '#fff', fontWeight: '600' },
});
