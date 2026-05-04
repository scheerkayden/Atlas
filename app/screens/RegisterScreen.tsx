import React, { useState, useEffect } from 'react';
import { View, TextInput, TouchableOpacity, Text, StyleSheet, KeyboardAvoidingView, Platform, Alert, ScrollView } from 'react-native';
import { useAuth } from '../lib/AuthContext';

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8000';

export default function RegisterScreen({ navigation }: { navigation: any }) {
  const { setSession } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [schoolId, setSchoolId] = useState('');
  const [schools, setSchools] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(API_URL + '/schools/')
      .then(r => r.json())
      .then(data => setSchools(data))
      .catch(() => setSchools([]));
  }, []);

  async function signUp() {
    if (!email || !password || !fullName) {
      Alert.alert('Error', 'Fill in email, password, and name');
      return;
    }
    const sid = schoolId || (schools[0]?.id);
    if (!sid) {
      Alert.alert('Error', 'No school selected. Run seed to add a school.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(API_URL + '/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, full_name: fullName, school_id: sid, role: 'student' }),
      });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      setSession(data.access_token, data.user_id);
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Sign up failed');
    }
    setLoading(false);
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <TextInput placeholder="Full name" placeholderTextColor="#888" value={fullName} onChangeText={setFullName} style={styles.input} />
        <TextInput placeholder="School email" placeholderTextColor="#888" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" style={styles.input} />
        <TextInput placeholder="Password" placeholderTextColor="#888" value={password} onChangeText={setPassword} secureTextEntry style={styles.input} />
        {schools.length > 0 && (
          <View style={styles.picker}>
            <Text style={styles.label}>School</Text>
            {schools.map(s => (
              <TouchableOpacity key={s.id} onPress={() => setSchoolId(s.id)} style={[styles.option, schoolId === s.id && styles.optionSelected]}>
                <Text style={styles.optionText}>{s.name}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
        <TouchableOpacity style={styles.button} onPress={signUp} disabled={loading}>
          <Text style={styles.buttonText}>{loading ? 'Creating...' : 'Create account'}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.link}>
          <Text style={styles.linkText}>Back to sign in</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  scroll: { padding: 24, paddingBottom: 48 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 14, fontSize: 16, marginBottom: 12 },
  label: { fontSize: 14, color: '#1F4E79', marginBottom: 8 },
  picker: { marginBottom: 16 },
  option: { padding: 12, borderRadius: 8, backgroundColor: '#f5f5f5', marginBottom: 6 },
  optionSelected: { backgroundColor: '#e0f4fc' },
  optionText: { fontSize: 16 },
  button: { backgroundColor: '#1F4E79', padding: 14, borderRadius: 8, alignItems: 'center', marginTop: 8 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  link: { marginTop: 16, alignItems: 'center' },
  linkText: { color: '#34cfeb', fontSize: 16 },
});
