'use client'
// app/[lang]/profile/page.tsx

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { auth } from '@/lib/firebase'
import { onAuthStateChanged, signOut, User } from 'firebase/auth'
import { Lang } from '@/lib/translations'
import Header from '@/components/Header'
import Footer from '@/components/Footer'

/* ── Types ── */
interface UserProfile { name: string; email: string; joinDate: any; totalSavings: number; totalDealsClicked: number; totalSearches: number }
interface SearchItem { id: string; query: string; timestamp: any }
interface ClickItem { id: string; title: string; titleTe?: string; emoji: string; store: string; category: string; price: number; originalPrice: number; savings: number; link: string; clickedAt: any }

/* ── Helpers ── */
function fmt(ts: any) {
  if (!ts) return '—'
  try { const d = ts.toDate ? ts.toDate() : new Date(ts); return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) } catch { return '—' }
}
function ago(ts: any) {
  if (!ts) return ''
  try {
    const d = ts.toDate ? ts.toDate() : new Date(ts)
    const s = Math.floor((Date.now() - d.getTime()) / 1000)
    if (s < 60) return 'just now'; if (s < 3600) return `${Math.floor(s / 60)}m ago`
    if (s < 86400) return `${Math.floor(s / 3600)}h ago`; return `${Math.floor(s / 86400)}d ago`
  } catch { return '' }
}
function fmtdt(ts: any) {
  if (!ts) return '—'
  try { const d = ts.toDate ? ts.toDate() : new Date(ts); return d.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) } catch { return '—' }
}

const CAT_EMOJI: Record<string, string> = { mobiles: '📱', laptops: '💻', audio: '🎧', tvs: '📺', fashion: '👗', home: '🏠', grocery: '🛒', gaming: '🎮', health: '💊', cameras: '📷' }
const STORE_CLR: Record<string, string> = { Flipkart: '#F7C948', Amazon: '#FF9900', Croma: '#00A3E0', AJIO: '#E91E63', Myntra: '#F50057', Meesho: '#9C27B0' }

/* ── Safe Firestore loader — returns empty data if DB offline/missing ── */
async function safeLoadProfile(uid: string): Promise<{
  profile: UserProfile | null
  searches: SearchItem[]
  clicks: ClickItem[]
  dbError: string | null
}> {
  // Dynamically import Firestore only when needed
  try {
    const { getFirestore, doc, getDoc, collection, getDocs, query, orderBy, limit } = await import('firebase/firestore')
    const { default: app } = await import('@/lib/firebase')
    const db = getFirestore(app)

    // Try fetching profile first — if this throws "offline", db doesn't exist yet
    let profile: UserProfile | null = null
    try {
      const snap = await getDoc(doc(db, 'users', uid))
      if (snap.exists()) profile = snap.data() as UserProfile
    } catch (e: any) {
      if (e?.code === 'unavailable' || e?.code === 'failed-precondition' || e?.message?.includes('offline')) {
        return { profile: null, searches: [], clicks: [], dbError: 'firestore-offline' }
      }
      // permission-denied or not-found = DB exists, just no doc yet — that's fine
    }

    // Load searches
    let searches: SearchItem[] = []
    try {
      const snap = await getDocs(query(collection(db, 'users', uid, 'searchHistory'), orderBy('timestamp', 'desc'), limit(30)))
      searches = snap.docs.map(d => ({ id: d.id, ...d.data() } as SearchItem))
    } catch { /* subcollection missing = fine */ }

    // Load clicks
    let clicks: ClickItem[] = []
    try {
      const snap = await getDocs(query(collection(db, 'users', uid, 'clickHistory'), orderBy('clickedAt', 'desc'), limit(50)))
      clicks = snap.docs.map(d => ({ id: d.id, ...d.data() } as ClickItem))
    } catch { /* subcollection missing = fine */ }

    return { profile, searches, clicks, dbError: null }

  } catch (e: any) {
    console.error('safeLoadProfile CRITICAL ERROR:', {
      code: e?.code,
      message: e?.message,
      stack: e?.stack,
      fullError: e
    })
    return { profile: null, searches: [], clicks: [], dbError: e?.code || 'unknown' }
  }
}

/* ── Stat card ── */
function Stat({ icon, val, label, bg }: { icon: string; val: string | number; label: string; bg: string }) {
  return (
    <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 16, padding: '20px 22px', display: 'flex', alignItems: 'center', gap: 16 }}>
      <div style={{ width: 50, height: 50, borderRadius: 14, background: bg, display: 'grid', placeItems: 'center', fontSize: 22, flexShrink: 0 }}>{icon}</div>
      <div>
        <div style={{ fontSize: 22, fontWeight: 800, lineHeight: 1.1 }}>{val}</div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3, fontWeight: 600 }}>{label}</div>
      </div>
    </div>
  )
}

/* ══════════════════════════════════════════════════════════
   MAIN COMPONENT
══════════════════════════════════════════════════════════ */
export default function ProfilePage({ params }: { params: { lang: Lang } }) {
  const lang = params.lang
  const router = useRouter()

  const [authUser, setAuthUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [searches, setSearches] = useState<SearchItem[]>([])
  const [clicks, setClicks] = useState<ClickItem[]>([])
  const [tab, setTab] = useState<'overview' | 'searches' | 'deals'>('overview')
  const [loading, setLoading] = useState(true)
  const [dbError, setDbError] = useState<string | null>(null)
  const [editName, setEditName] = useState(false)
  const [newName, setNewName] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) { router.push(`/${lang}/auth`); return }
      setAuthUser(user)

      // Load data — never throws, returns empty on error
      const result = await safeLoadProfile(user.uid)
      setProfile(result.profile)
      setSearches(result.searches)
      setClicks(result.clicks)
      setDbError(result.dbError)
      setLoading(false)
    })
    return () => unsub()
  }, [])

  async function saveName() {
    if (!authUser || !newName.trim()) return
    setSaving(true)
    try {
      const { updateProfile } = await import('firebase/auth')
      await updateProfile(authUser, { displayName: newName.trim() })
      try {
        const { getFirestore, doc, updateDoc } = await import('firebase/firestore')
        const { default: app } = await import('@/lib/firebase')
        await updateDoc(doc(getFirestore(app), 'users', authUser.uid), { name: newName.trim() })
      } catch { /* db might not exist yet */ }
      setProfile(p => p ? { ...p, name: newName.trim() } : p)
      setEditName(false)
    } catch (e) { console.error(e) }
    setSaving(false)
  }

  async function clearSearches() {
    if (!authUser || !confirm('Clear all search history?')) return
    try {
      const { getFirestore, doc, deleteDoc } = await import('firebase/firestore')
      const { default: app } = await import('@/lib/firebase')
      const db = getFirestore(app)
      await Promise.all(searches.map(s => deleteDoc(doc(db, 'users', authUser.uid, 'searchHistory', s.id))))
    } catch { /* ignore */ }
    setSearches([])
  }

  // Derived
  const catMap: Record<string, { count: number; savings: number }> = {}
  clicks.forEach(c => {
    if (!catMap[c.category]) catMap[c.category] = { count: 0, savings: 0 }
    catMap[c.category].count++
    catMap[c.category].savings += c.savings || 0
  })
  const topCats = Object.entries(catMap).sort((a, b) => b[1].count - a[1].count).slice(0, 5)
  const totalSav = profile?.totalSavings ?? clicks.reduce((s, c) => s + (c.savings || 0), 0)

  /* ── Loading ── */
  if (loading) return (
    <>
      <Header lang={lang} />
      <div style={{ minHeight: '70vh', display: 'grid', placeItems: 'center' }}>
        <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>👤</div>
          <div style={{ fontSize: 15 }}>{lang === 'te' ? 'లోడ్ అవుతున్నది...' : 'Loading your profile...'}</div>
        </div>
      </div>
      <Footer lang={lang} />
    </>
  )

  /* ── Firestore not set up banner ── */
  const DbBanner = dbError === 'firestore-offline' ? (
    <div style={{
      background: 'rgba(245,197,24,0.08)', border: '1px solid rgba(245,197,24,0.25)',
      borderRadius: 16, padding: '20px 24px', marginBottom: 24,
      display: 'flex', gap: 16, alignItems: 'flex-start',
    }}>
      <div style={{ fontSize: 28, flexShrink: 0 }}>⚠️</div>
      <div>
        <div style={{ fontWeight: 800, color: '#F5C518', marginBottom: 6 }}>
          Firestore Database not set up yet
        </div>
        <div style={{ fontSize: 13, color: '#94a3b8', lineHeight: 1.7 }}>
          Your account works fine, but search history and deal tracking require Firestore.<br />
          <strong style={{ color: 'white' }}>Fix in 2 minutes:</strong><br />
          1. Go to <a href="https://console.firebase.google.com/project/telegram-6d3f0/firestore" target="_blank" rel="noopener noreferrer" style={{ color: '#60a5fa' }}>Firebase Console → Firestore Database</a><br />
          2. Click <strong style={{ color: 'white' }}>Create database</strong> → Production mode → Region: <code style={{ background: '#0f172a', padding: '1px 6px', borderRadius: 4, fontSize: 12 }}>asia-south1</code> → Done<br />
          3. Refresh this page
        </div>
        <a href="https://console.firebase.google.com/project/telegram-6d3f0/firestore" target="_blank" rel="noopener noreferrer" style={{
          display: 'inline-block', marginTop: 12,
          background: '#F5C518', color: '#000', fontWeight: 700, fontSize: 13,
          padding: '8px 16px', borderRadius: 8,
        }}>Open Firebase Console →</a>
      </div>
    </div>
  ) : null

  /* ══════ RENDER ══════ */
  return (
    <>
      <Header lang={lang} />
      <main style={{ minHeight: '80vh' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', padding: '40px clamp(16px,4vw,40px) 80px' }}>

          {DbBanner}

          {/* ── Profile header ── */}
          <div style={{
            background: 'linear-gradient(135deg,#161616,#1a1a1a)', border: '1px solid var(--card-border)',
            borderRadius: 24, padding: '32px 36px', marginBottom: 24,
            display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap', position: 'relative', overflow: 'hidden',
          }}>
            <div style={{ position: 'absolute', top: -60, right: -60, width: 200, height: 200, borderRadius: '50%', background: 'radial-gradient(ellipse,rgba(255,107,0,0.08),transparent 70%)', pointerEvents: 'none' }} />

            {/* Avatar */}
            <div style={{ width: 72, height: 72, borderRadius: '50%', flexShrink: 0, background: 'linear-gradient(135deg,#FF6B00,#C0392B)', display: 'grid', placeItems: 'center', fontSize: 30, fontWeight: 800, color: 'white', border: '3px solid rgba(255,107,0,0.3)' }}>
              {(profile?.name || authUser?.displayName || authUser?.email || '?')[0].toUpperCase()}
            </div>

            {/* Info */}
            <div style={{ flex: 1, minWidth: 200 }}>
              {editName ? (
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6, flexWrap: 'wrap' }}>
                  <input value={newName} onChange={e => setNewName(e.target.value)} onKeyDown={e => e.key === 'Enter' && saveName()} autoFocus
                    style={{ background: '#0f0f0f', border: '1px solid #FF6B00', borderRadius: 8, color: 'white', fontFamily: 'Sora,sans-serif', fontSize: 15, fontWeight: 700, padding: '7px 12px', outline: 'none' }} />
                  <button onClick={saveName} disabled={saving} style={{ background: 'linear-gradient(135deg,#FF6B00,#C0392B)', border: 'none', color: 'white', borderRadius: 7, padding: '7px 14px', fontFamily: 'Sora,sans-serif', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>{saving ? '…' : 'Save'}</button>
                  <button onClick={() => setEditName(false)} style={{ background: '#1e1e1e', border: '1px solid #333', color: '#888', borderRadius: 7, padding: '7px 12px', cursor: 'pointer', fontFamily: 'Sora,sans-serif', fontSize: 13 }}>Cancel</button>
                </div>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                  <h1 style={{ fontSize: 22, fontWeight: 800 }}>{profile?.name || authUser?.displayName || authUser?.email?.split('@')[0] || 'User'}</h1>
                  <button onClick={() => { setNewName(profile?.name || authUser?.displayName || ''); setEditName(true) }}
                    style={{ background: 'none', border: '1px solid #333', borderRadius: 6, color: '#666', fontSize: 11, padding: '3px 8px', cursor: 'pointer', fontFamily: 'Sora,sans-serif' }}>✏️ Edit</button>
                </div>
              )}
              <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>{authUser?.email}</div>
              <div style={{ fontSize: 12, color: '#555' }}>{lang === 'te' ? 'చేరిన తేదీ:' : 'Member since'} {fmt(profile?.joinDate)}</div>
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <Link href={`/${lang}`} style={{ background: '#1a1a1a', border: '1px solid #2a2a2a', color: 'var(--text-muted)', fontSize: 13, fontWeight: 600, padding: '9px 16px', borderRadius: 10 }}>
                🔥 {lang === 'te' ? 'డీల్స్' : 'Browse Deals'}
              </Link>
              <button onClick={() => signOut(auth).then(() => router.push(`/${lang}`))}
                style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#f87171', fontSize: 13, fontWeight: 600, padding: '9px 16px', borderRadius: 10, cursor: 'pointer', fontFamily: 'Sora,sans-serif' }}>
                🚪 {lang === 'te' ? 'లాగ్‌అవుట్' : 'Logout'}
              </button>
            </div>
          </div>

          {/* ── Stats ── */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(210px,1fr))', gap: 14, marginBottom: 24 }}>
            <Stat icon="💰" val={`₹${totalSav.toLocaleString('en-IN')}`} label={lang === 'te' ? 'మొత్తం ఆదా' : 'Total Saved'} bg="rgba(34,197,94,0.15)" />
            <Stat icon="🛍️" val={profile?.totalDealsClicked ?? clicks.length} label={lang === 'te' ? 'డీల్స్ చూసారు' : 'Deals Clicked'} bg="rgba(255,107,0,0.15)" />
            <Stat icon="🔍" val={profile?.totalSearches ?? searches.length} label={lang === 'te' ? 'వెతికిన సార్లు' : 'Searches'} bg="rgba(34,158,217,0.15)" />
            <Stat icon="⭐" val={topCats[0] ? `${CAT_EMOJI[topCats[0][0]] || '🛍️'} ${topCats[0][0]}` : '—'} label={lang === 'te' ? 'ఇష్టమైన వర్గం' : 'Top Category'} bg="rgba(245,197,24,0.15)" />
          </div>

          {/* ── Tabs ── */}
          <div style={{ display: 'flex', gap: 4, marginBottom: 24, background: '#0f0f0f', padding: 4, borderRadius: 14, width: 'fit-content', border: '1px solid #1e1e1e' }}>
            {[
              { id: 'overview', label: '📊 ' + (lang === 'te' ? 'అవలోకనం' : 'Overview') },
              { id: 'searches', label: `🔍 ${lang === 'te' ? 'వెతుకులు' : 'Searches'} (${searches.length})` },
              { id: 'deals', label: `🛍️ ${lang === 'te' ? 'డీల్స్' : 'Deals'} (${clicks.length})` },
            ].map(t => (
              <button key={t.id} onClick={() => setTab(t.id as any)} style={{
                padding: '9px 18px', borderRadius: 10, border: 'none',
                background: tab === t.id ? 'linear-gradient(135deg,#FF6B00,#C0392B)' : 'none',
                color: tab === t.id ? 'white' : '#666',
                fontFamily: 'Sora,sans-serif', fontSize: 13, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap',
              }}>{t.label}</button>
            ))}
          </div>

          {/* ══ OVERVIEW ══ */}
          {tab === 'overview' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>

              {/* Big savings banner */}
              <div style={{ gridColumn: '1/-1', background: 'linear-gradient(135deg,rgba(34,197,94,0.07),rgba(34,197,94,0.02))', border: '1px solid rgba(34,197,94,0.2)', borderRadius: 20, padding: '28px 32px', display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
                <div style={{ fontSize: 52 }}>💰</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 12, color: '#4ade80', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8 }}>
                    {lang === 'te' ? '🎉 మీరు ఆదా చేసిన మొత్తం' : '🎉 Your Total Savings'}
                  </div>
                  <div style={{ fontSize: 48, fontWeight: 900, color: '#4ade80', lineHeight: 1, marginBottom: 8 }}>₹{totalSav.toLocaleString('en-IN')}</div>
                  <div style={{ fontSize: 14, color: 'var(--text-muted)' }}>
                    {lang === 'te'
                      ? `${clicks.length} డీల్స్ ద్వారా మీరు ₹${totalSav.toLocaleString('en-IN')} ఆదా చేసారు!`
                      : `Saved ₹${totalSav.toLocaleString('en-IN')} across ${clicks.length} deals`}
                  </div>
                </div>
                <a href="https://t.me/megadealstelugu" target="_blank" rel="noopener noreferrer"
                  style={{ background: 'linear-gradient(135deg,#229ED9,#1A7BB4)', color: 'white', padding: '12px 22px', borderRadius: 12, fontWeight: 700, fontSize: 13, display: 'inline-flex', gap: 8, alignItems: 'center', flexShrink: 0 }}>
                  ✈ {lang === 'te' ? 'మరింత ఆదా' : 'Save More on Telegram'}
                </a>
              </div>

              {/* Top categories */}
              <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 20, padding: '24px 26px' }}>
                <h3 style={{ fontSize: 16, fontWeight: 800, marginBottom: 18 }}>🏆 {lang === 'te' ? 'టాప్ వర్గాలు' : 'Top Categories'}</h3>
                {topCats.length === 0
                  ? <div style={{ color: 'var(--text-muted)', fontSize: 14, textAlign: 'center', padding: '20px 0' }}>{lang === 'te' ? 'ఇంకా డీల్స్ చూడలేదు' : 'No deals clicked yet'}</div>
                  : topCats.map(([cat, data], i) => (
                    <div key={cat} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                      <div style={{ width: 32, height: 32, borderRadius: 8, background: i === 0 ? 'rgba(245,197,24,0.15)' : '#1e1e1e', display: 'grid', placeItems: 'center', fontSize: 16, flexShrink: 0 }}>{CAT_EMOJI[cat] || '🛍️'}</div>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                          <span style={{ fontSize: 13, fontWeight: 700, textTransform: 'capitalize' }}>{cat}</span>
                          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{data.count} clicks</span>
                        </div>
                        <div style={{ height: 4, background: '#2a2a2a', borderRadius: 2, overflow: 'hidden' }}>
                          <div style={{ height: '100%', borderRadius: 2, background: 'linear-gradient(90deg,#FF6B00,#C0392B)', width: `${Math.round(data.count / (topCats[0][1].count || 1) * 100)}%` }} />
                        </div>
                      </div>
                      {data.savings > 0 && <div style={{ fontSize: 12, color: '#4ade80', fontWeight: 700, flexShrink: 0 }}>+₹{data.savings.toLocaleString('en-IN')}</div>}
                    </div>
                  ))
                }
              </div>

              {/* Recent searches */}
              <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 20, padding: '24px 26px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
                  <h3 style={{ fontSize: 16, fontWeight: 800 }}>🔍 {lang === 'te' ? 'ఇటీవలి వెతుకులు' : 'Recent Searches'}</h3>
                  <button onClick={() => setTab('searches')} style={{ background: 'none', border: 'none', color: 'var(--saffron)', fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'Sora,sans-serif' }}>View all →</button>
                </div>
                {searches.length === 0
                  ? <div style={{ color: 'var(--text-muted)', fontSize: 14, textAlign: 'center', padding: '20px 0' }}>{lang === 'te' ? 'ఇంకా వెతకలేదు' : 'No searches yet'}</div>
                  : searches.slice(0, 5).map(s => (
                    <Link key={s.id} href={`/${lang}/search?q=${encodeURIComponent(s.query)}`}
                      style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 12px', background: '#111', border: '1px solid #1e1e1e', borderRadius: 10, marginBottom: 8, color: 'var(--text-primary)' }}>
                      <span>🔍</span>
                      <span style={{ flex: 1, fontSize: 13, fontWeight: 600 }}>{s.query}</span>
                      <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{ago(s.timestamp)}</span>
                    </Link>
                  ))
                }
              </div>

              {/* Recent deals */}
              <div style={{ gridColumn: '1/-1', background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 20, padding: '24px 26px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
                  <h3 style={{ fontSize: 16, fontWeight: 800 }}>🛍️ {lang === 'te' ? 'ఇటీవలి డీల్స్' : 'Recently Clicked Deals'}</h3>
                  <button onClick={() => setTab('deals')} style={{ background: 'none', border: 'none', color: 'var(--saffron)', fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'Sora,sans-serif' }}>View all →</button>
                </div>
                {clicks.length === 0
                  ? (
                    <div style={{ textAlign: 'center', padding: '30px 0', color: 'var(--text-muted)' }}>
                      <div style={{ fontSize: 36, marginBottom: 12 }}>🛍️</div>
                      <div style={{ fontSize: 14, marginBottom: 14 }}>{lang === 'te' ? 'ఇంకా డీల్స్ చూడలేదు' : "You haven't clicked any deals yet"}</div>
                      <Link href={`/${lang}`} style={{ background: 'linear-gradient(135deg,#FF6B00,#C0392B)', color: 'white', padding: '10px 22px', borderRadius: 10, fontSize: 13, fontWeight: 700 }}>🔥 Browse Deals Now</Link>
                    </div>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))', gap: 12 }}>
                      {clicks.slice(0, 4).map(c => (
                        <a key={c.id} href={c.link} target="_blank" rel="noopener noreferrer"
                          style={{ background: '#111', border: '1px solid #1e1e1e', borderRadius: 14, padding: '14px 16px', display: 'flex', gap: 12, alignItems: 'flex-start', color: 'inherit' }}>
                          <div style={{ fontSize: 28, flexShrink: 0 }}>{c.emoji}</div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{lang === 'te' && c.titleTe ? c.titleTe : c.title}</div>
                            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginBottom: 4 }}>
                              <span style={{ fontSize: 15, fontWeight: 800 }}>₹{c.price?.toLocaleString('en-IN')}</span>
                              {c.originalPrice > c.price && <span style={{ fontSize: 12, color: 'var(--text-muted)', textDecoration: 'line-through' }}>₹{c.originalPrice?.toLocaleString('en-IN')}</span>}
                            </div>
                            {c.savings > 0 && <div style={{ display: 'inline-flex', gap: 4, background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.2)', color: '#4ade80', fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 100 }}>💰 Saved ₹{c.savings.toLocaleString('en-IN')}</div>}
                          </div>
                        </a>
                      ))}
                    </div>
                  )
                }
              </div>
            </div>
          )}

          {/* ══ SEARCHES TAB ══ */}
          {tab === 'searches' && (
            <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 20, padding: '26px 28px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 }}>
                <div>
                  <h2 style={{ fontSize: 18, fontWeight: 800 }}>🔍 {lang === 'te' ? 'వెతుకుల చరిత్ర' : 'Search History'}</h2>
                  <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 3 }}>{searches.length} {lang === 'te' ? 'వెతుకులు' : 'searches recorded'}</p>
                </div>
                {searches.length > 0 && (
                  <button onClick={clearSearches} style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#f87171', fontSize: 12, fontWeight: 600, padding: '8px 14px', borderRadius: 8, cursor: 'pointer', fontFamily: 'Sora,sans-serif' }}>🗑️ Clear</button>
                )}
              </div>
              {searches.length === 0
                ? (
                  <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)' }}>
                    <div style={{ fontSize: 40, marginBottom: 12 }}>🔍</div>
                    <div style={{ fontSize: 15, marginBottom: 16 }}>{lang === 'te' ? 'ఇంకా వెతకలేదు' : 'No searches yet'}</div>
                    <Link href={`/${lang}`} style={{ background: 'linear-gradient(135deg,#FF6B00,#C0392B)', color: 'white', padding: '10px 22px', borderRadius: 10, fontSize: 13, fontWeight: 700 }}>Start Searching</Link>
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))', gap: 10 }}>
                    {searches.map(s => (
                      <Link key={s.id} href={`/${lang}/search?q=${encodeURIComponent(s.query)}`}
                        style={{ display: 'flex', alignItems: 'center', gap: 12, background: '#111', border: '1px solid #1e1e1e', borderRadius: 12, padding: '12px 16px', color: 'var(--text-primary)' }}>
                        <div style={{ width: 34, height: 34, borderRadius: 9, background: 'rgba(34,158,217,0.1)', display: 'grid', placeItems: 'center', fontSize: 15, flexShrink: 0 }}>🔍</div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 14, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.query}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{fmtdt(s.timestamp)}</div>
                        </div>
                        <span style={{ fontSize: 12, color: 'var(--saffron)', fontWeight: 600, flexShrink: 0 }}>Search →</span>
                      </Link>
                    ))}
                  </div>
                )
              }
            </div>
          )}

          {/* ══ DEALS TAB ══ */}
          {tab === 'deals' && (
            <div>
              {clicks.length > 0 && (
                <div style={{ background: 'linear-gradient(135deg,rgba(34,197,94,0.08),rgba(34,197,94,0.02))', border: '1px solid rgba(34,197,94,0.2)', borderRadius: 16, padding: '18px 24px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                  <div style={{ fontSize: 32 }}>🎉</div>
                  <div>
                    <div style={{ fontSize: 18, fontWeight: 800, color: '#4ade80' }}>₹{totalSav.toLocaleString('en-IN')} {lang === 'te' ? 'ఆదా!' : 'Saved!'}</div>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 3 }}>{clicks.length} {lang === 'te' ? 'డీల్స్ క్లిక్ చేసారు' : 'deals clicked total'}</div>
                  </div>
                </div>
              )}

              <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 20, padding: '26px 28px' }}>
                <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 6 }}>🛍️ {lang === 'te' ? 'డీల్ చరిత్ర' : 'Deal History'}</h2>
                <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 22 }}>{lang === 'te' ? 'ఆదా చేసిన మొత్తాలతో సహా అన్ని డీల్స్' : 'All deals with savings highlighted'}</p>

                {clicks.length === 0
                  ? (
                    <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)' }}>
                      <div style={{ fontSize: 40, marginBottom: 12 }}>🛍️</div>
                      <div style={{ fontSize: 15, marginBottom: 16 }}>{lang === 'te' ? 'ఇంకా డీల్స్ చూడలేదు' : 'No deals clicked yet'}</div>
                      <Link href={`/${lang}`} style={{ background: 'linear-gradient(135deg,#FF6B00,#C0392B)', color: 'white', padding: '10px 22px', borderRadius: 10, fontSize: 13, fontWeight: 700 }}>🔥 Browse Deals</Link>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {clicks.map((c, i) => (
                        <div key={c.id} style={{ background: '#111', border: '1px solid #1e1e1e', borderRadius: 14, padding: '16px 18px', display: 'flex', alignItems: 'center', gap: 14 }}>
                          <div style={{ fontSize: 11, fontWeight: 800, color: '#555', width: 20, textAlign: 'center', flexShrink: 0 }}>#{i + 1}</div>
                          <div style={{ fontSize: 28, flexShrink: 0 }}>{c.emoji}</div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{lang === 'te' && c.titleTe ? c.titleTe : c.title}</div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                              <span style={{ fontSize: 11, fontWeight: 700, color: STORE_CLR[c.store] || '#888', background: 'rgba(255,255,255,0.05)', padding: '2px 8px', borderRadius: 100 }}>{c.store}</span>
                              <span style={{ fontSize: 11, color: 'var(--text-muted)', background: '#1e1e1e', padding: '2px 8px', borderRadius: 100, textTransform: 'capitalize' }}>{CAT_EMOJI[c.category] || '🛍️'} {c.category}</span>
                              <span style={{ fontSize: 11, color: '#555' }}>{ago(c.clickedAt)}</span>
                            </div>
                          </div>
                          <div style={{ textAlign: 'right', flexShrink: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, justifyContent: 'flex-end', marginBottom: 4 }}>
                              <span style={{ fontSize: 16, fontWeight: 800 }}>₹{c.price?.toLocaleString('en-IN')}</span>
                              {c.originalPrice > c.price && <span style={{ fontSize: 12, color: 'var(--text-muted)', textDecoration: 'line-through' }}>₹{c.originalPrice?.toLocaleString('en-IN')}</span>}
                            </div>
                            {c.savings > 0 && <div style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.2)', color: '#4ade80', fontSize: 11, fontWeight: 800, padding: '3px 10px', borderRadius: 100, whiteSpace: 'nowrap' }}>💰 Saved ₹{c.savings.toLocaleString('en-IN')}</div>}
                          </div>
                          <a href={c.link} target="_blank" rel="noopener noreferrer" style={{ background: 'rgba(255,107,0,0.1)', border: '1px solid rgba(255,107,0,0.2)', color: 'var(--saffron)', fontSize: 12, fontWeight: 700, padding: '7px 12px', borderRadius: 8, flexShrink: 0, whiteSpace: 'nowrap' }}>View →</a>
                        </div>
                      ))}
                      {/* Total */}
                      <div style={{ background: 'rgba(34,197,94,0.06)', border: '1px solid rgba(34,197,94,0.2)', borderRadius: 14, padding: '16px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ fontSize: 14, fontWeight: 700, color: '#4ade80' }}>🏆 {lang === 'te' ? 'మొత్తం ఆదా' : 'Total Saved'}</div>
                        <div style={{ fontSize: 22, fontWeight: 900, color: '#4ade80' }}>₹{totalSav.toLocaleString('en-IN')}</div>
                      </div>
                    </div>
                  )
                }
              </div>
            </div>
          )}

        </div>
      </main>
      <Footer lang={lang} />
    </>
  )
}
