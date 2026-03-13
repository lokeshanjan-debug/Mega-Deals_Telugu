// components/TelegramBanner.tsx
import { Lang } from '@/lib/translations'

export default function TelegramBanner({ lang }: { lang: Lang }) {
  return (
    <div className="tg-banner">
      <div className="tg-banner-glow" />
      <div className="tg-banner-inner">
        <div>
          <h2 className="tg-banner-title">
            Join{' '}
            <span style={{ color: '#229ED9' }}>@MegaDealsTelugu</span>
            {' '}on Telegram
          </h2>
          <p className="tg-banner-desc">
            Get <strong style={{ color: 'var(--text-primary)' }}>instant deal alerts</strong> before
            they expire! Over <strong style={{ color: 'var(--text-primary)' }}>12,000+ Telugu shoppers</strong> already saving big.
          </p>
          <p className="tg-banner-meta">🟢 12,400 members · ⚡ Deals posted daily</p>
        </div>
        <a
          href="https://t.me/megadealstelugu"
          target="_blank"
          rel="noopener noreferrer"
          className="tg-join-btn"
        >
          <span style={{ fontSize: 24 }}>✈</span>
          Join Channel Free
        </a>
      </div>
    </div>
  )
}
