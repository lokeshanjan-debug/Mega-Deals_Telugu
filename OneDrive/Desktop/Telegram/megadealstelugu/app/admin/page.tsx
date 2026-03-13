'use client'
// app/admin/page.tsx — Full Admin Dashboard with Deal Management + Profile
import { useState, useEffect } from 'react'
import { auth, db } from '@/lib/firebase'
import { signInWithEmailAndPassword, onAuthStateChanged, signOut, User, updateProfile, updatePassword, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth'
import { collection, query, orderBy, limit, getDocs, doc, deleteDoc, addDoc, serverTimestamp, getDoc, setDoc } from 'firebase/firestore'
import type { Deal } from '@/lib/deals'

const EMOJIS = ['📱', '💻', '🎧', '📺', '👗', '🏠', '🛒', '🎮', '💊', '📷', '⌚', '🖨']
const CATEGORIES = ['mobiles', 'laptops', 'audio', 'tvs', 'fashion', 'home', 'grocery', 'gaming', 'health', 'cameras']
const STORES = ['Flipkart', 'Amazon', 'Croma', 'AJIO', 'Myntra', 'Meesho', 'Nykaa', 'Tata Cliq']
const BADGES = ['HOT', 'LIGHTNING', 'NEW', 'LIMITED']

const defaultForm: Partial<Deal> = {
  title: '', titleTe: '', category: 'mobiles', store: 'Flipkart',
  price: 0, originalPrice: 0, discountPercent: 0,
  link: '', emoji: '📱', badge: 'HOT', active: true,
}

function inputStyle(focused = false): React.CSSProperties {
  return {
    width: '100%', padding: '10px 12px',
    background: '#0f172a', border: `1px solid ${focused ? '#FF6B00' : '#334155'}`,
    color: 'white', borderRadius: 8, outline: 'none',
    fontFamily: 'Sora, sans-serif', fontSize: 14,
    transition: 'border-color 0.2s',
    boxSizing: 'border-box',
  }
}

function SectionCard({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div style={{
      background: '#1e293b', border: '1px solid #334155',
      borderRadius: 20, padding: '28px',
      ...style,
    }}>
      {children}
    </div>
  )
}

export default function AdminPage() {
  const [user, setUser] = useState<User | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [adminChecking, setAdminChecking] = useState(false)
  const [loading, setLoading] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [form, setForm] = useState<Partial<Deal>>(defaultForm)
  const [successMsg, setSuccessMsg] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [recentDeals, setRecentDeals] = useState<any[]>([])
  const [loadingDeals, setLoadingDeals] = useState(false)
  const [activeTab, setActiveTab] = useState<'add' | 'list' | 'profile'>('add')

  // Profile state
  const [profileData, setProfileData] = useState<any>(null)
  const [displayName, setDisplayName] = useState('')
  const [savingName, setSavingName] = useState(false)
  const [nameMsg, setNameMsg] = useState('')
  const [currentPwd, setCurrentPwd] = useState('')
  const [newPwd, setNewPwd] = useState('')
  const [confirmPwd, setConfirmPwd] = useState('')
  const [pwdMsg, setPwdMsg] = useState('')
  const [changingPwd, setChangingPwd] = useState(false)
  const [stats, setStats] = useState({ totalDeals: 0, todayDeals: 0 })

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u)
      if (u) {
        setAdminChecking(true)
        try {
          const snap = await getDoc(doc(db, 'users', u.uid))
          const role = snap.exists() ? snap.data()?.role : null
          if (role === 'admin') {
            setIsAdmin(true)
            setDisplayName(u.displayName || '')
            loadAdminProfile(u)
            loadStats()
          } else {
            setIsAdmin(false)
            await signOut(auth)
          }
        } catch {
          setIsAdmin(false)
          await signOut(auth)
        } finally {
          setAdminChecking(false)
        }
      } else {
        setIsAdmin(false)
      }
      setLoading(false)
    })
    return () => unsub()
  }, [])

  useEffect(() => {
    if (user && activeTab === 'list') fetchDeals()
  }, [user, activeTab])

  async function loadAdminProfile(u: User) {
    try {
      const snap = await getDoc(doc(db, 'users', u.uid))
      if (snap.exists()) setProfileData(snap.data())
    } catch {
      // profile doc may not exist yet — that's OK
    }
  }

  async function loadStats() {
    try {
      const q = query(collection(db, 'deals'), orderBy('createdAt', 'desc'), limit(200))
      const snap = await getDocs(q)
      const allDeals = snap.docs.map(d => d.data())
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      const todayDeals = allDeals.filter(d => {
        try {
          const ts = d.createdAt?.toDate?.() ?? new Date(d.createdAt)
          return ts >= today
        } catch { return false }
      })
      setStats({ totalDeals: allDeals.length, todayDeals: todayDeals.length })
    } catch { /* ignore */ }
  }

  async function fetchDeals() {
    setLoadingDeals(true)
    try {
      const q = query(collection(db, 'deals'), orderBy('createdAt', 'desc'), limit(50))
      const snap = await getDocs(q)
      setRecentDeals(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    } catch (err: any) {
      console.error('Fetch deals error:', err)
    } finally {
      setLoadingDeals(false)
    }
  }

  async function deleteDeal(id: string) {
    if (!confirm('Remove this deal? It will be hidden from the site immediately.')) return
    try {
      // Delete from Firestore completely
      await deleteDoc(doc(db, 'deals', id))
      // Remove from local admin list instantly
      setRecentDeals(prev => prev.filter(d => d.id !== id))
      setStats(s => ({ ...s, totalDeals: s.totalDeals - 1 }))
    } catch (err: any) {
      alert(`Error deleting deal: ${err.message}`)
    }
  }

  const [loginAttempts, setLoginAttempts] = useState(0)
  const [lockUntil, setLockUntil] = useState<number>(0)

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoginError('')

    // Brute-force protection: lock after 5 failed attempts for 2 minutes
    if (Date.now() < lockUntil) {
      const secsLeft = Math.ceil((lockUntil - Date.now()) / 1000)
      setLoginError(`Too many failed attempts. Try again in ${secsLeft}s.`)
      return
    }

    try {
      await signInWithEmailAndPassword(auth, email, password)
      setLoginAttempts(0)
    } catch (err: any) {
      const nextAttempts = loginAttempts + 1
      setLoginAttempts(nextAttempts)
      if (nextAttempts >= 5) {
        setLockUntil(Date.now() + 2 * 60 * 1000)
        setLoginError('Too many failed attempts. Locked for 2 minutes.')
        return
      }
      const code = err.code
      if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
        setLoginError(`Wrong email or password. (${5 - nextAttempts} attempts left)`)
      } else if (code === 'auth/user-not-found') {
        setLoginError('No account found with this email.')
      } else if (code === 'auth/too-many-requests') {
        setLoginError('Too many requests. Please wait a few minutes.')
      } else {
        setLoginError(err.message)
      }
    }
  }

  const handleSubmitDeal = async (e: React.FormEvent) => {
    e.preventDefault()
    setSuccessMsg('')
    setSubmitting(true)
    try {
      const discount = form.discountPercent ||
        (form.price && form.originalPrice && form.originalPrice > form.price
          ? Math.round(((form.originalPrice - form.price) / form.originalPrice) * 100)
          : 0)
      const docRef = await addDoc(collection(db, 'deals'), {
        ...form,
        discountPercent: discount,
        createdAt: serverTimestamp(),
      })
      setSuccessMsg(`✅ Deal posted! ID: ${docRef.id}`)
      setForm(defaultForm)
      setStats(s => ({ ...s, totalDeals: s.totalDeals + 1, todayDeals: s.todayDeals + 1 }))
    } catch (err: any) {
      setSuccessMsg(`❌ Error: ${err.message}`)
    } finally {
      setSubmitting(false)
    }
  }

  const handleSaveDisplayName = async () => {
    if (!user || !displayName.trim()) return
    setSavingName(true)
    setNameMsg('')
    try {
      await updateProfile(user, { displayName: displayName.trim() })
      try {
        await setDoc(doc(db, 'users', user.uid), {
          name: displayName.trim(),
          email: user.email,
          role: 'admin',
          updatedAt: serverTimestamp(),
        }, { merge: true })
      } catch { /* db profile update may fail — non-critical */ }
      setNameMsg('✅ Display name updated!')
    } catch (err: any) {
      setNameMsg(`❌ ${err.message}`)
    } finally {
      setSavingName(false)
    }
  }

  const handleChangePassword = async () => {
    if (!user || !currentPwd || !newPwd || !confirmPwd) {
      setPwdMsg('❌ Please fill in all password fields.')
      return
    }
    if (newPwd !== confirmPwd) {
      setPwdMsg('❌ New passwords do not match.')
      return
    }
    if (newPwd.length < 8) {
      setPwdMsg('❌ Password must be at least 8 characters.')
      return
    }
    setChangingPwd(true)
    setPwdMsg('')
    try {
      // Re-authenticate first (required by Firebase for sensitive ops)
      const credential = EmailAuthProvider.credential(user.email!, currentPwd)
      await reauthenticateWithCredential(user, credential)
      await updatePassword(user, newPwd)
      setPwdMsg('✅ Password changed successfully!')
      setCurrentPwd('')
      setNewPwd('')
      setConfirmPwd('')
    } catch (err: any) {
      if (err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        setPwdMsg('❌ Current password is incorrect.')
      } else {
        setPwdMsg(`❌ ${err.message}`)
      }
    } finally {
      setChangingPwd(false)
    }
  }

  const field = (key: keyof Deal) => ({
    value: (form[key] as any) !== undefined ? (form[key] as any) : (['price', 'originalPrice', 'discountPercent'].includes(key as string) ? 0 : ''),
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setForm(prev => ({ ...prev, [key]: e.target.type === 'number' ? Number(e.target.value) : e.target.value })),
  })

  // ── Loading ───────────────────────────────────────────────────────
  if (loading || adminChecking) {
    return (
      <div style={{ display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ color: '#94a3b8', fontSize: 16 }}>⏳ Verifying access...</div>
      </div>
    )
  }

  // ── Login Screen ──────────────────────────────────────────────────
  if (!user || !isAdmin) {
    return (
      <div style={{ display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
        <form onSubmit={handleLogin} style={{
          background: '#1e293b', padding: '40px 36px', borderRadius: 20,
          width: '100%', maxWidth: 400, border: '1px solid #334155',
          boxShadow: '0 24px 60px rgba(0,0,0,0.5)',
        }}>
          <div style={{ textAlign: 'center', marginBottom: 28 }}>
            <div style={{
              width: 52, height: 52, borderRadius: 14,
              background: 'linear-gradient(135deg, #FF6B00, #C0392B)',
              display: 'grid', placeItems: 'center',
              fontSize: 26, margin: '0 auto 12px',
            }}>⚙️</div>
            <h1 style={{ fontSize: 22, fontWeight: 800 }}>Admin Login</h1>
            <p style={{ color: '#64748b', fontSize: 13, marginTop: 4 }}>MegaDealsTelugu Dashboard</p>
          </div>

          {loginError && (
            <div style={{
              background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
              color: '#f87171', borderRadius: 8, padding: '10px 12px',
              fontSize: 13, marginBottom: 16,
            }}>🔒 {loginError}</div>
          )}

          <div style={{
            background: 'rgba(255,107,0,0.07)', border: '1px solid rgba(255,107,0,0.2)',
            borderRadius: 8, padding: '10px 12px', fontSize: 12,
            color: '#94a3b8', marginBottom: 16,
          }}>🛡️ Access restricted to authorized admins only.</div>

          <div style={{ marginBottom: 14 }}>
            <label style={{ display: 'block', marginBottom: 5, fontSize: 12, color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Email</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} required style={inputStyle()} />
          </div>

          <div style={{ marginBottom: 22 }}>
            <label style={{ display: 'block', marginBottom: 5, fontSize: 12, color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Password</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} required style={inputStyle()} />
          </div>

          <button type="submit" style={{
            width: '100%', padding: '13px',
            background: 'linear-gradient(135deg, #FF6B00, #C0392B)',
            color: 'white', border: 'none', borderRadius: 10,
            fontWeight: 700, fontSize: 15, cursor: 'pointer',
            fontFamily: 'Sora, sans-serif',
          }}>
            🔑 Sign In
          </button>
        </form>
      </div>
    )
  }

  // ── Dashboard ─────────────────────────────────────────────────────
  const TABS = [
    { id: 'add', label: '➕ Add Deal' },
    { id: 'list', label: '📋 Manage Deals' },
    { id: 'profile', label: '👤 My Profile' },
  ]

  return (
    <div style={{ maxWidth: 960, margin: '0 auto', padding: '40px 20px' }}>

      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 800 }}>⚙️ Admin Dashboard</h1>
          <p style={{ color: '#64748b', fontSize: 13, marginTop: 3 }}>
            {user.displayName ? `👋 ${user.displayName}` : user.email}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <a href="/" style={{
            padding: '8px 14px', background: '#1e293b', border: '1px solid #334155',
            borderRadius: 8, color: '#94a3b8', fontSize: 13, fontWeight: 600, textDecoration: 'none',
          }}>← View Site</a>
          <button onClick={() => signOut(auth)} style={{
            padding: '8px 14px', background: '#7f1d1d', border: '1px solid #991b1b',
            borderRadius: 8, color: '#fca5a5', fontSize: 13, fontWeight: 600,
            cursor: 'pointer', fontFamily: 'Sora, sans-serif',
          }}>🚪 Logout</button>
        </div>
      </div>

      {/* ── Stats Bar ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 12, marginBottom: 28 }}>
        {[
          { icon: '🛍️', val: stats.totalDeals, label: 'Total Deals' },
          { icon: '📅', val: stats.todayDeals, label: "Today's Deals" },
          { icon: '📧', val: user.email?.split('@')[0], label: 'Admin Account' },
          { icon: user.emailVerified ? '✅' : '⚠️', val: user.emailVerified ? 'Verified' : 'Not Verified', label: 'Email Status' },
        ].map(s => (
          <div key={s.label} style={{
            background: '#1e293b', border: '1px solid #334155', borderRadius: 14,
            padding: '16px 18px', display: 'flex', alignItems: 'center', gap: 12,
          }}>
            <div style={{ fontSize: 22, flexShrink: 0 }}>{s.icon}</div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 800, lineHeight: 1.1 }}>{s.val}</div>
              <div style={{ fontSize: 11, color: '#64748b', marginTop: 2, fontWeight: 600 }}>{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Tabs ── */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 24, background: '#0f172a', padding: 4, borderRadius: 12, width: 'fit-content' }}>
        {TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            style={{
              padding: '9px 20px', borderRadius: 9, border: 'none',
              background: activeTab === tab.id ? 'linear-gradient(135deg, #FF6B00, #C0392B)' : 'none',
              color: activeTab === tab.id ? 'white' : '#64748b',
              fontFamily: 'Sora, sans-serif', fontSize: 13, fontWeight: 700,
              cursor: 'pointer', transition: 'all 0.2s',
            }}
          >{tab.label}</button>
        ))}
      </div>

      {/* ══════════════════════════════════════
          TAB: ADD DEAL
      ══════════════════════════════════════ */}
      {activeTab === 'add' && (
        <SectionCard>
          <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 6 }}>Add New Deal</h2>
          <p style={{ color: '#64748b', fontSize: 13, marginBottom: 24 }}>Fill in all details to post a new deal on the site.</p>

          {successMsg && (
            <div style={{
              background: successMsg.startsWith('✅') ? 'rgba(22,163,74,0.1)' : 'rgba(239,68,68,0.1)',
              border: `1px solid ${successMsg.startsWith('✅') ? 'rgba(22,163,74,0.3)' : 'rgba(239,68,68,0.3)'}`,
              color: successMsg.startsWith('✅') ? '#86efac' : '#f87171',
              padding: '12px 14px', borderRadius: 10, marginBottom: 20, fontSize: 13,
            }}>{successMsg}</div>
          )}

          <form onSubmit={handleSubmitDeal} style={{ display: 'grid', gap: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, color: '#94a3b8', fontWeight: 700, marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Title (English) *</label>
                <input {...field('title')} placeholder="e.g. Sony WH-1000XM5 Headphones" required style={inputStyle()} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, color: '#94a3b8', fontWeight: 700, marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Title (Telugu)</label>
                <input {...field('titleTe')} placeholder="తెలుగు శీర్షిక" style={{ ...inputStyle(), fontFamily: 'Tiro Telugu, serif' }} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, color: '#94a3b8', fontWeight: 700, marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Deal Price (₹) *</label>
                <input type="number" min="0" {...field('price')} required style={inputStyle()} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, color: '#94a3b8', fontWeight: 700, marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Original Price (₹)</label>
                <input type="number" min="0" {...field('originalPrice')} style={inputStyle()} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, color: '#94a3b8', fontWeight: 700, marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Discount % (auto)</label>
                <input
                  type="number" min="0" max="100"
                  value={
                    form.price && form.originalPrice && form.originalPrice > form.price
                      ? Math.round(((form.originalPrice - form.price) / form.originalPrice) * 100)
                      : form.discountPercent || 0
                  }
                  readOnly
                  style={{ ...inputStyle(), color: '#94a3b8' }}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, color: '#94a3b8', fontWeight: 700, marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Category *</label>
                <select {...field('category')} style={inputStyle()}>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, color: '#94a3b8', fontWeight: 700, marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Store *</label>
                <select {...field('store')} style={inputStyle()}>
                  {STORES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, color: '#94a3b8', fontWeight: 700, marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Badge</label>
                <select {...field('badge')} style={inputStyle()}>
                  {BADGES.map(b => <option key={b} value={b}>{b}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12, color: '#94a3b8', fontWeight: 700, marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Emoji Icon</label>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {EMOJIS.map(e => (
                  <button key={e} type="button" onClick={() => setForm(prev => ({ ...prev, emoji: e }))} style={{
                    width: 42, height: 42, fontSize: 22, border: `2px solid ${form.emoji === e ? '#FF6B00' : '#334155'}`,
                    borderRadius: 10, background: form.emoji === e ? 'rgba(255,107,0,0.15)' : '#0f172a',
                    cursor: 'pointer', display: 'grid', placeItems: 'center', transition: 'all 0.15s',
                  }}>{e}</button>
                ))}
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12, color: '#94a3b8', fontWeight: 700, marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Deal Link (URL) *</label>
              <input type="url" {...field('link')} placeholder="https://flipkart.com/..." required style={inputStyle()} />
            </div>

            <button type="submit" disabled={submitting} style={{
              padding: '14px', marginTop: 4,
              background: submitting ? '#1e293b' : 'linear-gradient(135deg, #FF6B00, #C0392B)',
              color: 'white', border: 'none', borderRadius: 10,
              fontWeight: 700, fontSize: 15, cursor: submitting ? 'not-allowed' : 'pointer',
              fontFamily: 'Sora, sans-serif', transition: 'all 0.2s',
            }}>
              {submitting ? '⏳ Posting...' : '🚀 Post Deal Now'}
            </button>
          </form>
        </SectionCard>
      )}

      {/* ══════════════════════════════════════
          TAB: MANAGE DEALS
      ══════════════════════════════════════ */}
      {activeTab === 'list' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700 }}>Active Deals ({recentDeals.length})</h2>
            <button onClick={fetchDeals} style={{
              padding: '8px 14px', background: '#1e293b', border: '1px solid #334155',
              borderRadius: 8, color: '#94a3b8', fontSize: 13, fontWeight: 600,
              cursor: 'pointer', fontFamily: 'Sora, sans-serif',
            }}>🔄 Refresh</button>
          </div>

          {loadingDeals ? (
            <div style={{ padding: 40, textAlign: 'center', color: '#64748b' }}>Loading deals...</div>
          ) : recentDeals.length === 0 ? (
            <SectionCard style={{ textAlign: 'center', padding: '40px 20px', color: '#64748b' }}>
              No active deals found. Add your first deal!
            </SectionCard>
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              {recentDeals.map((deal, idx) => (
                <div key={deal.id} style={{
                  background: '#1e293b', border: '1px solid #334155', borderRadius: 14,
                  padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 10,
                  flexWrap: 'wrap',
                }}>
                  {/* Index + Emoji */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                    <span style={{ fontSize: 11, color: '#475569', fontWeight: 700, minWidth: 20, textAlign: 'right' }}>#{idx + 1}</span>
                    <div style={{ fontSize: 22, width: 32, textAlign: 'center' }}>{deal.emoji}</div>
                  </div>
                  {/* Title + meta */}
                  <div style={{ flex: 1, minWidth: 160 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100%' }}>
                      {deal.title}
                    </div>
                    <div style={{ fontSize: 11, color: '#64748b', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <span style={{ color: '#22c55e', fontWeight: 700 }}>₹{deal.price?.toLocaleString('en-IN')}</span>
                      {deal.originalPrice > deal.price && (
                        <span style={{ textDecoration: 'line-through', color: '#475569' }}>₹{deal.originalPrice?.toLocaleString('en-IN')}</span>
                      )}
                      <span>·</span>
                      <span>{deal.store}</span>
                      <span>·</span>
                      <span>{deal.category}</span>
                    </div>
                  </div>
                  {/* Action buttons */}
                  <div style={{ display: 'flex', gap: 6, flexShrink: 0, alignItems: 'center' }}>
                    <a href={deal.link} target="_blank" rel="noopener noreferrer" style={{
                      padding: '5px 10px', background: '#0f172a', border: '1px solid #334155',
                      borderRadius: 6, color: '#94a3b8', fontSize: 11, fontWeight: 600,
                      textDecoration: 'none', whiteSpace: 'nowrap',
                    }}>🔗 View</a>
                    <button onClick={() => deleteDeal(deal.id)} style={{
                      padding: '5px 10px', background: 'rgba(239,68,68,0.1)',
                      border: '1px solid rgba(239,68,68,0.3)', borderRadius: 6,
                      color: '#f87171', fontSize: 11, fontWeight: 600,
                      cursor: 'pointer', fontFamily: 'Sora, sans-serif', whiteSpace: 'nowrap',
                    }}>🗑️ Delete</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════
          TAB: MY PROFILE
      ══════════════════════════════════════ */}
      {activeTab === 'profile' && (
        <div style={{ display: 'grid', gap: 20 }}>

          {/* ── Account Info Card ── */}
          <SectionCard>
            {/* Avatar + identity */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 28, paddingBottom: 24, borderBottom: '1px solid #334155' }}>
              <div style={{
                width: 72, height: 72, borderRadius: '50%', flexShrink: 0,
                background: 'linear-gradient(135deg, #FF6B00, #C0392B)',
                display: 'grid', placeItems: 'center',
                fontSize: 28, fontWeight: 800, color: 'white',
                border: '3px solid rgba(255,107,0,0.3)',
              }}>
                {(user.displayName || user.email || 'A')[0].toUpperCase()}
              </div>
              <div>
                <div style={{ fontSize: 20, fontWeight: 800 }}>{user.displayName || 'Admin'}</div>
                <div style={{ fontSize: 14, color: '#94a3b8', marginTop: 3 }}>{user.email}</div>
                <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                  <span style={{
                    background: 'rgba(255,107,0,0.12)', border: '1px solid rgba(255,107,0,0.3)',
                    color: '#FF6B00', fontSize: 11, fontWeight: 700,
                    padding: '3px 10px', borderRadius: 100,
                  }}>⚙️ Admin</span>
                  <span style={{
                    background: user.emailVerified ? 'rgba(34,197,94,0.1)' : 'rgba(234,179,8,0.1)',
                    border: `1px solid ${user.emailVerified ? 'rgba(34,197,94,0.3)' : 'rgba(234,179,8,0.3)'}`,
                    color: user.emailVerified ? '#4ade80' : '#facc15',
                    fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 100,
                  }}>{user.emailVerified ? '✅ Email Verified' : '⚠️ Email Not Verified'}</span>
                </div>
              </div>
            </div>

            {/* Account Details */}
            <h3 style={{ fontSize: 12, fontWeight: 700, marginBottom: 14, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Account Details</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 0 }}>
              {[
                { label: 'User ID', val: user.uid, mono: true },
                { label: 'Email', val: user.email || '—' },
                { label: 'Account Created', val: user.metadata.creationTime ? new Date(user.metadata.creationTime).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : '—' },
                { label: 'Last Sign In', val: user.metadata.lastSignInTime ? new Date(user.metadata.lastSignInTime).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—' },
              ].map(item => (
                <div key={item.label} style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 10, padding: '12px 14px' }}>
                  <div style={{ fontSize: 11, color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>{item.label}</div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'white', fontFamily: (item as any).mono ? 'monospace' : 'inherit', wordBreak: 'break-all' }}>{item.val}</div>
                </div>
              ))}
            </div>
          </SectionCard>

          {/* ── Edit Display Name ── */}
          <SectionCard>
            <h2 style={{ fontSize: 16, fontWeight: 800, marginBottom: 6 }}>✏️ Edit Display Name</h2>
            <p style={{ color: '#64748b', fontSize: 13, marginBottom: 18 }}>This name appears in the admin dashboard header.</p>

            {nameMsg && (
              <div style={{
                background: nameMsg.startsWith('✅') ? 'rgba(22,163,74,0.1)' : 'rgba(239,68,68,0.1)',
                border: `1px solid ${nameMsg.startsWith('✅') ? 'rgba(22,163,74,0.3)' : 'rgba(239,68,68,0.3)'}`,
                color: nameMsg.startsWith('✅') ? '#86efac' : '#f87171',
                padding: '10px 14px', borderRadius: 8, marginBottom: 14, fontSize: 13,
              }}>{nameMsg}</div>
            )}

            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: 200 }}>
                <label style={{ display: 'block', fontSize: 12, color: '#94a3b8', fontWeight: 700, marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Display Name</label>
                <input
                  value={displayName}
                  onChange={e => setDisplayName(e.target.value)}
                  placeholder="Your name"
                  style={inputStyle()}
                />
              </div>
              <button onClick={handleSaveDisplayName} disabled={savingName || !displayName.trim()} style={{
                padding: '10px 22px', height: 42,
                background: savingName ? '#1e293b' : 'linear-gradient(135deg, #FF6B00, #C0392B)',
                color: 'white', border: 'none', borderRadius: 8,
                fontWeight: 700, fontSize: 14, cursor: savingName ? 'not-allowed' : 'pointer',
                fontFamily: 'Sora, sans-serif', flexShrink: 0,
              }}>
                {savingName ? '⏳ Saving...' : '💾 Save Name'}
              </button>
            </div>
          </SectionCard>

          {/* ── Change Password ── */}
          <SectionCard>
            <h2 style={{ fontSize: 16, fontWeight: 800, marginBottom: 6 }}>🔒 Change Password</h2>
            <p style={{ color: '#64748b', fontSize: 13, marginBottom: 18 }}>You must enter your current password to set a new one.</p>

            {pwdMsg && (
              <div style={{
                background: pwdMsg.startsWith('✅') ? 'rgba(22,163,74,0.1)' : 'rgba(239,68,68,0.1)',
                border: `1px solid ${pwdMsg.startsWith('✅') ? 'rgba(22,163,74,0.3)' : 'rgba(239,68,68,0.3)'}`,
                color: pwdMsg.startsWith('✅') ? '#86efac' : '#f87171',
                padding: '10px 14px', borderRadius: 8, marginBottom: 14, fontSize: 13,
              }}>{pwdMsg}</div>
            )}

            <div style={{ display: 'grid', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, color: '#94a3b8', fontWeight: 700, marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Current Password</label>
                <input type="password" value={currentPwd} onChange={e => setCurrentPwd(e.target.value)} style={inputStyle()} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, color: '#94a3b8', fontWeight: 700, marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em' }}>New Password</label>
                  <input type="password" value={newPwd} onChange={e => setNewPwd(e.target.value)} placeholder="Min 8 characters" style={inputStyle()} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, color: '#94a3b8', fontWeight: 700, marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Confirm New Password</label>
                  <input type="password" value={confirmPwd} onChange={e => setConfirmPwd(e.target.value)} placeholder="Repeat new password" style={inputStyle()} />
                </div>
              </div>

              {/* Password strength indicator */}
              {newPwd.length > 0 && (
                <div>
                  <div style={{ fontSize: 11, color: '#64748b', marginBottom: 5 }}>Password strength:</div>
                  <div style={{ height: 4, background: '#1e293b', borderRadius: 2, overflow: 'hidden' }}>
                    <div style={{
                      height: '100%', borderRadius: 2, transition: 'width 0.3s, background 0.3s',
                      width: newPwd.length < 8 ? '25%' : newPwd.length < 12 ? '50%' : /[A-Z]/.test(newPwd) && /[0-9]/.test(newPwd) && /[^a-zA-Z0-9]/.test(newPwd) ? '100%' : '75%',
                      background: newPwd.length < 8 ? '#ef4444' : newPwd.length < 12 ? '#f59e0b' : /[A-Z]/.test(newPwd) && /[0-9]/.test(newPwd) ? '#22c55e' : '#3b82f6',
                    }} />
                  </div>
                  <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>
                    {newPwd.length < 8 ? 'Too short (min 8 chars)' : newPwd.length < 12 ? 'Fair — add more characters' : /[A-Z]/.test(newPwd) && /[0-9]/.test(newPwd) && /[^a-zA-Z0-9]/.test(newPwd) ? '💪 Strong' : 'Good — add symbols or numbers for best strength'}
                  </div>
                </div>
              )}

              <button onClick={handleChangePassword} disabled={changingPwd} style={{
                padding: '12px', marginTop: 4,
                background: changingPwd ? '#1e293b' : 'linear-gradient(135deg, #FF6B00, #C0392B)',
                color: 'white', border: 'none', borderRadius: 10,
                fontWeight: 700, fontSize: 14, cursor: changingPwd ? 'not-allowed' : 'pointer',
                fontFamily: 'Sora, sans-serif',
              }}>
                {changingPwd ? '⏳ Changing password...' : '🔑 Change Password'}
              </button>
            </div>
          </SectionCard>

          {/* ── Danger Zone ── */}
          <SectionCard style={{ border: '1px solid rgba(239,68,68,0.3)', background: 'rgba(239,68,68,0.03)' }}>
            <h2 style={{ fontSize: 16, fontWeight: 800, marginBottom: 6, color: '#f87171' }}>⚠️ Session</h2>
            <p style={{ color: '#64748b', fontSize: 13, marginBottom: 18 }}>Sign out from all devices or just this session.</p>
            <button onClick={() => signOut(auth)} style={{
              padding: '11px 22px',
              background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
              borderRadius: 10, color: '#f87171', fontSize: 14, fontWeight: 700,
              cursor: 'pointer', fontFamily: 'Sora, sans-serif',
            }}>🚪 Sign Out</button>
          </SectionCard>

        </div>
      )}
    </div>
  )
}
