// components/DealsGrid.tsx
'use client'
import Link from 'next/link'
import { Lang } from '@/lib/translations'
import { useState, useEffect } from 'react'
import { logDealClick } from '@/lib/userActivity'
import { db } from '@/lib/firebase'
import { collection, query, where, orderBy, limit, onSnapshot } from 'firebase/firestore'

interface Deal {
  id: string
  title: string
  titleTe?: string
  displayTitle?: string
  category: string
  store: string
  price: number
  originalPrice: number
  discountPercent: number
  link: string
  emoji: string
  badge?: string
  active: boolean
}

const BADGE_COLORS: Record<string, string> = {
  LIGHTNING: 'linear-gradient(135deg, #FF6B00, #C0392B)',
  HOT: 'linear-gradient(135deg, #e74c3c, #c0392b)',
  NEW: 'linear-gradient(135deg, #00897B, #00695C)',
  LIMITED: 'linear-gradient(135deg, #8e44ad, #6c3483)',
}
const BADGE_ICONS: Record<string, string> = {
  LIGHTNING: '⚡', HOT: '🔥', NEW: '🆕', LIMITED: '⏰',
}

const STORE_COLORS: Record<string, string> = {
  Flipkart: '#F7C948',
  Amazon: '#FF9900',
  Croma: '#00A3E0',
  AJIO: '#E91E63',
}

function DealCard({ deal, lang }: { deal: Deal; lang: Lang }) {
  const [copied, setCopied] = useState(false)

  function copyLink() {
    const url = `https://megadealstelugu.com/deal/${deal.id}`
    navigator.clipboard?.writeText(url).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  const savings = (deal.originalPrice || 0) - (deal.price || 0)

  return (
    <div className="deal-card">
      {/* Badge */}
      {deal.badge && (
        <div style={{
          position: 'absolute', top: 14, left: 14, zIndex: 2,
          background: BADGE_COLORS[deal.badge] || BADGE_COLORS.HOT,
          color: 'white', fontSize: 11, fontWeight: 800,
          padding: '4px 10px', borderRadius: 100,
          letterSpacing: '0.04em', textTransform: 'uppercase',
        }}>
          {BADGE_ICONS[deal.badge]} {deal.badge}
        </div>
      )}

      {/* Discount pill (top right) */}
      {deal.discountPercent > 0 && (
        <div style={{
          position: 'absolute', top: 14, right: 14, zIndex: 2,
          background: 'rgba(76,175,80,0.15)', border: '1px solid rgba(76,175,80,0.3)',
          color: '#66BB6A', fontSize: 12, fontWeight: 800,
          padding: '4px 10px', borderRadius: 100,
        }}>
          -{deal.discountPercent}%
        </div>
      )}

      {/* Image area */}
      <div style={{
        width: '100%', height: 180,
        background: 'linear-gradient(135deg, #111 0%, #1c1c1c 100%)',
        display: 'grid', placeItems: 'center',
        fontSize: 60, borderBottom: '1px solid var(--card-border)',
      }}>
        {deal.emoji || '🛍️'}
      </div>

      {/* Body */}
      <div style={{ padding: '16px 18px 18px' }}>
        {/* Store tag */}
        <div style={{
          fontSize: 11, fontWeight: 700, textTransform: 'uppercase',
          letterSpacing: '0.08em', color: STORE_COLORS[deal.store] || 'var(--text-muted)',
          marginBottom: 8, display: 'flex', alignItems: 'center', gap: 5,
        }}>
          <span style={{
            width: 6, height: 6, borderRadius: '50%',
            background: STORE_COLORS[deal.store] || '#888', display: 'inline-block',
          }} />
          {deal.store}
        </div>

        {/* Title */}
        <div style={{ fontSize: 14, fontWeight: 700, lineHeight: 1.45, marginBottom: 4, minHeight: 40 }}>
          {lang === 'te' && deal.titleTe ? deal.titleTe : deal.title}
        </div>

        {/* Secondary title */}
        {lang === 'te' && deal.titleTe ? (
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 14 }}>{deal.title}</div>
        ) : deal.titleTe ? (
          <div style={{ fontFamily: 'Tiro Telugu, serif', fontSize: 12, color: 'var(--text-muted)', marginBottom: 14, lineHeight: 1.5 }}>
            {deal.titleTe}
          </div>
        ) : <div style={{ marginBottom: 14 }} />}

        {/* Price Row */}
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 6 }}>
          <span style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)' }}>
            ₹{(deal.price || 0).toLocaleString('en-IN')}
          </span>
          {(deal.originalPrice || 0) > (deal.price || 0) && (
            <span style={{ fontSize: 14, color: 'var(--text-muted)', textDecoration: 'line-through' }}>
              ₹{(deal.originalPrice || 0).toLocaleString('en-IN')}
            </span>
          )}
        </div>

        {/* Savings */}
        {savings > 0 && (
          <div style={{ fontSize: 12, color: '#66BB6A', marginBottom: 16, fontWeight: 600 }}>
            You save ₹{savings.toLocaleString('en-IN')}
          </div>
        )}

        {/* CTA Row */}
        <div style={{ display: 'flex', gap: 8 }}>
          <a
            href={deal.link}
            target="_blank"
            rel="noopener noreferrer sponsored"
            onClick={() => logDealClick(deal)}
            style={{
              flex: 1, background: 'linear-gradient(135deg, #FF6B00, #C0392B)',
              color: 'white', border: 'none', borderRadius: 10,
              fontFamily: 'Sora, sans-serif', fontSize: 13, fontWeight: 700,
              padding: '11px', cursor: 'pointer', textAlign: 'center', display: 'block',
              transition: 'opacity 0.2s',
            }}
            onMouseEnter={e => (e.currentTarget as HTMLAnchorElement).style.opacity = '0.88'}
            onMouseLeave={e => (e.currentTarget as HTMLAnchorElement).style.opacity = '1'}
          >
            {lang === 'te' ? 'డీల్ పొందండి →' : 'Get Deal →'}
          </a>

          {/* Telegram share */}
          <a
            href={`https://t.me/share/url?url=https://megadealstelugu.com/deal/${deal.id}&text=${encodeURIComponent((deal.titleTe || deal.title) + ' - ₹' + deal.price + ' (Save ' + deal.discountPercent + '%) 🔥')}`}
            target="_blank"
            rel="noopener noreferrer"
            title="Share on Telegram"
            style={{
              width: 40, height: 40,
              background: 'rgba(34,158,217,0.12)',
              border: '1px solid rgba(34,158,217,0.25)',
              borderRadius: 10, display: 'grid', placeItems: 'center',
              fontSize: 16, cursor: 'pointer', transition: 'all 0.2s', flexShrink: 0,
            }}
            onMouseEnter={e => { (e.currentTarget as HTMLAnchorElement).style.background = 'rgba(34,158,217,0.2)' }}
            onMouseLeave={e => { (e.currentTarget as HTMLAnchorElement).style.background = 'rgba(34,158,217,0.12)' }}
          >
            ✈
          </a>

          {/* Copy link */}
          <button
            onClick={copyLink}
            title={copied ? 'Copied!' : 'Copy link'}
            style={{
              width: 40, height: 40,
              background: copied ? 'rgba(76,175,80,0.15)' : '#1a1a1a',
              border: `1px solid ${copied ? 'rgba(76,175,80,0.4)' : '#2a2a2a'}`,
              borderRadius: 10, display: 'grid', placeItems: 'center',
              fontSize: 14, cursor: 'pointer', transition: 'all 0.2s', flexShrink: 0,
              color: 'var(--text-muted)', fontFamily: 'Sora, sans-serif',
            }}
          >
            {copied ? '✅' : '🔗'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function DealsGrid({ deals: initialDeals, lang }: { deals: Deal[], lang: Lang }) {
  const [deals, setDeals] = useState<Deal[]>(initialDeals)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Start Firestore listener immediately — don't wait for page load event
    const q = query(
      collection(db, 'deals'),
      where('active', '==', true),
      orderBy('createdAt', 'desc'),
      limit(30)
    )

    // Set a 5 second timeout fallback in case Firestore is slow
    const timeout = setTimeout(() => setLoading(false), 5000)

    const unsubscribe = onSnapshot(q,
      { includeMetadataChanges: false },
      (snap) => {
        clearTimeout(timeout)
        const fetched = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Deal))
        setDeals(fetched)
        setLoading(false)
      },
      (err) => {
        clearTimeout(timeout)
        console.error('Firestore error:', err)
        setLoading(false)
      }
    )
    return () => { unsubscribe(); clearTimeout(timeout) }
  }, [])

  if (loading) {
    return (
      <section id="deals" className="section">
        <div className="section-header">
          <div>
            <h2 className="section-title">🔥 {lang === 'te' ? 'నేటి అత్యుత్తమ ఆఫర్లు' : "Today's Hot Deals"}</h2>
            <p className="section-subtitle">నేటి అత్యుత్తమ ఆఫర్లు</p>
          </div>
        </div>
        <div className="deals-grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="skeleton-card">
              <div className="skeleton" style={{ height: 180 }} />
              <div style={{ padding: '16px 18px 18px' }}>
                <div className="skeleton" style={{ height: 12, width: '40%', marginBottom: 12 }} />
                <div className="skeleton" style={{ height: 16, width: '90%', marginBottom: 8 }} />
                <div className="skeleton" style={{ height: 12, width: '70%', marginBottom: 16 }} />
                <div className="skeleton" style={{ height: 28, width: '50%', marginBottom: 16 }} />
                <div className="skeleton" style={{ height: 40, borderRadius: 10 }} />
              </div>
            </div>
          ))}
        </div>
      </section>
    )
  }

  if (deals.length === 0) {
    return (
      <section id="deals" className="section">
        <div className="section-header">
          <div>
            <h2 className="section-title">🔥 {lang === 'te' ? 'నేటి అత్యుత్తమ ఆఫర్లు' : "Today's Hot Deals"}</h2>
            <p className="section-subtitle">{lang === 'te' ? 'నేటి అత్యుత్తమ ఆఫర్లు' : "నేటి అత్యుత్తమ ఆఫర్లు"}</p>
          </div>
        </div>
        <div style={{
          background: 'var(--card-bg)', border: '1px solid var(--card-border)',
          borderRadius: 20, padding: '60px 40px', textAlign: 'center',
        }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>🏷️</div>
          <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>
            {lang === 'te' ? 'డీల్స్ ఏవీ లేవు' : 'No deals found'}
          </div>
          <div style={{ color: 'var(--text-muted)', fontSize: 14 }}>
            {lang === 'te'
              ? 'కొత్త డీల్స్ త్వరలో వస్తాయి. టెలిగ్రామ్ చానెల్ లో చేరండి!'
              : 'New deals are being added. Check back soon or join our Telegram!'}
          </div>
          <a href="https://t.me/megadealstelugu" target="_blank" rel="noopener noreferrer"
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 8, marginTop: 24,
              background: 'linear-gradient(135deg, #229ED9, #1A7BB4)',
              color: 'white', padding: '10px 20px', borderRadius: 10,
              fontSize: 14, fontWeight: 700,
            }}>
            ✈ {lang === 'te' ? 'చానెల్ లో చేరండి' : 'Join Telegram Channel'}
          </a>
        </div>
      </section>
    )
  }

  return (
    <section id="deals" className="section">
      <div className="section-header">
        <div>
          <h2 className="section-title">🔥 {lang === 'te' ? 'నేటి అత్యుత్తమ ఆఫర్లు' : "Today's Hot Deals"}</h2>
          <p className="section-subtitle">నేటి అత్యుత్తమ ఆఫర్లు</p>
        </div>
        <Link href={`/${lang}/deals`} className="see-all">
          {lang === 'te' ? 'అన్నీ చూడండి →' : 'View All →'}
        </Link>
      </div>

      <div className="deals-grid">
        {deals.map(deal => (
          <DealCard key={deal.id} deal={deal} lang={lang} />
        ))}
      </div>
    </section>
  )
}
