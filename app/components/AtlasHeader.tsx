import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../lib/ThemeContext';
import { useAuth } from '../lib/AuthContext';
import { apiGet } from '../lib/api';
import { radii, spacing, typography } from '../ui/atlasTheme';

type Props = {
  subtitle?: string;
  showActions?: boolean;
};

export default function AtlasHeader({ subtitle, showActions = true }: Props) {
  const { colors, isDark, toggleTheme, isFocusMode, toggleFocusMode } = useTheme();
  const { session } = useAuth();
  const navigation = useNavigation<any>();
  const [schoolName, setSchoolName] = useState('Campus');

  useEffect(() => {
    if (subtitle) return;
    if (!session?.userId) return;
    apiGet<{ school_id: string }>(`/profile/${session.userId}`)
      .then(async (p) => {
        if (!p?.school_id) return;
        try {
          const school = await apiGet<{ name: string }>(`/schools/${p.school_id}`);
          if (school?.name) setSchoolName(school.name);
        } catch {
          /* keep default */
        }
      })
      .catch(() => {});
  }, [session?.userId, subtitle]);

  const monthLabel = new Date().toLocaleString('default', { month: 'long', year: 'numeric' });
  const sub = subtitle ?? `${schoolName} • ${monthLabel}`;

  return (
    <View style={[styles.row, { paddingHorizontal: spacing.xl, paddingTop: spacing.lg, paddingBottom: spacing.md }]}>
      <View style={{ flex: 1 }}>
        <Text style={[typography.title, { color: colors.text }]}>Atlas</Text>
        <Text style={{ fontSize: 11, color: colors.muted, marginTop: 1 }}>{sub}</Text>
      </View>
      {showActions && (
        <View style={styles.actions}>
          <TouchableOpacity
            onPress={toggleTheme}
            style={[styles.iconBtn, { backgroundColor: colors.accentSoft }]}
          >
            <Text style={styles.icon}>{isDark ? '☀️' : '🌙'}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={toggleFocusMode}
            style={[
              styles.iconBtn,
              {
                backgroundColor: isFocusMode ? colors.accent : colors.accentSoft,
                borderWidth: isFocusMode ? 2 : 0,
                borderColor: colors.accent,
              },
            ]}
          >
            <Text style={styles.icon}>🔔</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => (navigation.getParent() ?? navigation).navigate('Map')}
            style={[styles.iconBtn, { backgroundColor: colors.accentSoft, borderWidth: 1, borderColor: colors.border }]}
          >
            <Text style={styles.icon}>🗺️</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    fontSize: 16,
  },
});
