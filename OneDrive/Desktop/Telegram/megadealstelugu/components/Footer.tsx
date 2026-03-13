// components/Footer.tsx
import Link from 'next/link'
import { Lang } from '@/lib/translations'

const COLS = [
  {
    heading: 'Quick Links',
    links: [
      { label: "Today's Deals", href: '#deals' },
      { label: 'Categories', href: '#categories' },
      { label: 'Blog', href: '/blog' },
      { label: 'Coupons', href: '/coupons' },
    ],
  },
  {
    heading: 'Stores',
    links: [
      { label: 'Flipkart', href: '#' },
      { label: 'Amazon', href: '#' },
      { label: 'Meesho', href: '#' },
      { label: 'Myntra', href: '#' },
    ],
  },
  {
    heading: 'Company',
    links: [
      { label: 'Telegram', href: 'https://t.me/megadealstelugu' },
      { label: 'Email Us', href: 'mailto:hello@megadealstelugu.com' },
      { label: 'Advertise', href: '/advertise' },
      { label: 'Privacy Policy', href: '/privacy' },
    ],
  },
]

export default function Footer({ lang }: { lang: Lang }) {
  return (
    <footer className="footer-root">
      <div className="footer-inner">

        {/* Grid */}
        <div className="footer-grid">
          {/* Brand */}
          <div>
            <Link href={`/${lang}`} style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', marginBottom: 14 }}>
              <img
                src="/logo.png"
                alt="MegaDealsTelugu"
                loading="lazy"
                style={{ width: 44, height: 44, borderRadius: 11, objectFit: 'contain', filter: 'drop-shadow(0 4px 10px rgba(255,107,0,0.2))' }}
              />
              <div>
                <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-primary)' }}>MegaDealsTelugu</div>
                <div style={{ fontSize: 11, fontFamily: 'Tiro Telugu, serif', color: 'var(--saffron)' }}>మెగా డీల్స్ తెలుగు</div>
              </div>
            </Link>
            <p style={{ color: 'var(--text-muted)', fontSize: 13, lineHeight: 1.7, maxWidth: 260 }}>
              The #1 Telugu deals platform. Saving shoppers money, one deal at a time.
            </p>
          </div>

          {/* Link Columns */}
          {COLS.map(col => (
            <div key={col.heading}>
              <h4 className="footer-col-title">{col.heading}</h4>
              {col.links.map(l => (
                <Link key={l.label} href={l.href} className="footer-link">
                  {l.label}
                </Link>
              ))}
            </div>
          ))}
        </div>

        {/* Disclaimer */}
        <div style={{ textAlign: 'center', padding: '10px 0 4px', color: 'var(--text-muted)', fontSize: 11, lineHeight: 1.6 }}>
          👉 disclaimer: we are just posting offers &amp; we are not responsible for product quality. please make your own purchase decisions.
        </div>

        {/* Bottom Bar */}
        <div className="footer-bottom">
          <p className="footer-copy">
            © 2025 MegaDealsTelugu. All rights reserved. · Affiliate links may earn a commission.
          </p>
          <div className="footer-socials">
            {[
              { href: 'https://t.me/megadealstelugu', icon: '✈' },
              { href: '#', icon: '📸' },
              { href: '#', icon: '🐦' },
            ].map(s => (
              <a key={s.icon} href={s.href} target="_blank" rel="noopener noreferrer" className="footer-social-btn">
                {s.icon}
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  )
}
