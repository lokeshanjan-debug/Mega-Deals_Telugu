// components/Features.tsx
import { Lang } from '@/lib/translations'

const FEATURES = [
  {
    icon: '🤖',
    color: 'rgba(255,107,0,0.1)',
    title: 'AI-Powered Deal Finder',
    desc: 'Our chatbot searches Flipkart, Amazon & more in real-time to find you the absolute lowest price instantly.',
  },
  {
    icon: '🌐',
    color: 'rgba(0,137,123,0.1)',
    title: 'Telugu & English',
    desc: 'Every deal is shown in both Telugu and English so all users from Andhra and Telangana can understand easily.',
  },
  {
    icon: '✈',
    color: 'rgba(34,158,217,0.1)',
    title: 'Instant Telegram Alerts',
    desc: 'Get notified the moment a deal goes live. Never miss a flash sale again with our Telegram channel.',
  },
  {
    icon: '✅',
    color: 'rgba(245,197,24,0.1)',
    title: 'Verified Deals Only',
    desc: 'Every deal is manually verified before posting. No fake discounts — only real savings from trusted stores.',
  },
]

export default function Features({ lang }: { lang: Lang }) {
  return (
    <section id="features" className="section">
      <div className="section-header">
        <div>
          <h2 className="section-title">Why MegaDealsTelugu?</h2>
          <p className="section-subtitle">మెగా డీల్స్ ఎందుకు?</p>
        </div>
      </div>

      <div className="features-grid">
        {FEATURES.map(f => (
          <div key={f.title} className="feature-card">
            <div style={{
              width: 52, height: 52, borderRadius: 14,
              background: f.color, display: 'grid', placeItems: 'center',
              fontSize: 24, marginBottom: 18,
            }}>
              {f.icon}
            </div>
            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>{f.title}</div>
            <div style={{ fontSize: 14, color: 'var(--text-muted)', lineHeight: 1.6 }}>{f.desc}</div>
          </div>
        ))}
      </div>
    </section>
  )
}
