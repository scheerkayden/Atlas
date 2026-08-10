export type AtlasColors = {
  bg: string;
  card: string;
  cardHover: string;
  border: string;
  accent: string;
  accentSoft: string;
  accentGlow: string;
  green: string;
  orange: string;
  pink: string;
  text: string;
  muted: string;
  lighter: string;
  error: string;
};

export const DARK_COLORS: AtlasColors = {
  bg: '#0A0A0F',
  card: '#13131A',
  cardHover: '#1A1A25',
  border: '#1E1E2E',
  accent: '#6C63FF',
  accentSoft: '#6C63FF22',
  accentGlow: '#6C63FF44',
  green: '#2ECC71',
  orange: '#F39C12',
  pink: '#E91E8C',
  text: '#F0F0FF',
  muted: '#6B6B8A',
  lighter: '#9090AA',
  error: '#E74C3C',
};

export const LIGHT_COLORS: AtlasColors = {
  bg: '#F8F8FA',
  card: '#FFFFFF',
  cardHover: '#F0F0F5',
  border: '#E1E1E8',
  accent: '#5A52E5',
  accentSoft: '#5A52E515',
  accentGlow: '#5A52E522',
  green: '#27AE60',
  orange: '#E67E22',
  pink: '#D81B60',
  text: '#1A1A25',
  muted: '#7B7B9A',
  lighter: '#5A5A7A',
  error: '#E74C3C',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 18,
  xxl: 20,
  pill: 20,
} as const;

export const typography = {
  title: { fontSize: 26, fontWeight: '700' as const, letterSpacing: -0.5 },
  heading: { fontSize: 18, fontWeight: '700' as const },
  body: { fontSize: 14, fontWeight: '400' as const },
  bodyBold: { fontSize: 14, fontWeight: '700' as const },
  caption: { fontSize: 12, fontWeight: '600' as const },
  tiny: { fontSize: 10, fontWeight: '600' as const },
  label: { fontSize: 11, fontWeight: '700' as const, letterSpacing: 1, textTransform: 'uppercase' as const },
};

export const TYPE_LABELS: Record<string, string> = {
  chapel: 'Chapel',
  sports: 'Athletics',
  social: 'Student',
  dining: 'Dining',
  event: 'Event',
  classes: 'Classes',
  school_events: 'School',
  group: 'Group',
  personal: 'Personal',
};

export function typeColor(colors: AtlasColors, type: string): string {
  const map: Record<string, string> = {
    chapel: colors.pink,
    sports: colors.accent,
    social: colors.green,
    dining: colors.orange,
    event: colors.lighter,
    classes: colors.accent,
    school_events: colors.accent,
    group: colors.green,
    personal: colors.orange,
  };
  return map[type] ?? colors.accent;
}

export function categoryIcon(category: string): string {
  const map: Record<string, string> = {
    chapel: '✝️',
    sports: '🏀',
    social: '🏓',
    dining: '🍽️',
    event: '📅',
    classes: '📚',
    school_events: '🎓',
    group: '👥',
    personal: '📌',
  };
  return map[category] ?? '📍';
}

export const DEAL_COLORS = ['#E74C3C', '#F39C12', '#3498DB', '#9B59B6', '#27AE60', '#6C63FF'];

export function dealColor(index: number): string {
  return DEAL_COLORS[index % DEAL_COLORS.length];
}

export const MEAL_META: Record<string, { icon: string; label: string; time: string }> = {
  breakfast: { icon: '🥞', label: 'Breakfast', time: '7:00 – 9:00 AM' },
  lunch: { icon: '🌮', label: 'Lunch', time: '11:30 AM – 1:30 PM' },
  dinner: { icon: '🍗', label: 'Dinner', time: '5:00 – 7:00 PM' },
};
