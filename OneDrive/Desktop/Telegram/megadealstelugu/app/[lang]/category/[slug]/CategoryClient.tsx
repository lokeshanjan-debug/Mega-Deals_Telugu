'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { db } from '@/lib/firebase'
import { collection, query, where, orderBy, limit, getDocs } from 'firebase/firestore'
import { Lang } from '@/lib/translations'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { logDealClick } from '@/lib/userActivity'

const CATEGORIES: Record<string, { en: string; te: string; emoji: string }> = {
  mobiles:  { en: 'Mobiles',  te: 'మొబైల్స్',      emoji: '📱' },
  laptops:  { en: 'Laptops',  te: 'ల్యాప్టాప్లు',  emoji: '💻' },
  audio:    { en: 'Audio',    te: 'ఆడియో',          emoji: '🎧' },
  tvs:      { en: 'TVs',      te: 'టీవీలు',         emoji: '📺' },
  fashion:  { en: 'Fashion',  te: 'ఫ్యాషన్',        emoji: '👗' },
  home:     { en: 'Home',     te: 'గృహం',           emoji: '🏠' },
  grocery:  { en: 'Grocery',  te: 'కిరాణా',         emoji: '🛒' },
  gaming:   { en: 'Gaming',   te: 'గేమింగ్',        emoji: '🎮' },
  health:   { en: 'Health',   te: 'ఆరోగ్యం',        emoji: '💊' },
  cameras:  { en: 'Cameras',  te: 'కెమెరాలు',       emoji: '📷' },
}

const STORE_COLORS: Record<string, string> = {
  Flipkart: '#F7C948', Amazon: '#FF9900', Croma: '#00A3E0',
  AJIO: '#E91E63', Myntra: '#FF3F6C', Meesho: '#9B2FC7',
}
const BADGE_COLORS: Record<string, string> = {
  LIGHTNING: 'linear-gradient(135deg, #FF6B00, #C0392B)',
  HOT: 'linear-gradient(135deg, #e74c3c, #c0392b)',
  NEW: 'linear-gradient(135deg, #00897B, #00695C)',
  LIMITED: 'linear-gradient(135deg, #8e44ad, #6c3483)',
}
const BADGE_ICONS: Record<string, string> = { LIGHTNING: '⚡', HOT: '🔥', NEW: '🆕', LIMITED: '⏰' }

interface Deal {
  id: string; title: string; titleTe?: string; category: string
  store: string; price: number; originalPrice: number
  discountPercent: number; link: string; emoji: string; badge?: string; active: boolean
}

export default function CategoryClient({ lang, slug }: { lang: Lang; slug: string }) {
  const router = useRouter()
  const [deals, setDeals] = useState<Deal[]>([])
  const [loading, setLoading] = useState(true)
  const cat = CATEGORIES[slug]

  useEffect(() => {
    if (!cat) { router.replace(`/${lang}`); return }
    async function fetchDeals() {
      try {
        const q = query(
          collection(db, 'deals'),
          where('active', '==', true),
          where('category', '==', slug),
          orderBy('createdAt', 'desc'),
          limit(50)
        )
        const snap = await getDocs(q)
        setDeals(snap.docs.map(d => ({ id: d.id, ...d.data() } as Deal)))
      } catch (err) { console.error(err) }
      finally { setLoading(false) }
    }
    fetchDeals()
  }, [slug, lang, cat, router])

  if (!cat) return null

  return (
    <>
      <Header lang={lang} />
      <main style={{ minHeight: '80vh' }}>
        <div className="container" style={{ paddingTop: 32, paddingBottom: 60 }}>

          {/* Breadcrumb */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 24, fontSize: 13, color: 'var(--text-muted)' }}>
            <Link href={`/${lang}`} style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>Home</Link>
            <span>›</span>
            <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{cat.en}</span>
          </div>

          {/* Category Header */}
          <div style={{ background: 'linear-gradient(135deg, rgba(255,107,0,0.08), rgba(192,57,43,0.06))', border: '1px solid rgba(255,107,0,0.15)', borderRadius: 20, padding: '28px 32px', marginBottom: 32, display: 'flex', alignItems: 'center', gap: 20 }}>
            <div style={{ width: 72, height: 72, borderRadius: 18, background: 'rgba(255,107,0,0.12)', border: '1px solid rgba(255,107,0,0.2)', display: 'grid', placeItems: 'center', fontSize: 36, flexShrink: 0 }}>{cat.emoji}</div>
            <div>
              <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 4 }}>{lang === 'te' ? cat.te : cat.en} Deals</h1>
              <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>{loading ? 'Loading...' : `${deals.length} deal${deals.length !== 1 ? 's' : ''} found`}</p>
            </div>
          </div>

          {/* Category Pills */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 32 }}>
            {Object.entries(CATEGORIES).map(([s, c]) => (
              <Link key={s} href={`/${lang}/category/${s}`} style={{ padding: '6px 14px', borderRadius: 100, background: s === slug ? 'linear-gradient(135deg, #FF6B00, #C0392B)' : 'var(--card-bg)', border: `1px solid ${s === slug ? 'transparent' : 'var(--card-border)'}`, color: s === slug ? 'white' : 'var(--text-muted)', fontSize: 12, fontWeight: 700, textDecoration: 'none' }}>
                {c.emoji} {c.en}
              </Link>
            ))}
          </div>

          {/* Deals Grid */}
          {loading ? (
            <div className="deals-grid">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="skeleton-card">
                  <div className="skeleton" style={{ height: 180 }} />
                  <div style={{ padding: '16px 18px 18px' }}>
                    <div className="skeleton" style={{ height: 12, width: '40%', marginBottom: 12 }} />
                    <div className="skeleton" style={{ height: 16, width: '90%', marginBottom: 8 }} />
                    <div className="skeleton" style={{ height: 40, borderRadius: 10 }} />
                  </div>
                </div>
              ))}
            </div>
          ) : deals.length === 0 ? (
            <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 20, padding: '60px 40px', textAlign: 'center' }}>
              <div style={{ fontSize: 48, marginBottom: 16 }}>{cat.emoji}</div>
              <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>{lang === 'te' ? `${cat.te} డీల్స్ లేవు` : `No ${cat.en} deals yet`}</div>
              <div style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 24 }}>{lang === 'te' ? 'త్వరలో కొత్త డీల్స్ వస్తాయి!' : 'Check back soon — new deals added daily!'}</div>
              <Link href={`/${lang}`} style={{ display: 'inline-block', padding: '10px 24px', background: 'linear-gradient(135deg, #FF6B00, #C0392B)', color: 'white', borderRadius: 10, fontWeight: 700, fontSize: 14, textDecoration: 'none' }}>← {lang === 'te' ? 'అన్ని డీల్స్' : 'View All Deals'}</Link>
            </div>
          ) : (
            <div className="deals-grid">
              {deals.map(deal => {
                const savings = (deal.originalPrice || 0) - (deal.price || 0)
                return (
                  <div key={deal.id} className="deal-card">
                    {deal.badge && (<div style={{ position: 'absolute', top: 14, left: 14, zIndex: 2, background: BADGE_COLORS[deal.badge] || BADGE_COLORS.HOT, color: 'white', fontSize: 11, fontWeight: 800, padding: '4px 10px', borderRadius: 100, textTransform: 'uppercase' }}>{BADGE_ICONS[deal.badge]} {deal.badge}</div>)}
                    {deal.discountPercent > 0 && (<div style={{ position: 'absolute', top: 14, right: 14, zIndex: 2, background: 'rgba(76,175,80,0.15)', border: '1px solid rgba(76,175,80,0.3)', color: '#66BB6A', fontSize: 12, fontWeight: 800, padding: '4px 10px', borderRadius: 100 }}>-{deal.discountPercent}%</div>)}
                    <div style={{ width: '100%', height: 180, background: 'linear-gradient(135deg, #111, #1c1c1c)', display: 'grid', placeItems: 'center', fontSize: 60, borderBottom: '1px solid var(--card-border)' }}>{deal.emoji || '🛍️'}</div>
                    <div style={{ padding: '16px 18px 18px' }}>
                      <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: STORE_COLORS[deal.store] || 'var(--text-muted)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 5 }}>
                        <span style={{ width: 6, height: 6, borderRadius: '50%', background: STORE_COLORS[deal.store] || '#888', display: 'inline-block' }} />{deal.store}
                      </div>
                      <div style={{ fontSize: 14, fontWeight: 700, lineHeight: 1.45, marginBottom: 4, minHeight: 40 }}>{lang === 'te' && deal.titleTe ? deal.titleTe : deal.title}</div>
                      {deal.titleTe && <div style={{ fontFamily: 'Tiro Telugu, serif', fontSize: 12, color: 'var(--text-muted)', marginBottom: 14, lineHeight: 1.5 }}>{lang === 'te' ? deal.title : deal.titleTe}</div>}
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 6 }}>
                        <span style={{ fontSize: 22, fontWeight: 800 }}>₹{(deal.price || 0).toLocaleString('en-IN')}</span>
                        {(deal.originalPrice || 0) > (deal.price || 0) && (<span style={{ fontSize: 14, color: 'var(--text-muted)', textDecoration: 'line-through' }}>₹{(deal.originalPrice || 0).toLocaleString('en-IN')}</span>)}
                      </div>
                      {savings > 0 && <div style={{ fontSize: 12, color: '#66BB6A', marginBottom: 16, fontWeight: 600 }}>You save ₹{savings.toLocaleString('en-IN')}</div>}
                      <div style={{ display: 'flex', gap: 8 }}>
                        <a href={deal.link} target="_blank" rel="noopener noreferrer sponsored" onClick={() => logDealClick(deal)} style={{ flex: 1, background: 'linear-gradient(135deg, #FF6B00, #C0392B)', color: 'white', borderRadius: 10, fontFamily: 'Sora, sans-serif', fontSize: 13, fontWeight: 700, padding: '11px', textAlign: 'center', display: 'block', textDecoration: 'none' }}>{lang === 'te' ? 'డీల్ పొందండి →' : 'Get Deal →'}</a>
                        <a href={`https://t.me/share/url?url=https://megadealstelugu.web.app/${lang}/category/${slug}&text=${encodeURIComponent((deal.titleTe || deal.title) + ' - ₹' + deal.price + ' 🔥')}`} target="_blank" rel="noopener noreferrer" style={{ width: 40, height: 40, background: 'rgba(34,158,217,0.12)', border: '1px solid rgba(34,158,217,0.25)', borderRadius: 10, display: 'grid', placeItems: 'center', fontSize: 16, textDecoration: 'none', flexShrink: 0 }}>✈</a>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </main>
      <Footer lang={lang} />
    </>
  )
}
