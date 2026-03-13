'use client'
// components/Categories.tsx
import Link from 'next/link'
import { Lang } from '@/lib/translations'

const CATEGORIES = [
  { emoji: '📱', en: 'Mobiles', te: 'మొబైల్స్', slug: 'mobiles' },
  { emoji: '💻', en: 'Laptops', te: 'ల్యాప్‌టాప్‌లు', slug: 'laptops' },
  { emoji: '🎧', en: 'Audio', te: 'ఆడియో', slug: 'audio' },
  { emoji: '📺', en: 'TVs', te: 'టీవీలు', slug: 'tvs' },
  { emoji: '👗', en: 'Fashion', te: 'ఫ్యాషన్', slug: 'fashion' },
  { emoji: '🏠', en: 'Home', te: 'గృహం', slug: 'home' },
  { emoji: '🛒', en: 'Grocery', te: 'కిరాణా', slug: 'grocery' },
  { emoji: '🎮', en: 'Gaming', te: 'గేమింగ్', slug: 'gaming' },
]

export default function Categories({ lang }: { lang: Lang }) {
  return (
    <section id="categories" className="section">
      <div className="section-header">
        <div>
          <h2 className="section-title">Shop by Category</h2>
          <p className="section-subtitle">వర్గం ద్వారా షాపింగ్</p>
        </div>
        <Link href={`/${lang}/categories`} className="see-all">View All →</Link>
      </div>

      <div className="categories-grid">
        {CATEGORIES.map(cat => (
          <Link
            key={cat.slug}
            href={`/${lang}/category/${cat.slug}`}
            className="cat-card"
          >
            <div style={{ fontSize: 32, marginBottom: 10 }}>{cat.emoji}</div>
            <div style={{ fontSize: 13, fontWeight: 700 }}>{cat.en}</div>
            <div style={{ fontFamily: 'Tiro Telugu, serif', fontSize: 11, color: 'var(--text-muted)', marginTop: 3 }}>{cat.te}</div>
          </Link>
        ))}
      </div>
    </section>
  )
}
