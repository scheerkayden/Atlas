import { useState, useEffect, useCallback } from "react";
import {
  apiGet,
  apiPost,
  apiPatch,
  apiDelete,
  DEFAULT_SCHOOL_ID,
  type BackendEvent,
  type BackendDiningMenu,
  type BackendDeal,
} from "./api";

// UI event shape (from App.tsx)
export interface UIEvent {
  id: number | string;
  type: string;
  title: string;
  time: string;
  day: number;
  color: string;
  icon: string;
  credits: boolean;
  attending: number;
  creator?: string;
}

// UI post shape (feed)
export interface UIPost {
  id: number | string;
  user: string;
  avatar: string;
  time: string;
  content: string;
  likes: number;
  comments: number;
  type: string;
}

// UI deal shape
export interface UIDeal {
  name: string;
  deal: string;
  icon: string;
  color: string;
  id?: string;
  is_favorite?: boolean;
}

const CATEGORY_TO_TYPE: Record<string, string> = {
  classes: "social",
  school_events: "event",
  sports: "sports",
  group: "social",
  personal: "social",
  dining: "dining",
};

const TYPE_ICONS: Record<string, string> = {
  chapel: "✝️",
  sports: "🏀",
  social: "🏓",
  dining: "🌮",
  event: "📅",
  classes: "📚",
  school_events: "🎓",
  group: "👥",
  personal: "📍",
};

const COLORS = {
  accent: "#6C63FF",
  pink: "#E91E8C",
  green: "#2ECC71",
  orange: "#F39C12",
  lighter: "#9090AA",
};

function formatTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
  } catch {
    return "TBD";
  }
}

function isoToDay(iso: string): number {
  try {
    return new Date(iso).getDate();
  } catch {
    return new Date().getDate();
  }
}

function backendEventToUI(e: BackendEvent, typeColor: Record<string, string>): UIEvent {
  const type = CATEGORY_TO_TYPE[e.category] ?? "event";
  return {
    id: e.id,
    type,
    title: e.title,
    time: formatTime(e.start_at),
    day: isoToDay(e.start_at),
    color: typeColor[type] ?? COLORS.accent,
    icon: TYPE_ICONS[type] ?? "📍",
    credits: e.category === "school_events" && e.title.toLowerCase().includes("chapel"),
    attending: 0,
    creator: undefined,
  };
}

export function useEvents(userId: string | null, schoolId: string = DEFAULT_SCHOOL_ID, typeColor: Record<string, string>) {
  const [events, setEvents] = useState<UIEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (userId) {
        const data = await apiGet<BackendEvent[]>("/events/my", { user_id: userId, school_id: schoolId });
        setEvents(data.map((e) => backendEventToUI(e, typeColor)));
      } else {
        const data = await apiGet<BackendEvent[]>(`/events/school/${schoolId}`);
        setEvents(data.map((e) => backendEventToUI(e, typeColor)));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load events");
      setEvents([]);
    } finally {
      setLoading(false);
    }
  }, [userId, schoolId, typeColor]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const createEvent = useCallback(
    async (body: { title: string; start_at: string; end_at: string; category: string; location?: string; description?: string; school_id?: string }) => {
      if (!userId) throw new Error("Not logged in");
      const created = await apiPost<BackendEvent>(
        "/events/",
        { ...body, school_id: body.school_id ?? DEFAULT_SCHOOL_ID },
        { created_by: userId }
      );
      const ui = backendEventToUI(created, typeColor);
      setEvents((prev) => [ui, ...prev]);
      return ui;
    },
    [userId, typeColor]
  );

  return { events, loading, error, refetch: fetchEvents, createEvent };
}

export function useDining(schoolId: string = DEFAULT_SCHOOL_ID, date?: string) {
  const [menus, setMenus] = useState<BackendDiningMenu[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const targetDate = date ?? new Date().toISOString().slice(0, 10);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    apiGet<BackendDiningMenu[]>(`/dining/school/${schoolId}`, { date: targetDate })
      .then((data) => {
        if (!cancelled) setMenus(data);
      })
      .catch((e) => {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Failed to load dining");
          setMenus([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [schoolId, targetDate]);

  return { menus, loading, error };
}

const DEAL_ICONS: Record<string, string> = {
  food: "🍕",
  drinks: "🥤",
  retail: "⛽",
  other: "🏪",
};

const DEAL_COLORS: Record<string, string> = {
  food: "#E74C3C",
  drinks: "#F39C12",
  retail: "#3498DB",
  other: "#9B59B6",
};

// Match icon/color to establishment type for API deals (overrides category when matched)
const DEAL_BY_BUSINESS: Array<{ pattern: RegExp | string; icon: string; color: string }> = [
  { pattern: /pizza\s*hut/i, icon: "🍕", color: "#E74C3C" },
  { pattern: /sonic/i, icon: "🥤", color: "#F39C12" },
  { pattern: /casey'?s/i, icon: "⛽", color: "#3498DB" },
  { pattern: /rhubarb/i, icon: "🍰", color: "#9B59B6" },
  { pattern: /dale'?s/i, icon: "🍔", color: "#27AE60" },
];

function getDealIconAndColor(businessName: string, category: string): { icon: string; color: string } {
  const lower = businessName.trim().toLowerCase();
  for (const { pattern, icon, color } of DEAL_BY_BUSINESS) {
    if (typeof pattern === "string" ? lower.includes(pattern) : pattern.test(businessName)) {
      return { icon, color };
    }
  }
  return {
    icon: DEAL_ICONS[category] ?? "🏪",
    color: DEAL_COLORS[category] ?? "#27AE60",
  };
}

export function useDeals(userId: string | null) {
  const [deals, setDeals] = useState<UIDeal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDeals = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string> = {};
      if (userId) params.user_id = userId;
      const data = await apiGet<BackendDeal[]>("/deals/", params);
      setDeals(
        data.map((d) => {
          const { icon, color } = getDealIconAndColor(d.business_name, d.category);
          return {
            id: d.id,
            name: d.business_name,
            deal: d.offer_text,
            icon,
            color,
            is_favorite: d.is_favorite,
          };
        })
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load deals");
      setDeals([]);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchDeals();
  }, [fetchDeals]);

  const toggleFavorite = useCallback(
    async (dealId: string) => {
      if (!userId) return;
      const d = deals.find((x) => x.id === dealId) as UIDeal & { id: string };
      const isFav = d?.is_favorite;
      if (isFav) {
        await apiDelete(`/deals/${dealId}/favorite?user_id=${encodeURIComponent(userId)}`);
      } else {
        await apiPost(`/deals/${dealId}/favorite?user_id=${encodeURIComponent(userId)}`, {});
      }
      setDeals((prev) =>
        prev.map((x) => (x.id === dealId ? { ...x, is_favorite: !isFav } : x))
      );
    },
    [userId, deals]
  );

  return { deals, loading, error, refetch: fetchDeals, toggleFavorite };
}
