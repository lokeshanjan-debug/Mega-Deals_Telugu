'use client'
// components/SearchBar.tsx
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { t, Lang } from '@/lib/translations'
import { logSearch } from '@/lib/userActivity'

const TAGS = [
  { label: '📱 Mobiles', query: 'mobiles' },
  { label: '💻 Laptops', query: 'laptops' },
  { label: '🎧 Earphones', query: 'earphones' },
  { label: '👕 Fashion', query: 'fashion' },
  { label: '🏠 Home', query: 'home' },
  { label: '🛒 Grocery', query: 'grocery' },
  { label: '💊 Health', query: 'health' },
  { label: '🎮 Gaming', query: 'gaming' },
]

export default function SearchBar({ lang }: { lang: Lang }) {
  const [query, setQuery] = useState('')
  const [focused, setFocused] = useState(false)
  const router = useRouter()

  async function handleSearch() {
    const q = query.trim()
    if (!q) return
    logSearch(q)
    router.push(`/${lang}/search?q=${encodeURIComponent(q)}`)
  }

  return (
    <div className="search-wrap">
      <div className="search-inner">
        <div className="search-box">
          <span className="search-icon" style={{ color: focused ? 'var(--saffron)' : '#555' }}>
            🔍
          </span>
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSearch()}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder={t(lang, 'searchPlaceholder')}
            className="search-input"
          />
          <button onClick={handleSearch} className="search-btn">
            {t(lang, 'searchBtn')}
          </button>
        </div>

        <div className="search-tags">
          {TAGS.map(tag => (
            <button
              key={tag.query}
              className="search-tag"
              onClick={() => { setQuery(tag.query); router.push(`/${lang}/search?q=${tag.query}`) }}
            >
              {tag.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
