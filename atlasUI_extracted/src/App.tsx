/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from "react";
import { getStoredAuth, setSession, clearSession, type AuthSession } from "./auth";
import LoginPage from "./LoginPage";

const DARK_COLORS = {
  bg: "#0A0A0F",
  card: "#13131A",
  cardHover: "#1A1A25",
  border: "#1E1E2E",
  accent: "#6C63FF",
  accentSoft: "#6C63FF22",
  accentGlow: "#6C63FF44",
  green: "#2ECC71",
  orange: "#F39C12",
  pink: "#E91E8C",
  text: "#F0F0FF",
  muted: "#6B6B8A",
  lighter: "#9090AA",
};

const LIGHT_COLORS = {
  bg: "#F8F8FA",
  card: "#FFFFFF",
  cardHover: "#F0F0F5",
  border: "#E1E1E8",
  accent: "#5A52E5",
  accentSoft: "#5A52E515",
  accentGlow: "#5A52E522",
  green: "#27AE60",
  orange: "#E67E22",
  pink: "#D81B60",
  text: "#1A1A25",
  muted: "#7B7B9A",
  lighter: "#5A5A7A",
};

const EVENTS = [
  { id: 1, type: "chapel", title: "Chapel Service", time: "9:00 AM", day: 6, color: DARK_COLORS.pink, icon: "✝️", credits: true, attending: 142 },
  { id: 2, type: "sports", title: "Men's Basketball vs. Bethel", time: "7:00 PM", day: 6, color: DARK_COLORS.accent, icon: "🏀", credits: false, attending: 87 },
  { id: 3, type: "social", title: "Pickleball @ Courts", time: "7:00 PM", day: 6, color: DARK_COLORS.green, icon: "🏓", credits: false, attending: 8, creator: "Jordan M." },
  { id: 4, type: "dining", title: "Taco Tuesday Menu", time: "11:30 AM", day: 6, color: DARK_COLORS.orange, icon: "🌮", credits: false, attending: 0 },
  { id: 5, type: "chapel", title: "Convocation", time: "10:00 AM", day: 7, color: DARK_COLORS.pink, icon: "✝️", credits: true, attending: 198 },
  { id: 6, type: "social", title: "Study Group: Organic Chem", time: "3:00 PM", day: 7, color: DARK_COLORS.green, icon: "📚", credits: false, attending: 5, creator: "Mia S." },
  { id: 7, type: "sports", title: "Women's Soccer Practice", time: "4:00 PM", day: 8, color: DARK_COLORS.accent, icon: "⚽", credits: false, attending: 22 },
  { id: 8, type: "social", title: "Movie Night – SGA", time: "8:00 PM", day: 8, color: DARK_COLORS.lighter, icon: "🎬", credits: false, attending: 41, creator: "SGA" },
];

const DEALS = [
  { name: "Pizza Hut", deal: "Student medium pizza – $7.99", icon: "🍕", color: "#E74C3C" },
  { name: "Sonic", deal: "Happy Hour 2-4PM half-price drinks", icon: "🥤", color: "#F39C12" },
  { name: "Casey's", deal: "10% off w/ Tabor ID", icon: "⛽", color: "#3498DB" },
  { name: "Rhubarb's", deal: "Free dessert w/ entrée Friday", icon: "🍰", color: "#9B59B6" },
  { name: "Dale's", deal: "Student meal combo $8.50", icon: "🍔", color: "#27AE60" },
];

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_DAYS = [
  { day: 1 }, { day: 2 }, { day: 3 }, { day: 4 }, { day: 5 },
  { day: 6 }, { day: 7 }, { day: 8 }, { day: 9 }, { day: 10 },
  { day: 11 }, { day: 12 }, { day: 13 }, { day: 14 }, { day: 15 },
  { day: 16 }, { day: 17 }, { day: 18 }, { day: 19 }, { day: 20 },
  { day: 21 }, { day: 22 }, { day: 23 }, { day: 24 }, { day: 25 },
  { day: 26 }, { day: 27 }, { day: 28 }, { day: 29 }, { day: 30 }, { day: 31 },
];

const typeLabel: Record<string, string> = { chapel: "Chapel", sports: "Athletics", social: "Student", dining: "Dining", event: "Event" };

export default function App() {
  const [auth, setAuth] = useState<AuthSession | null>(() => getStoredAuth());
  const [isDarkMode, setIsDarkMode] = useState(true);
  const COLORS = isDarkMode ? DARK_COLORS : LIGHT_COLORS;

  // All hooks must run on every render (Rules of Hooks) so login/signout updates without reload
  const [tab, setTab] = useState("feed");
  const [selectedDay, setSelectedDay] = useState(6);
  const [likedPosts, setLikedPosts] = useState<Record<number, boolean>>({});
  const [joinedEvents, setJoinedEvents] = useState<Record<number, boolean>>({});
  const [filter, setFilter] = useState("all");
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [showCampusMap, setShowCampusMap] = useState(false);
  const [allEvents, setAllEvents] = useState([
    { id: 1, type: "chapel", title: "Chapel Service", time: "9:00 AM", day: 6, color: DARK_COLORS.pink, icon: "✝️", credits: true, attending: 142 },
    { id: 2, type: "sports", title: "Men's Basketball vs. Bethel", time: "7:00 PM", day: 6, color: DARK_COLORS.accent, icon: "🏀", credits: false, attending: 87 },
    { id: 3, type: "social", title: "Pickleball @ Courts", time: "7:00 PM", day: 6, color: DARK_COLORS.green, icon: "🏓", credits: false, attending: 8, creator: "Jordan M." },
    { id: 4, type: "dining", title: "Taco Tuesday Menu", time: "11:30 AM", day: 6, color: DARK_COLORS.orange, icon: "🌮", credits: false, attending: 0 },
    { id: 5, type: "chapel", title: "Convocation", time: "10:00 AM", day: 7, color: DARK_COLORS.pink, icon: "✝️", credits: true, attending: 198 },
    { id: 6, type: "social", title: "Study Group: Organic Chem", time: "3:00 PM", day: 7, color: DARK_COLORS.green, icon: "📚", credits: false, attending: 5, creator: "Mia S." },
    { id: 7, type: "sports", title: "Women's Soccer Practice", time: "4:00 PM", day: 8, color: DARK_COLORS.accent, icon: "⚽", credits: false, attending: 22 },
    { id: 8, type: "social", title: "Movie Night – SGA", time: "8:00 PM", day: 8, color: DARK_COLORS.lighter, icon: "🎬", credits: false, attending: 41, creator: "SGA" },
  ]);
  const [posts, setPosts] = useState([
    { id: 1, user: "Jordan M.", avatar: "🏓", time: "2m ago", content: "Pickleball at 7pm tonight — need 2 more players! Courts behind the gym. Who's in? 🏓", likes: 12, comments: 4, type: "social" },
    { id: 2, user: "SGA", avatar: "🎓", time: "1h ago", content: "Movie Night this Friday in the Student Center! Free popcorn 🍿 RSVP so we know how many chairs to set up.", likes: 34, comments: 8, type: "event" },
    { id: 3, user: "Athletics", avatar: "🏀", time: "3h ago", content: "Basketball game TONIGHT vs. Bethel — 7PM! Come out and support the Bluejays! 💙 #TaborNation", likes: 67, comments: 15, type: "sports" },
    { id: 4, user: "Mia S.", avatar: "📚", time: "5h ago", content: "Organic Chem study group tomorrow 3PM in the library — Room 204. Midterm is Friday, let's crush it 💪", likes: 9, comments: 6, type: "social" },
    { id: 5, user: "Dining Hall", avatar: "🍽️", time: "8h ago", content: "Today's lunch: Taco Bar 🌮, Southwest Salad, and Churros for dessert. Doors open at 11:30!", likes: 28, comments: 3, type: "dining" },
  ]);
  const [isPosting, setIsPosting] = useState(false);
  const [newPostContent, setNewPostContent] = useState("");
  const [newPostType, setNewPostType] = useState("social");
  const [newPostDay, setNewPostDay] = useState(6);
  const [claimedDeals, setClaimedDeals] = useState<Record<string, boolean>>({});

  const typeColor: Record<string, string> = { chapel: COLORS.pink, sports: COLORS.accent, social: COLORS.green, dining: COLORS.orange, event: COLORS.lighter };

  if (!auth) {
    return (
      <LoginPage
        onLogin={(token, userId) => {
          setSession(token, userId);
          setAuth({ token, userId });
        }}
      />
    );
  }

  const handleCreatePost = () => {
    if (!newPostContent.trim()) return;
    
    const postId = Date.now();
    const newPost = {
      id: postId,
      user: "Me",
      avatar: "👤",
      time: "Just now",
      content: newPostContent,
      likes: 0,
      comments: 0,
      type: newPostType,
    };

    // Also add to events if it's an event or social activity
    const typeIcons: Record<string, string> = { social: "🏓", sports: "🏀", dining: "🍽️", event: "📅" };
    const newEvent = {
      id: postId,
      type: newPostType,
      title: newPostContent.slice(0, 25) + (newPostContent.length > 25 ? "..." : ""),
      time: "TBD",
      day: newPostDay,
      color: typeColor[newPostType] || COLORS.accent,
      icon: typeIcons[newPostType] || "📍",
      credits: false,
      attending: 1,
      creator: "Me"
    };

    setPosts([newPost, ...posts]);
    setAllEvents([newEvent, ...allEvents]);
    setNewPostContent("");
    setIsPosting(false);
  };

  const dayEvents = allEvents.filter(e => e.day === selectedDay);
  const filteredEventsBase = filter === "all" ? allEvents : allEvents.filter(e => e.type === filter);
  const filteredEvents = isFocusMode ? filteredEventsBase.filter(e => joinedEvents[e.id]) : filteredEventsBase;
  const joinedToday = dayEvents.filter(e => joinedEvents[e.id]);

  const getJoinedDotsForDay = (day: number) => {
    return allEvents
      .filter(e => e.day === day && joinedEvents[e.id])
      .map(e => e.color);
  };

  const toggleLike = (id: number) => setLikedPosts(p => ({ ...p, [id]: !p[id] }));
  const toggleJoin = (id: number) => {
    const isJoining = !joinedEvents[id];
    setJoinedEvents(p => ({ ...p, [id]: isJoining }));
    
    if (isJoining) {
      setAllEvents(prev => prev.map(ev => 
        ev.id === id ? { ...ev, day: selectedDay } : ev
      ));
    }
  };

  if (showCampusMap) {
    return (
      <div style={{
        position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
        background: "#0A0A0F",
        display: "flex", flexDirection: "column",
        fontFamily: "'DM Sans', 'Segoe UI', sans-serif",
        overflow: "hidden",
      }}>
        <div style={{ flex: 1, overflow: "auto" }}>
          <img
            src="/map-placeholder.jpg"
            alt="Tabor College campus map"
            style={{ width: "100%", height: "auto", display: "block", verticalAlign: "top" }}
          />
          <div style={{ fontSize: 11, color: "#6B6B8A", padding: 12, textAlign: "center" }}>
            Tabor College · 400 S. Jefferson, Hillsboro, KS 67063 · (620) 947-3121
          </div>
        </div>
        <button
          onClick={() => setShowCampusMap(false)}
          style={{
            position: "fixed", top: 16, right: 16,
            width: 44, height: 44, borderRadius: 12,
            background: "rgba(28, 28, 35, 0.95)", border: "1px solid #1E1E2E",
            color: "#F0F0FF", fontSize: 20, cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center",
            boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
          }}
          aria-label="Close map"
        >
          ✕
        </button>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: "100vh", background: COLORS.bg, display: "flex",
      justifyContent: "center", alignItems: "center",
      fontFamily: "'DM Sans', 'Segoe UI', sans-serif",
      padding: "20px 10px",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&family=Space+Grotesk:wght@400;600;700&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 4px; } ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: ${COLORS.border}; border-radius: 2px; }
        .card-hover { transition: background 0.2s, transform 0.15s; }
        .card-hover:hover { background: ${COLORS.cardHover} !important; transform: translateY(-1px); }
        .press { transition: transform 0.1s, opacity 0.1s; cursor: pointer; }
        .press:active { transform: scale(0.96); opacity: 0.8; }
        .tab-btn { transition: all 0.2s; }
        .tab-btn:hover { opacity: 0.85; }
        .chip { transition: all 0.15s; cursor: pointer; }
        .chip:hover { opacity: 0.9; }
        .glow { box-shadow: 0 0 20px ${COLORS.accentGlow}; }
      `}</style>

      {/* Phone Frame */}
      <div style={{
        width: 390, minHeight: 844, background: COLORS.bg,
        borderRadius: 44, overflow: "hidden",
        border: `2px solid ${COLORS.border}`,
        boxShadow: `0 40px 80px #00000080, 0 0 0 1px #ffffff08, inset 0 1px 0 #ffffff10`,
        display: "flex", flexDirection: "column", position: "relative",
      }}>
        {/* Status Bar */}
        <div style={{
          padding: "14px 28px 0", display: "flex",
          justifyContent: "space-between", alignItems: "center",
          fontSize: 12, color: COLORS.lighter, fontWeight: 600,
        }}>
          <span>9:41</span>
          <div style={{
            width: 120, height: 30, background: "#000", borderRadius: 20,
            position: "absolute", left: "50%", transform: "translateX(-50%)", top: 0,
          }} />
          <div style={{ display: "flex", gap: 5, alignItems: "center" }}>
            <span>📶</span><span>🔋</span>
          </div>
        </div>

        {/* Header */}
        <div style={{
          padding: "16px 20px 12px",
          background: `linear-gradient(180deg, ${COLORS.bg} 0%, ${COLORS.bg}00 100%)`,
          display: "flex", justifyContent: "space-between", alignItems: "center",
        }}>
          <div>
            <div style={{
              fontFamily: "'Space Grotesk', sans-serif",
              fontSize: 26, fontWeight: 700, color: COLORS.text,
              letterSpacing: -0.5,
            }}>
              Atlas
            </div>
            <div style={{ fontSize: 11, color: COLORS.muted, marginTop: 1 }}>Tabor College • March 2026</div>
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <div 
              onClick={() => setIsDarkMode(!isDarkMode)}
              style={{
                width: 36, height: 36, borderRadius: 12,
                background: COLORS.accentSoft, display: "flex",
                alignItems: "center", justifyContent: "center",
                fontSize: 16, cursor: "pointer",
              }}
            >
              {isDarkMode ? "☀️" : "🌙"}
            </div>
            <div
              onClick={() => setIsFocusMode(!isFocusMode)}
              style={{
                width: 36, height: 36, borderRadius: 12,
                background: isFocusMode ? COLORS.accent : COLORS.accentSoft,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 16, cursor: "pointer",
                border: isFocusMode ? `2px solid ${COLORS.accent}` : undefined,
              }}
              title={isFocusMode ? "Focus mode: only your events" : "Toggle focus mode"}
            >🔔</div>
            <div
              onClick={() => setShowCampusMap(true)}
              style={{
                width: 36, height: 36, borderRadius: 12,
                background: COLORS.accentSoft,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 18,
                cursor: "pointer",
                border: `1px solid ${COLORS.border}`,
              }}
              title="Campus map"
            >🗺️</div>
            <button
              type="button"
              onClick={() => { clearSession(); setAuth(null); }}
              style={{
                padding: "8px 12px", fontSize: 11, fontWeight: 600,
                color: COLORS.muted, background: "transparent",
                border: `1px solid ${COLORS.border}`, borderRadius: 10,
                cursor: "pointer", fontFamily: "inherit",
              }}
              title="Sign out"
            >
              Sign out
            </button>
          </div>
        </div>

        {/* Nav Tabs */}
        <div style={{
          display: "flex", padding: "0 20px 12px", gap: 6,
        }}>
          {[
            { key: "feed", label: "Feed", icon: "🏠" },
            { key: "calendar", label: "Events", icon: "📅" },
            { key: "dining", label: "Dining", icon: "🍽️" },
            { key: "deals", label: "Deals", icon: "💰" },
          ].map(t => (
            <button key={t.key} className="tab-btn press" onClick={() => setTab(t.key)} style={{
              flex: 1, padding: "8px 4px", borderRadius: 12,
              border: "none", cursor: "pointer",
              background: tab === t.key ? COLORS.accent : COLORS.card,
              color: tab === t.key ? "#fff" : COLORS.muted,
              fontSize: 11, fontWeight: 600,
              fontFamily: "inherit",
              display: "flex", flexDirection: "column", alignItems: "center", gap: 2,
            }}>
              <span style={{ fontSize: 14 }}>{t.icon}</span>
              {t.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflowY: "auto", padding: "0 16px 100px" }}>
          
          {/* Create Post Modal Overlay */}
          {isPosting && (
            <div style={{
              position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
              background: "#000000CC", backdropFilter: "blur(8px)",
              zIndex: 100, display: "flex", flexDirection: "column",
              padding: "60px 20px 20px",
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
                <h2 style={{ color: COLORS.text, fontSize: 20, fontWeight: 700 }}>New Activity</h2>
                <button 
                  onClick={() => setIsPosting(false)}
                  style={{ background: "none", border: "none", color: COLORS.muted, fontSize: 24, cursor: "pointer" }}
                >✕</button>
              </div>

              <div style={{ background: COLORS.card, borderRadius: 20, padding: 16, border: `1px solid ${COLORS.border}` }}>
                <div style={{ display: "flex", gap: 8, marginBottom: 12, overflowX: "auto", paddingBottom: 4 }}>
                  {["social", "sports", "dining", "event"].map(type => (
                    <button
                      key={type}
                      onClick={() => setNewPostType(type)}
                      style={{
                        padding: "6px 14px", borderRadius: 12, border: "none",
                        background: newPostType === type ? typeColor[type] : COLORS.bg,
                        color: newPostType === type ? "#fff" : COLORS.muted,
                        fontSize: 11, fontWeight: 700, cursor: "pointer",
                        textTransform: "capitalize", whiteSpace: "nowrap"
                      }}
                    >
                      {typeLabel[type]}
                    </button>
                  ))}
                </div>

                <div style={{ marginBottom: 12 }}>
                  <div style={{ fontSize: 10, color: COLORS.muted, fontWeight: 700, marginBottom: 6, textTransform: "uppercase" }}>Select Day (March)</div>
                  <div style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 8 }}>
                    {MONTH_DAYS.map(({ day: d }) => (
                      <button
                        key={d}
                        onClick={() => setNewPostDay(d)}
                        style={{
                          minWidth: 36, height: 36, borderRadius: 10,
                          background: newPostDay === d ? COLORS.accent : COLORS.bg,
                          color: newPostDay === d ? "#fff" : COLORS.muted,
                          fontSize: 11, fontWeight: 700, cursor: "pointer",
                          flexShrink: 0,
                          border: newPostDay === d ? "none" : `1px solid ${COLORS.border}`
                        }}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>

                <textarea
                  autoFocus
                  placeholder="What's happening at Tabor?"
                  value={newPostContent}
                  onChange={(e) => setNewPostContent(e.target.value)}
                  style={{
                    width: "100%", height: 100, background: "transparent",
                    border: "none", color: COLORS.text, fontSize: 15,
                    fontFamily: "inherit", resize: "none", outline: "none",
                  }}
                />
              </div>

              <button 
                onClick={handleCreatePost}
                disabled={!newPostContent.trim()}
                style={{
                  marginTop: 20, padding: "14px", borderRadius: 16,
                  background: newPostContent.trim() ? COLORS.accent : COLORS.card,
                  color: newPostContent.trim() ? "#fff" : COLORS.muted,
                  border: "none", fontSize: 15, fontWeight: 700,
                  cursor: newPostContent.trim() ? "pointer" : "default",
                  fontFamily: "inherit",
                }}
              >
                Post Activity
              </button>
            </div>
          )}

          {/* ─── FEED TAB ─── */}
          {tab === "feed" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {/* My Schedule Horizontal Bar */}
              <div style={{ marginBottom: 4 }}>
                <div style={{ fontSize: 11, color: COLORS.accent, fontWeight: 700, marginBottom: 8, textTransform: "uppercase", letterSpacing: 1 }}>
                  {selectedDay === 6 ? "My Schedule · Today" : `My Schedule · March ${selectedDay}`}
                </div>
                <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4 }}>
                  {joinedToday.length > 0 ? (
                    joinedToday.map(ev => (
                      <div key={`feed-joined-${ev.id}`} style={{
                        minWidth: 140, background: COLORS.card, borderRadius: 16,
                        padding: "10px 12px", border: `1px solid ${ev.color}44`,
                        flexShrink: 0, position: "relative"
                      }}>
                        <div style={{ fontSize: 20 }}>{ev.icon}</div>
                        <div style={{ fontSize: 11, fontWeight: 700, color: COLORS.text, marginTop: 4, lineHeight: 1.2 }}>{ev.title}</div>
                        <div style={{ fontSize: 10, color: ev.color, marginTop: 2 }}>{ev.time}</div>
                        <button 
                          onClick={(e) => { e.stopPropagation(); toggleJoin(ev.id); }}
                          style={{ position: "absolute", top: 8, right: 8, background: "none", border: "none", color: COLORS.muted, fontSize: 12, cursor: "pointer" }}
                        >✕</button>
                      </div>
                    ))
                  ) : (
                    <div 
                      onClick={() => setTab("calendar")}
                      style={{ 
                        width: "100%", padding: "16px", borderRadius: 16, background: COLORS.card, 
                        border: `1px dashed ${COLORS.border}`, textAlign: "center", cursor: "pointer" 
                      }}
                    >
                      <div style={{ fontSize: 11, color: COLORS.muted }}>No events joined for this day.</div>
                      <div style={{ fontSize: 10, color: COLORS.accent, marginTop: 4 }}>Browse Events →</div>
                    </div>
                  )}
                </div>
              </div>

              {/* Feed Posts — hidden in focus mode (only your events show above) */}
              {isFocusMode ? (
                <div style={{
                  background: COLORS.card, borderRadius: 20, padding: 20,
                  border: `1px dashed ${COLORS.border}`, textAlign: "center",
                }}>
                  <div style={{ fontSize: 24, marginBottom: 8 }}>🎯</div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: COLORS.text }}>Focus mode</div>
                  <div style={{ fontSize: 11, color: COLORS.muted, marginTop: 4 }}>Only events you've joined appear above. Tap 🔔 to show all.</div>
                </div>
              ) : (
              <>
              {posts.map(post => (
                <div key={post.id} className="card-hover" style={{
                  background: COLORS.card, borderRadius: 20,
                  padding: "14px 16px", border: `1px solid ${COLORS.border}`,
                }}>
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                    <div style={{
                      width: 40, height: 40, borderRadius: 14,
                      background: `${typeColor[post.type]}22`,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: 18, flexShrink: 0,
                    }}>{post.avatar}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span style={{ fontSize: 13, fontWeight: 700, color: COLORS.text }}>{post.user}</span>
                        <span style={{ fontSize: 10, color: COLORS.muted }}>{post.time}</span>
                      </div>
                      <div style={{
                        display: "inline-block", fontSize: 9, fontWeight: 700,
                        color: typeColor[post.type], background: `${typeColor[post.type]}18`,
                        padding: "2px 7px", borderRadius: 6, marginTop: 2, marginBottom: 6,
                        textTransform: "uppercase", letterSpacing: 0.5,
                      }}>{typeLabel[post.type]}</div>
                      <div style={{ fontSize: 13, color: COLORS.lighter, lineHeight: 1.5 }}>{post.content}</div>
                      <div style={{ display: "flex", gap: 16, marginTop: 10 }}>
                        <button className="press" onClick={() => toggleLike(post.id)} style={{
                          background: "none", border: "none", cursor: "pointer",
                          fontSize: 12, color: likedPosts[post.id] ? COLORS.pink : COLORS.muted,
                          fontFamily: "inherit", display: "flex", alignItems: "center", gap: 4,
                        }}>
                          {likedPosts[post.id] ? "❤️" : "🤍"} {post.likes + (likedPosts[post.id] ? 1 : 0)}
                        </button>
                        <button className="press" style={{
                          background: "none", border: "none", cursor: "pointer",
                          fontSize: 12, color: COLORS.muted, fontFamily: "inherit",
                          display: "flex", alignItems: "center", gap: 4,
                        }}>💬 {post.comments}</button>
                        <button className="press" style={{
                          background: "none", border: "none", cursor: "pointer",
                          fontSize: 12, color: COLORS.muted, fontFamily: "inherit",
                          display: "flex", alignItems: "center", gap: 4,
                        }}>↗ Share</button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              {/* Create Post Button */}
              <div 
                onClick={() => setIsPosting(true)}
                style={{
                  background: COLORS.card, borderRadius: 20, padding: "12px 16px",
                  border: `1px dashed ${COLORS.border}`,
                  display: "flex", alignItems: "center", gap: 10, cursor: "pointer",
                }}
              >
                <div style={{
                  width: 38, height: 38, borderRadius: 12,
                  background: `linear-gradient(135deg, ${COLORS.accent}, ${COLORS.pink})`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 16, color: "#fff",
                }}>M</div>
                <span style={{ fontSize: 13, color: COLORS.muted }}>Post an event or activity...</span>
                <div style={{ marginLeft: "auto", fontSize: 18, color: COLORS.accent }}>+</div>
              </div>
              </>
              )}
            </div>
          )}

          {/* ─── CALENDAR TAB ─── */}
          {tab === "calendar" && (
            <div>
              {/* Mini Calendar */}
              <div style={{
                background: COLORS.card, borderRadius: 20, padding: 16,
                border: `1px solid ${COLORS.border}`, marginBottom: 14,
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                  <span style={{ fontSize: 15, fontWeight: 700, color: COLORS.text }}>March 2026</span>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button className="press" style={{ background: COLORS.accentSoft, border: "none", color: COLORS.accent, borderRadius: 8, width: 28, height: 28, cursor: "pointer", fontSize: 14 }}>‹</button>
                    <button className="press" style={{ background: COLORS.accentSoft, border: "none", color: COLORS.accent, borderRadius: 8, width: 28, height: 28, cursor: "pointer", fontSize: 14 }}>›</button>
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4, marginBottom: 6 }}>
                  {DAYS.map(d => (
                    <div key={d} style={{ textAlign: "center", fontSize: 10, color: COLORS.muted, fontWeight: 600, padding: "2px 0" }}>{d}</div>
                  ))}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4 }}>
                  {/* offset for month start (Sunday) */}
                  {[0,1,2,3,4].map(i => <div key={`e${i}`} />)}
                  {MONTH_DAYS.map(({ day }) => {
                    const dots = getJoinedDotsForDay(day);
                    return (
                      <div key={day} className="press" onClick={() => setSelectedDay(day)} style={{
                        aspectRatio: "1", borderRadius: 10, display: "flex",
                        flexDirection: "column", alignItems: "center", justifyContent: "center",
                        background: selectedDay === day ? COLORS.accent : "transparent",
                        cursor: "pointer", gap: 2,
                      }}>
                        <span style={{
                          fontSize: 12, fontWeight: selectedDay === day ? 700 : 400,
                          color: selectedDay === day ? "#fff" : day === 6 ? COLORS.accent : COLORS.text,
                        }}>{day}</span>
                        {dots.length > 0 && (
                          <div style={{ display: "flex", gap: 2 }}>
                            {dots.slice(0, 3).map((c, i) => (
                              <div key={i} style={{ width: 4, height: 4, borderRadius: "50%", background: selectedDay === day ? "#fff" : c }} />
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Filter Chips */}
              <div style={{ display: "flex", gap: 8, marginBottom: 12, overflowX: "auto", paddingBottom: 4 }}>
                {["all", "chapel", "sports", "social", "dining"].map(f => (
                  <div key={f} className="chip" onClick={() => setFilter(f)} style={{
                    padding: "6px 14px", borderRadius: 20,
                    background: filter === f ? COLORS.accent : COLORS.card,
                    color: filter === f ? "#fff" : COLORS.lighter,
                    fontSize: 11, fontWeight: 600, flexShrink: 0,
                    border: `1px solid ${filter === f ? COLORS.accent : COLORS.border}`,
                    textTransform: "capitalize",
                  }}>{f === "all" ? "All" : typeLabel[f]}</div>
                ))}
              </div>

              {/* My Schedule Section */}
              {joinedToday.length > 0 && (
                <div style={{ marginBottom: 20 }}>
                  <div style={{ fontSize: 11, color: COLORS.accent, fontWeight: 700, marginBottom: 10, textTransform: "uppercase", letterSpacing: 1 }}>My Schedule</div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {joinedToday.map(ev => (
                      <div key={`joined-${ev.id}`} style={{
                        background: COLORS.accentSoft, borderRadius: 14, padding: "10px 14px",
                        display: "flex", alignItems: "center", gap: 10, border: `1px solid ${COLORS.accent}33`
                      }}>
                        <span style={{ fontSize: 18 }}>{ev.icon}</span>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 12, fontWeight: 700, color: COLORS.text }}>{ev.title}</div>
                          <div style={{ fontSize: 10, color: COLORS.accent }}>{ev.time}</div>
                        </div>
                        <button onClick={() => toggleJoin(ev.id)} style={{ background: "none", border: "none", color: COLORS.muted, fontSize: 14, cursor: "pointer" }}>✕</button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Events List */}
              <div style={{ fontSize: 11, color: COLORS.muted, fontWeight: 600, marginBottom: 8, textTransform: "uppercase", letterSpacing: 1 }}>
                {isFocusMode ? "Your events only" : filter === "all" ? "All Upcoming Events" : `${typeLabel[filter]} Events`}
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {filteredEvents.map(ev => (
                  <div key={ev.id} className="card-hover" style={{
                    background: COLORS.card, borderRadius: 18, padding: "14px 16px",
                    border: `1px solid ${ev.color}33`,
                    display: "flex", alignItems: "center", gap: 14,
                    opacity: joinedEvents[ev.id] && ev.day !== selectedDay ? 0.6 : 1
                  }}>
                    <div style={{
                      width: 46, height: 46, borderRadius: 14,
                      background: `${ev.color}22`, display: "flex",
                      alignItems: "center", justifyContent: "center", fontSize: 22, flexShrink: 0,
                    }}>{ev.icon}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 14, fontWeight: 700, color: COLORS.text }}>{ev.title}</div>
                      <div style={{ display: "flex", gap: 8, marginTop: 3, alignItems: "center" }}>
                        <span style={{ fontSize: 11, color: ev.color }}>{ev.time}</span>
                        {ev.credits && <span style={{ fontSize: 9, background: COLORS.pink + "22", color: COLORS.pink, padding: "1px 6px", borderRadius: 4, fontWeight: 700 }}>CHAPEL CREDIT</span>}
                        {ev.day !== selectedDay && <span style={{ fontSize: 9, color: COLORS.muted }}>March {ev.day}</span>}
                      </div>
                      {ev.attending > 0 && <div style={{ fontSize: 10, color: COLORS.muted, marginTop: 2 }}>👥 {ev.attending} going</div>}
                    </div>
                    <button className="press" onClick={() => toggleJoin(ev.id)} style={{
                      padding: "7px 14px", borderRadius: 10, border: "none",
                      background: joinedEvents[ev.id] ? COLORS.green : COLORS.accentSoft,
                      color: joinedEvents[ev.id] ? "#fff" : COLORS.accent,
                      fontSize: 11, fontWeight: 700, cursor: "pointer", fontFamily: "inherit",
                    }}>{joinedEvents[ev.id] ? "✓ Going" : "Join"}</button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ─── DINING TAB ─── */}
          {tab === "dining" && (
            <div>
              <div style={{
                background: `linear-gradient(135deg, ${COLORS.orange}22, ${COLORS.card})`,
                borderRadius: 20, padding: 18, border: `1px solid ${COLORS.orange}33`, marginBottom: 14,
              }}>
                <div style={{ fontSize: 22 }}>🍽️</div>
                <div style={{ fontSize: 18, fontWeight: 700, color: COLORS.text, marginTop: 6 }}>Today's Menu</div>
                <div style={{ fontSize: 12, color: COLORS.orange, marginTop: 2 }}>March 6 · Opens 11:30 AM</div>
              </div>

              {[
                { meal: "Breakfast", time: "7:00 – 9:00 AM", items: ["Scrambled Eggs", "Bacon & Sausage", "French Toast", "Fresh Fruit"], icon: "🥞" },
                { meal: "Lunch", time: "11:30 AM – 1:30 PM", items: ["Taco Bar 🌮", "Southwest Salad", "Chicken Tortilla Soup", "Churros for Dessert 🎉"], icon: "🌮", highlight: true },
                { meal: "Dinner", time: "5:00 – 7:00 PM", items: ["Grilled Chicken", "Mashed Potatoes", "Steamed Broccoli", "Dinner Rolls"], icon: "🍗" },
              ].map(({ meal, time, items, icon, highlight }) => (
                <div key={meal} style={{
                  background: COLORS.card, borderRadius: 18, padding: 16,
                  border: `1px solid ${highlight ? COLORS.orange + "44" : COLORS.border}`, marginBottom: 10,
                }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10, alignItems: "center" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span style={{ fontSize: 24 }}>{icon}</span>
                      <div>
                        <div style={{ fontSize: 14, fontWeight: 700, color: COLORS.text }}>{meal}</div>
                        <div style={{ fontSize: 11, color: COLORS.muted }}>{time}</div>
                      </div>
                    </div>
                    {highlight && <span style={{ fontSize: 10, background: COLORS.orange + "22", color: COLORS.orange, padding: "3px 8px", borderRadius: 6, fontWeight: 700 }}>POPULAR</span>}
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {items.map(item => (
                      <div key={item} style={{
                        display: "flex", alignItems: "center", gap: 8,
                        fontSize: 12, color: COLORS.lighter,
                      }}>
                        <div style={{ width: 5, height: 5, borderRadius: "50%", background: COLORS.orange, flexShrink: 0 }} />
                        {item}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ─── DEALS TAB ─── */}
          {tab === "deals" && (
            <div>
              <div style={{ fontSize: 11, color: COLORS.muted, fontWeight: 600, marginBottom: 12, textTransform: "uppercase", letterSpacing: 1 }}>Local Business Partners</div>
              {DEALS.map(d => (
                <div key={d.name} className="card-hover" style={{
                  background: COLORS.card, borderRadius: 18, padding: "16px",
                  border: `1px solid ${d.color}33`, marginBottom: 10,
                  display: "flex", alignItems: "center", gap: 14,
                }}>
                  <div style={{
                    width: 50, height: 50, borderRadius: 16,
                    background: `${d.color}22`, display: "flex",
                    alignItems: "center", justifyContent: "center", fontSize: 26, flexShrink: 0,
                  }}>{d.icon}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 15, fontWeight: 700, color: COLORS.text }}>{d.name}</div>
                    <div style={{ fontSize: 12, color: COLORS.lighter, marginTop: 3 }}>{d.deal}</div>
                  </div>
                  <div 
                    onClick={() => setClaimedDeals(prev => ({ ...prev, [d.name]: true }))}
                    style={{
                      padding: "6px 12px", borderRadius: 10,
                      background: claimedDeals[d.name] ? COLORS.green + "22" : `${d.color}22`, 
                      color: claimedDeals[d.name] ? COLORS.green : d.color,
                      fontSize: 11, fontWeight: 700, cursor: "pointer",
                    }}
                  >
                    {claimedDeals[d.name] ? "Claimed" : "Show ID"}
                  </div>
                </div>
              ))}
              <div style={{
                background: COLORS.card, borderRadius: 18, padding: 16,
                border: `1px dashed ${COLORS.border}`, textAlign: "center", marginTop: 4,
              }}>
                <div style={{ fontSize: 24, marginBottom: 6 }}>🏪</div>
                <div style={{ fontSize: 13, color: COLORS.muted }}>Want to partner with Atlas?</div>
                <div style={{ fontSize: 11, color: COLORS.accent, marginTop: 4, cursor: "pointer" }}>Contact us →</div>
              </div>
            </div>
          )}

        </div>

        {/* Bottom Nav */}
        <div style={{
          position: "absolute", bottom: 0, left: 0, right: 0,
          background: `${COLORS.bg}E8`, backdropFilter: "blur(20px)",
          borderTop: `1px solid ${COLORS.border}`,
          padding: "10px 20px 24px",
          display: "flex", justifyContent: "space-around",
        }}>
          {[
            { key: "feed", icon: "🏠", label: "Home" },
            { key: "calendar", icon: "📅", label: "Events" },
            { key: "dining", icon: "🍽️", label: "Dining" },
            { key: "deals", icon: "💰", label: "Deals" },
            { key: "profile", icon: "👤", label: "Profile" },
          ].map(n => (
            <button key={n.key} className="press" onClick={() => n.key !== "profile" && setTab(n.key)} style={{
              background: "none", border: "none", cursor: "pointer",
              display: "flex", flexDirection: "column", alignItems: "center", gap: 3,
              color: tab === n.key ? COLORS.accent : COLORS.muted,
              fontFamily: "inherit", fontSize: 10, fontWeight: 600,
            }}>
              <span style={{ fontSize: 20 }}>{n.icon}</span>
              {n.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
