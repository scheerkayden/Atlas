/**
 * Login UI: email + password form, calls POST /auth/login, then onLogin(token, userId).
 * Optional register: POST /auth/register (same backend).
 */
import { useState, type FormEvent } from "react";
import { DEFAULT_SCHOOL_ID } from "./api";

const API_BASE = import.meta.env.VITE_ATLAS_API_URL ?? "http://localhost:8000";

const COLORS = {
  bg: "#0A0A0F",
  card: "#13131A",
  border: "#1E1E2E",
  accent: "#6C63FF",
  accentSoft: "#6C63FF22",
  text: "#F0F0FF",
  muted: "#6B6B8A",
  error: "#E74C3C",
};

type LoginPageProps = {
  onLogin: (token: string, userId: string) => void;
};

function RegisterLink({ onRegister }: { onRegister: (token: string, userId: string) => void }) {
  const [show, setShow] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRegister(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password || !fullName.trim()) {
      setError("Fill in email, password, and name.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password: password.trim(),
          full_name: fullName.trim(),
          school_id: DEFAULT_SCHOOL_ID,
          role: "student",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = Array.isArray(data.detail) ? data.detail.map((d: { msg?: string }) => d.msg ?? "").join(" ") : (data.detail ?? "Registration failed.");
        setError(typeof msg === "string" ? msg : "Registration failed.");
        return;
      }
      if (data.access_token && data.user_id) {
        onRegister(data.access_token, data.user_id);
      } else {
        setError("Invalid response from server.");
      }
    } catch (err) {
      setError("Can't reach the server. Is the backend running?");
    } finally {
      setLoading(false);
    }
  }

  if (!show) {
    return (
      <button type="button" onClick={() => setShow(true)} style={{ background: "none", border: "none", color: COLORS.accent, cursor: "pointer", fontSize: 12, padding: 0, textDecoration: "underline" }}>
        Create one here
      </button>
    );
  }

  return (
    <div style={{ marginTop: 16, padding: 16, background: COLORS.bg, borderRadius: 12, border: `1px solid ${COLORS.border}` }}>
      <div style={{ fontSize: 12, fontWeight: 600, color: COLORS.muted, marginBottom: 10 }}>Register</div>
      <form onSubmit={handleRegister} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <input type="text" placeholder="Full name" value={fullName} onChange={(e) => setFullName(e.target.value)} disabled={loading} style={{ padding: "10px 12px", fontSize: 14, color: COLORS.text, background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 10 }} />
        <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} disabled={loading} style={{ padding: "10px 12px", fontSize: 14, color: COLORS.text, background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 10 }} />
        <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} disabled={loading} style={{ padding: "10px 12px", fontSize: 14, color: COLORS.text, background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 10 }} />
        {error && <div style={{ fontSize: 12, color: COLORS.error }}>{error}</div>}
        <div style={{ display: "flex", gap: 8 }}>
          <button type="submit" disabled={loading} style={{ padding: "8px 14px", fontSize: 13, fontWeight: 600, color: "#fff", background: COLORS.accent, border: "none", borderRadius: 10, cursor: "pointer" }}>{loading ? "…" : "Register"}</button>
          <button type="button" onClick={() => { setShow(false); setError(null); }} style={{ padding: "8px 14px", fontSize: 13, color: COLORS.muted, background: "none", border: "none", cursor: "pointer" }}>Cancel</button>
        </div>
      </form>
    </div>
  );
}

export default function LoginPage({ onLogin }: LoginPageProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError("Enter email and password.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password: password.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = Array.isArray(data.detail)
          ? data.detail.map((d: { msg?: string }) => d.msg ?? "").filter(Boolean).join(" ") || "Sign in failed."
          : (data.detail ?? data.message ?? "Sign in failed.");
        setError(typeof msg === "string" ? msg : "Sign in failed.");
        return;
      }
      if (data.access_token && data.user_id) {
        onLogin(data.access_token, data.user_id);
      } else {
        setError("Invalid response from server.");
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Request failed.";
      setError(
        message.includes("fetch") || message.includes("Network")
          ? `Can't reach the server. Is the backend running at ${API_BASE}?`
          : message
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background: COLORS.bg,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "'DM Sans', 'Segoe UI', sans-serif",
        padding: 24,
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Space+Grotesk:wght@600;700&display=swap');
      `}</style>
      <div
        style={{
          width: "100%",
          maxWidth: 360,
          background: COLORS.card,
          borderRadius: 24,
          border: `1px solid ${COLORS.border}`,
          padding: 32,
          boxShadow: "0 20px 60px rgba(0,0,0,0.4)",
        }}
      >
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <div
            style={{
              fontFamily: "'Space Grotesk', sans-serif",
              fontSize: 28,
              fontWeight: 700,
              color: COLORS.text,
              letterSpacing: -0.5,
            }}
          >
            Atlas
          </div>
          <div style={{ fontSize: 14, color: COLORS.muted, marginTop: 6 }}>
            Sign in to your profile
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div>
            <label
              htmlFor="login-email"
              style={{
                display: "block",
                fontSize: 12,
                fontWeight: 600,
                color: COLORS.muted,
                marginBottom: 6,
                textTransform: "uppercase",
                letterSpacing: 0.5,
              }}
            >
              Email
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="you@school.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
              style={{
                width: "100%",
                padding: "12px 14px",
                fontSize: 16,
                color: COLORS.text,
                background: COLORS.bg,
                border: `1px solid ${COLORS.border}`,
                borderRadius: 12,
                outline: "none",
                boxSizing: "border-box",
              }}
            />
          </div>
          <div>
            <label
              htmlFor="login-password"
              style={{
                display: "block",
                fontSize: 12,
                fontWeight: 600,
                color: COLORS.muted,
                marginBottom: 6,
                textTransform: "uppercase",
                letterSpacing: 0.5,
              }}
            >
              Password
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              style={{
                width: "100%",
                padding: "12px 14px",
                fontSize: 16,
                color: COLORS.text,
                background: COLORS.bg,
                border: `1px solid ${COLORS.border}`,
                borderRadius: 12,
                outline: "none",
                boxSizing: "border-box",
              }}
            />
          </div>

          {error && (
            <div
              style={{
                fontSize: 13,
                color: COLORS.error,
                padding: "10px 12px",
                background: `${COLORS.error}18`,
                borderRadius: 10,
                border: `1px solid ${COLORS.error}44`,
              }}
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              marginTop: 8,
              padding: "14px 20px",
              fontSize: 16,
              fontWeight: 700,
              color: "#fff",
              background: loading ? COLORS.muted : COLORS.accent,
              border: "none",
              borderRadius: 14,
              cursor: loading ? "not-allowed" : "pointer",
              fontFamily: "inherit",
            }}
          >
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <p style={{ fontSize: 12, color: COLORS.muted, textAlign: "center", marginTop: 20 }}>
          Use your <strong>email</strong> (not username). Backend must be running at {API_BASE}.
        </p>
        <p style={{ fontSize: 12, color: COLORS.muted, textAlign: "center", marginTop: 8 }}>
          No account? <RegisterLink onRegister={onLogin} />
        </p>
      </div>
    </div>
  );
}
