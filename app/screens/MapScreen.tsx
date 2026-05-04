import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, Dimensions, Modal } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../lib/AuthContext';
import { apiGet } from '../lib/api';

const MAP_URI = process.env.EXPO_PUBLIC_CAMPUS_MAP_URI;
const TABOR_MAP_IMAGE = MAP_URI ? { uri: MAP_URI } : require('../assets/images/campus-map.png');
const { width: SCREEN_WIDTH } = Dimensions.get('window');
const MAP_ASPECT = 1.2;
const MAP_HEIGHT = SCREEN_WIDTH * MAP_ASPECT;

export default function MapScreen() {
  const [schoolId, setSchoolId] = useState<string | null>(null);
  const [locations, setLocations] = useState<any[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<any | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  const { session } = useAuth();
  const userId = session?.userId ?? null;

  const load = useCallback(async () => {
    if (!userId) return;
    try {
      const profile = await apiGet<{ school_id: string }>(`/profile/${userId}`);
      const sid = profile?.school_id;
      setSchoolId(sid || null);
      if (sid) {
        const data = await apiGet<any[]>(`/map/locations/school/${sid}`);
        setLocations(Array.isArray(data) ? data : []);
      } else setLocations([]);
    } catch {
      setLocations([]);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  function openDetail(loc: any) {
    setSelectedLocation(loc);
    setModalVisible(true);
  }

  return (
    <View style={styles.container}>
      <ScrollView horizontal={false} showsVerticalScrollIndicator={true} style={styles.scroll}>
        <ScrollView horizontal={true} showsHorizontalScrollIndicator={true} style={styles.mapScroll} contentContainerStyle={{ width: SCREEN_WIDTH * 1.5 }}>
          <View style={[styles.mapWrap, { width: SCREEN_WIDTH, height: MAP_HEIGHT }]}>
            <Image source={TABOR_MAP_IMAGE} style={styles.mapImage} resizeMode="contain" />
            {locations.filter(l => l.pos_x_percent != null && l.pos_y_percent != null).map(loc => (
              <TouchableOpacity
                key={loc.id}
                style={[
                  styles.pin,
                  { left: `${loc.pos_x_percent}%`, top: `${loc.pos_y_percent}%`, marginLeft: -14, marginTop: -14 },
                ]}
                onPress={() => openDetail(loc)}
              >
                <Text style={styles.pinText}>{loc.number}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
        {locations.length > 0 && (
          <View style={styles.listSection}>
            <Text style={styles.listTitle}>All locations</Text>
            {locations.map(loc => (
              <TouchableOpacity key={loc.id} style={styles.listRow} onPress={() => openDetail(loc)}>
                <Text style={styles.listNumber}>{loc.number}</Text>
                <Text style={styles.listName}>{loc.name}</Text>
                {loc.is_storm_shelter && <Text style={styles.badge}>Storm shelter</Text>}
                {loc.is_emergency_shelter && <Text style={styles.badgeEmerg}>Emergency</Text>}
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>

      <Modal visible={modalVisible} transparent animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setModalVisible(false)}>
          <View style={styles.modalContent} onStartShouldSetResponder={() => true}>
            {selectedLocation && (
              <>
                <Text style={styles.modalTitle}>{selectedLocation.name}</Text>
                <Text style={styles.modalNumber}>#{selectedLocation.number}</Text>
                {selectedLocation.location_type && <Text style={styles.modalType}>{selectedLocation.location_type}</Text>}
                {selectedLocation.address && <Text style={styles.modalAddr}>{selectedLocation.address}</Text>}
                {selectedLocation.hours && <Text style={styles.modalHours}>{selectedLocation.hours}</Text>}
                {(selectedLocation.is_storm_shelter || selectedLocation.is_emergency_shelter) && (
                  <View style={styles.badgeRow}>
                    {selectedLocation.is_storm_shelter && <Text style={styles.badge}>Storm shelter</Text>}
                    {selectedLocation.is_emergency_shelter && <Text style={styles.badgeEmerg}>Emergency shelter</Text>}
                  </View>
                )}
                <TouchableOpacity style={styles.closeBtn} onPress={() => setModalVisible(false)}>
                  <Text style={styles.closeBtnText}>Close</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  scroll: { flex: 1 },
  mapScroll: { maxHeight: MAP_HEIGHT },
  mapWrap: { position: 'relative' },
  mapImage: { width: '100%', height: '100%' },
  pin: { position: 'absolute', width: 28, height: 28, borderRadius: 14, backgroundColor: '#34cfeb', borderWidth: 2, borderColor: '#1F4E79', justifyContent: 'center', alignItems: 'center' },
  pinText: { fontSize: 12, fontWeight: '700', color: '#1F4E79' },
  listSection: { padding: 16, paddingTop: 24 },
  listTitle: { fontSize: 18, fontWeight: '600', color: '#1F4E79', marginBottom: 12 },
  listRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#eee' },
  listNumber: { width: 28, fontSize: 14, fontWeight: '600', color: '#1F4E79' },
  listName: { flex: 1, fontSize: 15 },
  badge: { fontSize: 10, color: '#2E7D32', marginLeft: 8 },
  badgeEmerg: { fontSize: 10, color: '#c62828', marginLeft: 8 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 24 },
  modalContent: { backgroundColor: '#fff', borderRadius: 16, padding: 24 },
  modalTitle: { fontSize: 20, fontWeight: '600', color: '#1F4E79' },
  modalNumber: { fontSize: 14, color: '#666', marginTop: 4 },
  modalType: { fontSize: 14, color: '#34cfeb', marginTop: 6, textTransform: 'capitalize' },
  modalAddr: { fontSize: 14, color: '#333', marginTop: 6 },
  modalHours: { fontSize: 14, color: '#666', marginTop: 4 },
  badgeRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  closeBtn: { marginTop: 24, paddingVertical: 12, backgroundColor: '#1F4E79', borderRadius: 8, alignItems: 'center' },
  closeBtnText: { color: '#fff', fontWeight: '600' },
});
