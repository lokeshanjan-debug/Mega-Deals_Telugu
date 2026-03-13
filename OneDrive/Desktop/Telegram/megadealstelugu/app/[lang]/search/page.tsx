'use client'
// app/[lang]/search/page.tsx — Search Results Page
import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { Lang } from '@/lib/translations'
import Link from 'next/link'

interface Deal {
  id: string; title: string; titleTe?: string; displayTitle?: string
  category: string; store: string; price: number; originalPrice: number
  discountPercent: number; link: string; emoji: string; badge?: string
}

function SearchResults({ lang }: { lang: Lang }) {
  const searchParams = useSearchParams()
  const query = searchParams.get('q') || ''
  const [deals, setDeals] = useState<Deal[]>([])
  const [loading, setLoading] = useState(true)
  const [searchInput, setSearchInput] = useState(query)

  useEffect(() => {
    if (!query) { setLoading(false); return }
    setLoading(true)
    // Fetch all deals then filter client-side (Firestore doesn't do full-text)
    fetch(`/api/deals?limit=50&lang=${lang}`)
      .then(r => r.json())
      .then(data => {
        const q = query.toLowerCase()
        const filtered = (data.deals || []).filter((d: Deal) =>
          d.title?.toLowerCase().includes(q) ||
          d.titleTe?.includes(q) ||
          d.category?.includes(q) ||
          d.store?.toLowerCase().includes(q)
        )
        setDeals(filtered)
      })
      .catch(() => setDeals([]))
      .finally(() => setLoading(false))
  }, [query, lang])

  return (
    <main>
      {/* Search Bar */}
      <div style={{ background: '#0f0f0f', padding: '32px clamp(16px,4vw,60px)', borderBottom: '1px solid #1e1e1e' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto' }}>
          <div style={{ position: 'relative', maxWidth: 600 }}>
            <span style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', fontSize: 16, color: '#555', pointerEvents: 'none' }}>🔍</span>
            <input
              type="text"
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && searchInput.trim()) {
                  window.location.href = `/${lang}/search?q=${encodeURIComponent(searchInput.trim())}`
                }
              }}
              placeholder={lang === 'te' ? 'డీల్స్ వెతకండి...' : 'Search deals...'}
              style={{
                width: '100%', background: '#161616', border: '1px solid #2a2a2a',
                borderRadius: 12, color: 'white', fontFamily: 'Sora, sans-serif',
                fontSize: 15, padding: '13px 110px 13px 46px', outline: 'none',
              }}
            />
            <button
              onClick={() => { if (searchInput.trim()) window.location.href = `/${lang}/search?q=${encodeURIComponent(searchInput.trim())}` }}
              style={{
                position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)',
                background: 'linear-gradient(135deg, #FF6B00, #C0392B)',
                border: 'none', borderRadius: 9, color: 'white',
                fontFamily: 'Sora, sans-serif', fontWeight: 700, fontSize: 13,
                padding: '8px 18px', cursor: 'pointer',
              }}
            >{lang === 'te' ? 'వెతకండి' : 'Search'}</button>
          </div>
        </div>
      </div>

      {/* Results */}
      <div className="container" style={{ paddingTop: 40, paddingBottom: 60 }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-muted)' }}>
            <div style={{ fontSize: 40, marginBottom: 16, animation: 'pulse 1s infinite' }}>🔍</div>
            <div>{lang === 'te' ? 'వెతుకుతున్నాం...' : 'Searching...'}</div>
          </div>
        ) : !query ? (
          <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-muted)' }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>🔍</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>
              {lang === 'te' ? 'ఏదైనా వెతకండి' : 'Search for anything'}
            </div>
            <div>{lang === 'te' ? 'పై సెర్చ్ బాక్స్‌లో టైప్ చేయండి' : 'Type in the search box above'}</div>
          </div>
        ) : deals.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 0' }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>😔</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>
              {lang === 'te' ? `"${query}" కోసం డీల్స్ దొరకలేదు` : `No deals found for "${query}"`}
            </div>
            <div style={{ color: 'var(--text-muted)', marginBottom: 24 }}>
              {lang === 'te' ? 'వేరే పదం ట్రై చేయండి' : 'Try a different keyword'}
            </div>
            <Link href={`/${lang}`} style={{
              display: 'inline-flex', gap: 8,
              background: 'linear-gradient(135deg, #FF6B00, #C0392B)',
              color: 'white', padding: '10px 22px', borderRadius: 10,
              fontSize: 14, fontWeight: 700,
            }}>
              ← {lang === 'te' ? 'అన్ని డీల్స్ చూడండి' : 'View All Deals'}
            </Link>
          </div>
        ) : (
          <>
            <div style={{ marginBottom: 28 }}>
              <h1 style={{ fontSize: 22, fontWeight: 800, marginBottom: 4 }}>
                {lang === 'te' ? `"${query}" కోసం ఫలితాలు` : `Results for "${query}"`}
              </h1>
              <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>
                {deals.length} {lang === 'te' ? 'డీల్స్ దొరికాయి' : 'deals found'}
              </p>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
              {deals.map(deal => (
                <div key={deal.id} className="deal-card">
                  <div style={{ width: '100%', height: 160, background: '#111', display: 'grid', placeItems: 'center', fontSize: 52 }}>
                    {deal.emoji}
                  </div>
                  <div style={{ padding: '14px 16px 16px' }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      {deal.store}
                    </div>
                    <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 10, lineHeight: 1.4 }}>
                      {lang === 'te' && deal.titleTe ? deal.titleTe : deal.title}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 14 }}>
                      <span style={{ fontSize: 20, fontWeight: 800 }}>₹{deal.price?.toLocaleString('en-IN')}</span>
                      {deal.originalPrice > deal.price && (
                        <span style={{ fontSize: 13, color: 'var(--text-muted)', textDecoration: 'line-through' }}>
                          ₹{deal.originalPrice?.toLocaleString('en-IN')}
                        </span>
                      )}
                      {deal.discountPercent > 0 && (
                        <span style={{ fontSize: 11, fontWeight: 700, color: '#66BB6A', background: 'rgba(76,175,80,0.1)', padding: '2px 7px', borderRadius: 100 }}>
                          -{deal.discountPercent}%
                        </span>
                      )}
                    </div>
                    <a href={deal.link} target="_blank" rel="noopener noreferrer sponsored" style={{
                      display: 'block', width: '100%', textAlign: 'center',
                      background: 'linear-gradient(135deg, #FF6B00, #C0392B)',
                      color: 'white', padding: '10px', borderRadius: 9,
                      fontWeight: 700, fontSize: 13,
                    }}>
                      {lang === 'te' ? 'డీల్ పొందండి →' : 'Get Deal →'}
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </main>
  )
}

export default function SearchPage({ params }: { params: { lang: Lang } }) {
  return (
    <>
      <Header lang={params.lang} />
      <Suspense fallback={<div style={{ padding: 60, textAlign: 'center', color: '#666' }}>Loading...</div>}>
        <SearchResults lang={params.lang} />
      </Suspense>
      <Footer lang={params.lang} />
    </>
  )
}
