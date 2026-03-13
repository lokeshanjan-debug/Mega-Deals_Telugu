'use client'
// components/Hero.tsx
import Link from 'next/link'
import { t, Lang } from '@/lib/translations'

const miniDeals = [
  { emoji: '📱', name: 'Redmi Note 13', price: '₹12,999', off: '30% OFF' },
  { emoji: '🎧', name: 'Sony WF-C500', price: '₹3,490', off: '52% OFF' },
  { emoji: '👟', name: 'Nike Air Zoom', price: '₹2,799', off: '40% OFF' },
  { emoji: '💻', name: 'Lenovo IdeaPad', price: '₹34,990', off: '25% OFF' },
]

const stats = [
  { num: '12K+', label: 'Telegram Members' },
  { num: '₹2Cr+', label: 'Saved by Users' },
  { num: '500+', label: 'Daily Deals' },
]

export default function Hero({ lang }: { lang: Lang }) {
  return (
    <section className="hero-section">
      <div className="hero-glow" />

      <div className="hero-inner">
        {/* ── Text Column ── */}
        <div>
          <div className="hero-badge">🔥 LIVE DEALS NOW ACTIVE</div>

          <h1 className="hero-title">
            Best{' '}
            <span className="hero-title-gradient">Deals</span>
            {' '}& Offers
          </h1>

          <p className="hero-telugu">
            తెలుగులో అత్యుత్తమ ఆఫర్లు మరియు డీల్స్
          </p>

          <p className="hero-subtitle">{t(lang, 'heroSubtitle')}</p>

          <div className="hero-btns">
            <Link href="#deals" className="btn-primary">🔥 Browse Deals</Link>
            <a
              href="https://t.me/megadealstelugu"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-tg"
            >
              ✈ Join @MegaDealsTelugu
            </a>
          </div>

          {/* Stats */}
          <div className="hero-stats">
            {stats.map(s => (
              <div key={s.label}>
                <div className="hero-stat-num">{s.num}</div>
                <div className="hero-stat-label">{s.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Mini Deal Cards (desktop only) ── */}
        <div className="hero-cards-grid">
          {miniDeals.map((d, i) => (
            <div key={i} className="hero-mini-card">
              <div style={{ fontSize: 28, marginBottom: 10 }}>{d.emoji}</div>
              <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 4 }}>{d.name}</div>
              <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--saffron)' }}>{d.price}</div>
              <div style={{
                fontSize: 11,
                background: 'rgba(255,107,0,0.15)',
                color: 'var(--saffron)',
                padding: '2px 8px',
                borderRadius: 100,
                display: 'inline-block',
                marginTop: 4,
                fontWeight: 700,
              }}>
                {d.off}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
