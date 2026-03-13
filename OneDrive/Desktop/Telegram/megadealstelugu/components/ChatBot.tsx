'use client'
// components/ChatBot.tsx — DealBot AI using Groq (Llama 3.3 70B) — fast & free
import { useState, useRef, useEffect } from 'react'
import { Lang } from '@/lib/translations'
import { db } from '@/lib/firebase'
import { collection, query, where, limit, getDocs } from 'firebase/firestore'

interface Message {
  role: 'user' | 'bot'
  text: string
}

const SUGGESTIONS: Record<Lang, string[]> = {
  en: ['Best mobile under ₹15K?', "Today's top deals?", 'Cheapest earphones?', 'Best laptop for students?'],
  te: ['₹15K లో బెస్ట్ మొబైల్?', 'నేటి బెస్ట్ డీల్స్?', 'చీప్ ఇయర్‌ఫోన్స్?', 'స్టూడెంట్స్ కు లాప్‌టాప్?'],
}

// ── Fetch active deals from Firestore ───────────────────────
async function fetchDeals(limitCount = 30): Promise<any[]> {
  try {
    const q = query(collection(db, 'deals'), where('active', '==', true), limit(limitCount))
    const snap = await getDocs(q)
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }))
  } catch (e) {
    console.warn('Firestore fetch failed', e)
    return []
  }
}

// ── Clean URL slug titles ────────────────────────────────────
function cleanTitle(raw: string): string {
  if (!raw) return 'Product'
  const slug = raw.split('/')[0]
  return slug.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase()).trim()
}

function getTitle(d: any, lang: Lang): string {
  if (lang === 'te' && d.titleTe) return d.titleTe
  const t = d.title || ''
  return t.includes('/') || t.includes('-') ? cleanTitle(t) : t
}

// ── Build deals context string ───────────────────────────────
function buildDealsContext(deals: any[]): string {
  if (!deals.length) return 'No deals available right now.'
  return deals.slice(0, 15).map((d, i) => {
    const title = getTitle(d, 'en')
    const price = `₹${Number(d.price || 0).toLocaleString('en-IN')}`
    const original = d.originalPrice && d.originalPrice > d.price
      ? ` (Original: ₹${Number(d.originalPrice).toLocaleString('en-IN')}, Save ₹${(d.originalPrice - d.price).toLocaleString('en-IN')})`
      : ''
    const discount = d.discountPercent ? ` | ${d.discountPercent}% OFF` : ''
    const store = d.store || 'Online'
    const category = d.category || ''
    const link = d.link ? ` | Link: ${d.link}` : ''
    return `${i + 1}. ${title} | ${price}${original} | Store: ${store}${discount} | Category: ${category}${link}`
  }).join('\n')
}

// ── Call Groq API (Llama 3.3 70B) ───────────────────────────
async function callGroq(userMessage: string, dealsContext: string, lang: Lang): Promise<string> {
  const apiKey = process.env.NEXT_PUBLIC_GROQ_API_KEY
  if (!apiKey) throw new Error('No Groq API key')

  const systemPrompt = lang === 'te'
    ? `మీరు MegaDealsTelugu వెబ్‌సైట్ కోసం DealBot AI. మీరు తెలుగు మరియు ఆంగ్లంలో సమాధానం ఇవ్వగలరు.

ప్రస్తుతం అందుబాటులో ఉన్న డీల్స్:
${dealsContext}

నియమాలు:
- పై డీల్స్ ఆధారంగా మాత్రమే సమాధానం ఇవ్వండి
- ధర, దుకాణం, డిస్కౌంట్ స్పష్టంగా చెప్పండి
- స్నేహంగా, సంక్షిప్తంగా సమాధానం ఇవ్వండి
- సంబంధిత డీల్ లేకపోతే అలా చెప్పండి`
    : `You are DealBot AI for MegaDealsTelugu, an Indian deals website. Help users find the best deals.

Current Live Deals in our database:
${dealsContext}

Instructions:
- Answer based on the deals listed above
- Be friendly, helpful, and concise
- Mention product name, price, store, discount clearly
- If user asks something not related to deals, still help them politely
- If no relevant deal found, say so and suggest they check Telegram @MegaDealsTelugu
- Always respond in a clean, readable format`

  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage },
      ],
      max_tokens: 500,
      temperature: 0.5,
    }),
  })

  if (!res.ok) {
    const err = await res.text()
    throw new Error(`Groq error ${res.status}: ${err}`)
  }

  const data = await res.json()
  return data.choices?.[0]?.message?.content?.trim() || 'Sorry, I could not get a response. Please try again.'
}

// ── Simple offline fallback ──────────────────────────────────
function offlineFallback(deals: any[], lang: Lang): string {
  if (!deals.length) {
    return lang === 'te'
      ? '😔 ప్రస్తుతం డీల్స్ లేవు. @MegaDealsTelugu Telegram లో చేరండి!'
      : '😔 No deals right now. Join @MegaDealsTelugu on Telegram for instant alerts!'
  }
  const top = deals.slice(0, 3)
  const list = top.map(d =>
    `• ${getTitle(d, lang)} — ₹${Number(d.price).toLocaleString('en-IN')} on ${d.store}` +
    (d.discountPercent ? ` (${d.discountPercent}% OFF 🔥)` : '')
  ).join('\n')
  return (lang === 'te' ? '🛍️ టాప్ డీల్స్:\n\n' : '🛍️ Top Deals:\n\n') + list +
    (lang === 'te' ? '\n\n✈ మరిన్ని: @MegaDealsTelugu' : '\n\n✈ More deals: @MegaDealsTelugu on Telegram')
}

// ────────────────────────────────────────────────────────────
export default function ChatBot({ lang }: { lang: Lang }) {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'bot',
      text: lang === 'te'
        ? 'నమస్కారం! నేను DealBot 🤖 — మీకు బెస్ట్ డీల్స్ చెప్తాను. ఏమైనా అడగండి!'
        : "👋 Hi! I'm DealBot 🤖 Ask me anything about deals on Flipkart, Amazon & more!",
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [unread, setUnread] = useState(0)
  const msgEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    msgEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    if (!open && messages.length > 1) setUnread(prev => prev + 1)
  }, [messages])

  const handleOpen = () => { setOpen(true); setUnread(0) }

  async function sendMessage(text?: string) {
    const msg = (text || input).trim()
    if (!msg || loading) return

    setInput('')
    setMessages(prev => [...prev, { role: 'user', text: msg }])
    setLoading(true)

    try {
      const deals = await fetchDeals(30)
      const dealsContext = buildDealsContext(deals)

      let reply: string
      try {
        reply = await callGroq(msg, dealsContext, lang)
      } catch (e) {
        console.warn('Groq failed, using fallback:', e)
        reply = offlineFallback(deals, lang)
      }

      setMessages(prev => [...prev, { role: 'bot', text: reply }])
    } catch (e) {
      setMessages(prev => [...prev, {
        role: 'bot',
        text: lang === 'te'
          ? '⚠️ క్షమించండి, ఏదో తప్పు జరిగింది. మళ్ళీ ప్రయత్నించండి!'
          : '⚠️ Something went wrong. Please try again!',
      }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ position: 'fixed', bottom: 28, right: 28, zIndex: 200 }}>
      {open && (
        <div style={{
          position: 'absolute', bottom: 72, right: 0,
          width: 360, background: '#111',
          border: '1px solid #2a2a2a', borderRadius: 20, overflow: 'hidden',
          boxShadow: '0 24px 80px rgba(0,0,0,0.8)',
          display: 'flex', flexDirection: 'column',
          animation: 'fadeInUp 0.25s ease',
        }}>
          {/* Header */}
          <div style={{
            background: 'linear-gradient(135deg, #FF6B00, #C0392B)',
            padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12,
          }}>
            <div style={{
              width: 36, height: 36, background: 'rgba(255,255,255,0.18)',
              borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: 18,
            }}>🤖</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 700 }}>DealBot AI</div>
              <div style={{ fontSize: 11, opacity: 0.85 }}>
                <span style={{
                  display: 'inline-block', width: 7, height: 7,
                  borderRadius: '50%', background: '#4CAF50', marginRight: 5,
                }} />
                Online · Powered by Llama AI
              </div>
            </div>
            <button onClick={() => setOpen(false)} style={{
              background: 'none', border: 'none', color: 'white',
              fontSize: 18, cursor: 'pointer', opacity: 0.8, lineHeight: 1, padding: 4,
            }}>✕</button>
          </div>

          {/* Messages */}
          <div style={{
            padding: 14, height: 320, overflowY: 'auto',
            display: 'flex', flexDirection: 'column', gap: 10,
          }}>
            {messages.map((m, i) => (
              <div key={i} style={{
                maxWidth: '87%', padding: '10px 13px', borderRadius: 14,
                fontSize: 13, lineHeight: 1.6, whiteSpace: 'pre-line',
                alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                background: m.role === 'user'
                  ? 'linear-gradient(135deg, #FF6B00, #C0392B)'
                  : '#1e1e1e',
                border: m.role === 'bot' ? '1px solid #2a2a2a' : 'none',
                color: 'var(--text-primary)',
                borderBottomLeftRadius: m.role === 'bot' ? 4 : 14,
                borderBottomRightRadius: m.role === 'user' ? 4 : 14,
              }}>
                {m.text}
              </div>
            ))}
            {loading && (
              <div style={{
                alignSelf: 'flex-start', background: '#1e1e1e',
                border: '1px solid #2a2a2a', borderRadius: 14, borderBottomLeftRadius: 4,
                padding: '10px 14px', fontSize: 13, color: 'var(--text-muted)',
                display: 'flex', gap: 6, alignItems: 'center',
              }}>
                <span>🤖</span>
                <span style={{ opacity: 0.7 }}>Thinking...</span>
                <span style={{ letterSpacing: 2, opacity: 0.5 }}>●●●</span>
              </div>
            )}
            <div ref={msgEndRef} />
          </div>

          {/* Suggestions */}
          <div style={{
            padding: '10px 14px', display: 'flex', gap: 6, flexWrap: 'wrap',
            borderTop: '1px solid #1e1e1e',
          }}>
            {SUGGESTIONS[lang].map(s => (
              <button key={s} onClick={() => sendMessage(s)} style={{
                background: '#1a1a1a', border: '1px solid #2a2a2a',
                color: 'var(--text-muted)', fontFamily: 'Sora, sans-serif',
                fontSize: 11, fontWeight: 600, padding: '5px 10px',
                borderRadius: 100, cursor: 'pointer', transition: 'all 0.2s',
              }}
              onMouseEnter={e => { const el = e.currentTarget; el.style.borderColor = 'rgba(255,107,0,0.4)'; el.style.color = 'var(--saffron)' }}
              onMouseLeave={e => { const el = e.currentTarget; el.style.borderColor = '#2a2a2a'; el.style.color = 'var(--text-muted)' }}
              >
                {s}
              </button>
            ))}
          </div>

          {/* Input */}
          <div style={{
            display: 'flex', gap: 8, padding: '12px 14px',
            borderTop: '1px solid #1e1e1e',
          }}>
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && sendMessage()}
              placeholder={lang === 'te' ? 'ఏమైనా అడగండి...' : 'Ask me anything...'}
              style={{
                flex: 1, background: '#1a1a1a', border: '1px solid #2a2a2a',
                borderRadius: 10, color: 'var(--text-primary)',
                fontFamily: 'Sora, sans-serif', fontSize: 13,
                padding: '9px 14px', outline: 'none', transition: 'border-color 0.2s',
              }}
              onFocus={e => (e.currentTarget.style.borderColor = 'var(--saffron)')}
              onBlur={e => (e.currentTarget.style.borderColor = '#2a2a2a')}
            />
            <button onClick={() => sendMessage()} disabled={loading} style={{
              width: 38, height: 38, flexShrink: 0,
              background: loading ? '#333' : 'linear-gradient(135deg, #FF6B00, #C0392B)',
              border: 'none', borderRadius: 10, color: 'white',
              fontSize: 15, cursor: loading ? 'not-allowed' : 'pointer',
              display: 'grid', placeItems: 'center', transition: 'opacity 0.2s',
            }}>
              ➤
            </button>
          </div>
        </div>
      )}

      {/* FAB */}
      <button
        onClick={handleOpen}
        title="Ask DealBot AI"
        style={{
          width: 58, height: 58, position: 'relative',
          background: 'linear-gradient(135deg, #FF6B00, #C0392B)',
          borderRadius: '50%', border: 'none', cursor: 'pointer',
          display: 'grid', placeItems: 'center', fontSize: 24,
          boxShadow: '0 8px 28px rgba(255,107,0,0.45)',
          transition: 'all 0.3s',
        }}
        onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.transform = 'scale(1.1)' }}
        onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.transform = 'scale(1)' }}
      >
        {open ? '✕' : '🤖'}
        {!open && unread > 0 && (
          <div style={{
            position: 'absolute', top: -2, right: -2,
            background: '#e74c3c', color: 'white',
            fontSize: 10, fontWeight: 800, borderRadius: '50%',
            width: 18, height: 18, display: 'grid', placeItems: 'center',
            border: '2px solid var(--darker)',
          }}>
            {unread}
          </div>
        )}
      </button>
    </div>
  )
}
