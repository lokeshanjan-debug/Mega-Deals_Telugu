// app/api/chat/route.ts
// ─────────────────────────────────────────────────────────────
// RAG-powered chatbot using 100% FREE AI APIs (no credit card!)
//
// PRIMARY:  Google Gemini 2.0 Flash  → FREE via Google AI Studio
//           1,000 requests/day, no credit card
//           Get key: https://aistudio.google.com/apikey
//
// FALLBACK: Groq (Llama 3.3 70B)    → FREE via console.groq.com
//           14,400 requests/day, no credit card
//           Get key: https://console.groq.com
//
// BACKUP:   OpenRouter free models   → https://openrouter.ai
//
// OFFLINE:  Smart keyword fallback   → works with ZERO API keys
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from 'next/server'
import { getDeals } from '@/lib/deals'

interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

// ── Generic OpenAI-compatible API caller ─────────────────────
// Works for Gemini, Groq, OpenRouter — all use the same format!
async function callLLM(
  messages: ChatMessage[],
  opts: { baseURL: string; apiKey: string; model: string; maxTokens?: number }
): Promise<string | null> {
  try {
    const res = await fetch(`${opts.baseURL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${opts.apiKey}`,
      },
      body: JSON.stringify({
        model: opts.model,
        messages,
        max_tokens: opts.maxTokens || 350,
        temperature: 0.4,
      }),
    })
    if (!res.ok) {
      const err = await res.text()
      console.warn(`LLM ${opts.model} returned ${res.status}:`, err)
      return null
    }
    const data = await res.json()
    return (data as any).choices?.[0]?.message?.content?.trim() || null
  } catch (err) {
    console.warn(`LLM call failed for ${opts.model}:`, err)
    return null
  }
}

// ── RAG System Prompt ─────────────────────────────────────────
function buildSystemPrompt(dealsContext: string, lang: string): string {
  if (lang === 'te') {
    return `మీరు MegaDealsTelugu కోసం DealBot AI. క్రింది context మాత్రమే ఉపయోగించి సమాధానం ఇవ్వండి.

ప్రస్తుత డీల్స్:
${dealsContext}

నియమాలు:
- పైన ఉన్న డీల్స్ మాత్రమే చెప్పండి
- ధర, దుకాణం, డిస్కౌంట్ % స్పష్టంగా చెప్పండి
- link తప్పనిసరిగా చేర్చండి
- సంబంధిత డీల్స్ లేకపోతే: "ప్రస్తుతం సంబంధిత డీల్స్ కనుగొనలేదు" అని చెప్పండి
- స్నేహంగా, సంక్షిప్తంగా సమాధానం ఇవ్వండి`
  }
  return `You are DealBot AI for MegaDealsTelugu – a Telugu deals aggregator.
Answer ONLY using the deals context below. Never invent deals or prices.

Context – Live Deals Right Now:
${dealsContext}

Respond with:
• Best matching deal name
• Price + how much they save
• Store name + discount %
• The affiliate link
• One short reason it's a good buy

If no relevant deal found → say exactly: "I couldn't find relevant deals right now. Join @MegaDealsTelugu on Telegram for instant alerts!"`
}

// ── Main API Handler ──────────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    const { message, lang = 'en' } = await req.json()
    if (!message?.trim()) {
      return NextResponse.json({ reply: 'Please ask me something!' })
    }

    // Step 1: Fetch current deals from Firestore
    const deals = await getDeals(lang, 20)

    // Step 2: Rank by keyword relevance (free, no embedding cost)
    const topDeals = deals
      .map(d => ({ deal: d, score: keywordScore(message, d) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 6)
      .map(x => x.deal)

    // Step 3: Build RAG context string
    const dealsContext = topDeals.length > 0
      ? topDeals.map((d, i) =>
          `${i + 1}. ${d.title}${d.titleTe ? ` / ${d.titleTe}` : ''}\n` +
          `   Price: ₹${d.price.toLocaleString('en-IN')}` +
          (d.originalPrice > d.price
            ? ` (was ₹${d.originalPrice.toLocaleString('en-IN')}, save ₹${(d.originalPrice - d.price).toLocaleString('en-IN')})`
            : '') + '\n' +
          `   Store: ${d.store} | Category: ${d.category}` +
          (d.discountPercent ? ` | ${d.discountPercent}% OFF` : '') + '\n' +
          `   Link: ${d.link}`
        ).join('\n\n')
      : 'No deals in database yet.'

    const messages: ChatMessage[] = [
      { role: 'system', content: buildSystemPrompt(dealsContext, lang) },
      { role: 'user', content: message },
    ]

    let reply: string | null = null
    let aiUsed = 'none'

    // ── Try 1: Google Gemini 2.0 Flash (FREE — 1000 req/day) ────
    // Get key FREE at: https://aistudio.google.com/apikey
    if (!reply && process.env.GEMINI_API_KEY) {
      reply = await callLLM(messages, {
        baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai',
        apiKey: process.env.GEMINI_API_KEY,
        model: 'gemini-2.0-flash',
        maxTokens: 400,
      })
      if (reply) aiUsed = 'gemini-2.0-flash'
    }

    // ── Try 2: Groq Llama 3.3 70B (FREE — 14,400 req/day) ───────
    // Get key FREE at: https://console.groq.com
    if (!reply && process.env.GROQ_API_KEY) {
      reply = await callLLM(messages, {
        baseURL: 'https://api.groq.com/openai/v1',
        apiKey: process.env.GROQ_API_KEY,
        model: 'llama-3.3-70b-versatile',
        maxTokens: 400,
      })
      if (reply) aiUsed = 'groq-llama-3.3-70b'
    }

    // ── Try 3: OpenRouter free model (backup) ────────────────────
    // Get key FREE at: https://openrouter.ai
    if (!reply && process.env.OPENROUTER_API_KEY) {
      reply = await callLLM(messages, {
        baseURL: 'https://openrouter.ai/api/v1',
        apiKey: process.env.OPENROUTER_API_KEY,
        model: 'meta-llama/llama-3.1-8b-instruct:free',
        maxTokens: 350,
      })
      if (reply) aiUsed = 'openrouter-llama-3.1'
    }

    // ── Offline fallback: keyword matching (ZERO API keys needed) ─
    if (!reply) {
      reply = smartFallback(message, deals, lang)
      aiUsed = 'keyword-fallback'
    }

    console.log(`[ChatBot] AI used: ${aiUsed}`)

    // Step 4: Log to Firestore for analytics (non-blocking)
    try {
      const { adminDb } = await import('@/lib/firebase-admin')
      if (adminDb) {
        await adminDb.collection('chatLogs').add({
          query: message,
          reply,
          lang,
          aiUsed,
          timestamp: new Date(),
        })
      }
    } catch { /* never crash for analytics */ }

    return NextResponse.json({ reply })

  } catch (error: any) {
    console.error('Chat API error:', error)
    return NextResponse.json({
      reply: 'Sorry, something went wrong. Please try again!',
    }, { status: 500 })
  }
}

// ── Keyword relevance score (0 to 1) ─────────────────────────
function keywordScore(query: string, deal: any): number {
  const q = query.toLowerCase()
  const dealText = [
    deal.title,
    deal.titleTe || '',
    deal.category,
    deal.store,
  ].join(' ').toLowerCase()
  const words = q.split(/\s+/).filter((w: string) => w.length > 2)
  if (!words.length) return 0
  return words.filter((w: string) => dealText.includes(w)).length / words.length
}

// ── Smart keyword fallback (works with ZERO API keys) ─────────
function smartFallback(message: string, deals: any[], lang: string): string {
  const msg = message.toLowerCase()

  const categoryKeywords: Record<string, string[]> = {
    mobiles: ['mobile', 'phone', 'smartphone', 'redmi', 'realme', 'samsung',
              'iphone', 'oneplus', 'poco', 'iqoo', 'vivo', 'oppo', 'మొబైల్', 'ఫోన్'],
    laptops: ['laptop', 'computer', 'notebook', 'lenovo', 'hp', 'dell', 'asus',
              'ల్యాప్‌టాప్', 'కంప్యూటర్'],
    audio:   ['earphone', 'headphone', 'speaker', 'earbuds', 'boat', 'sony',
              'jbl', 'bose', 'neckband', 'చెవి', 'స్పీకర్'],
    tvs:     ['tv', 'television', 'smart tv', 'led', 'oled', 'qled', 'టీవీ'],
    fashion: ['shirt', 'dress', 'clothes', 'shoes', 'kurta', 'fashion', 'బట్టలు'],
    gaming:  ['gaming', 'game', 'ps5', 'xbox', 'controller', 'గేమ్'],
    cameras: ['camera', 'dslr', 'mirrorless', 'gopro', 'కెమెరా'],
  }

  // Detect budget constraint (e.g. "under 5000", "below 10000")
  const budgetMatch = msg.match(/(?:under|below|within|లోపు|కింద)\s*[₹]?\s*(\d[\d,]+)/i)
  const budget = budgetMatch ? parseInt(budgetMatch[1].replace(/,/g, '')) : null

  // Find matching category
  let matchedCategory: string | null = null
  for (const [cat, words] of Object.entries(categoryKeywords)) {
    if (words.some(w => msg.includes(w))) { matchedCategory = cat; break }
  }

  // Filter deals
  let filtered = deals.filter(d =>
    (!matchedCategory || d.category === matchedCategory) &&
    (!budget || d.price <= budget)
  )
  if (filtered.length === 0) filtered = deals

  const topDeals = filtered.slice(0, 3)

  if (topDeals.length === 0) {
    return lang === 'te'
      ? '😔 ప్రస్తుతం డీల్స్ అందుబాటులో లేవు. త్వరలో కొత్తవి వస్తాయి!\n✈ @MegaDealsTelugu చేరండి!'
      : '😔 No deals available right now. Check back soon!\n✈ Join @MegaDealsTelugu on Telegram!'
  }

  const header = lang === 'te'
    ? `🛍️ ${matchedCategory ? matchedCategory + ' ' : ''}బెస్ట్ డీల్స్:`
    : `🛍️ Best ${matchedCategory || 'available'} deals:`

  const list = topDeals.map(d =>
    `• ${lang === 'te' && d.titleTe ? d.titleTe : d.title}\n` +
    `  ₹${d.price.toLocaleString('en-IN')} on ${d.store}` +
    (d.discountPercent ? ` — ${d.discountPercent}% OFF 🔥` : '') +
    (d.originalPrice > d.price
      ? `\n  💚 Save ₹${(d.originalPrice - d.price).toLocaleString('en-IN')}!`
      : '')
  ).join('\n\n')

  const footer = lang === 'te'
    ? '\n\n✈ మరిన్ని డీల్స్ కోసం @MegaDealsTelugu చేరండి!'
    : '\n\n✈ Join @MegaDealsTelugu on Telegram for instant alerts!'

  return `${header}\n\n${list}${footer}`
}
