/**
 * API client for Atlas backend (FastAPI).
 * Base URL from VITE_ATLAS_API_URL (default http://localhost:8000).
 */

const API_BASE = import.meta.env.VITE_ATLAS_API_URL ?? "http://localhost:8000";

function getAuthHeaders(): HeadersInit {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const token = localStorage.getItem("atlas_token");
  if (token) headers["Authorization"] = `Bearer ${token}`;
  return headers;
}

export async function apiGet<T>(path: string, params?: Record<string, string>): Promise<T> {
  const url = new URL(path, API_BASE);
  if (params) Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  const res = await fetch(url.toString(), { headers: getAuthHeaders() });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function apiPost<T>(path: string, body: object, query?: Record<string, string>): Promise<T> {
  let url = API_BASE + path;
  if (query && Object.keys(query).length > 0) {
    const q = new URLSearchParams(query).toString();
    url += (path.includes("?") ? "&" : "?") + q;
  }
  const res = await fetch(url, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function apiPatch<T>(path: string, body: object): Promise<T> {
  const res = await fetch(API_BASE + path, {
    method: "PATCH",
    headers: getAuthHeaders(),
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function apiDelete(path: string): Promise<void> {
  const res = await fetch(API_BASE + path, { method: "DELETE", headers: getAuthHeaders() });
  if (!res.ok) throw new Error(await res.text());
}

// --- Types matching backend ---

export interface BackendEvent {
  id: string;
  title: string;
  start_at: string;
  end_at: string;
  category: string;
  location?: string;
  description?: string;
  group_id?: string;
  school_id?: string;
  source: string;
  created_by?: string;
  location_id?: number;
  created_at?: string;
  updated_at?: string;
}

export interface BackendDiningMenu {
  id: string;
  school_id: string;
  date: string;
  meal_period: string;
  items: string[];
  created_at?: string;
}

export interface BackendDeal {
  id: string;
  business_name: string;
  offer_text: string;
  category: string;
  is_local: boolean;
  expires_at: string;
  code: string;
  logo_url?: string;
  latitude?: number;
  longitude?: number;
  address?: string;
  is_favorite?: boolean;
}

// Default school (Tabor College) from backend seed
export const DEFAULT_SCHOOL_ID = "a0000000-0000-0000-0000-000000000001";
