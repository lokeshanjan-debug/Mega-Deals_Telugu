// functions/src/index.ts
// ─────────────────────────────────────────────────────────────
// MegaDealsTelugu — Firebase Cloud Functions (v2)
// ALL AI calls use FREE APIs — no credit card needed!
//
// FREE AI:
//   Google Gemini 2.0 Flash  → aistudio.google.com/apikey (1000/day free)
//   Groq Llama 3.3 70B       → console.groq.com (14,400/day free)
// ─────────────────────────────────────────────────────────────
import * as admin from 'firebase-admin'
import { onSchedule } from 'firebase-functions/v2/scheduler'
import { onRequest } from 'firebase-functions/v2/https'
import { defineSecret } from 'firebase-functions/params'
import * as logger from 'firebase-functions/logger'

// ── Secrets (stored in Google Secret Manager — NOT in code) ──
const GEMINI_API_KEY      = defineSecret('GEMINI_API_KEY')       // free: aistudio.google.com
const GROQ_API_KEY        = defineSecret('GROQ_API_KEY')         // free: console.groq.com
const TELEGRAM_BOT_TOKEN  = defineSecret('TELEGRAM_BOT_TOKEN')
const FLIPKART_AFFILIATE_ID = defineSecret('FLIPKART_AFFILIATE_ID')

admin.initializeApp()
const db = admin.firestore()

// ── Types ─────────────────────────────────────────────────────
interface ChatMessage { role: 'system' | 'user' | 'assistant'; content: string }

// ── Generic OpenAI-compatible LLM caller (Gemini + Groq) ─────
async function callLLM(
  messages: ChatMessage[],
  opts: { baseURL: string; apiKey: string; model: string; maxTokens?: number }
): Promise<string | null> {
  try {
    const fetch = (await import('node-fetch')).default as any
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
    if (!res.ok) return null
    const data = await res.json() as any
    return data.choices?.[0]?.message?.content?.trim() || null
  } catch { return null }
}

// ── Try Gemini first, then Groq fallback ─────────────────────
async function callFreeAI(
  messages: ChatMessage[],
  geminiKey: string,
  groqKey: string,
  maxTokens = 400
): Promise<string> {
  // Gemini 2.0 Flash — 1000 free req/day
  if (geminiKey) {
    const reply = await callLLM(messages, {
      baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai',
      apiKey: geminiKey,
      model: 'gemini-2.0-flash',
      maxTokens,
    })
    if (reply) { logger.info('Used Gemini 2.0 Flash (free)'); return reply }
  }
  // Groq Llama 3.3 70B — 14,400 free req/day
  if (groqKey) {
    const reply = await callLLM(messages, {
      baseURL: 'https://api.groq.com/openai/v1',
      apiKey: groqKey,
      model: 'llama-3.3-70b-versatile',
      maxTokens,
    })
    if (reply) { logger.info('Used Groq Llama 3.3 70B (free)'); return reply }
  }
  return "I couldn't find relevant deals right now."
}

// ════════════════════════════════════════════════════════════
// FUNCTION 1: Hourly Deal Ingestion Pipeline
// Runs every hour — fetches deals, generates Telugu titles,
// stores in Firestore, expires stale deals
// ════════════════════════════════════════════════════════════
export const ingestDeals = onSchedule(
  {
    schedule: 'every 1 hours',
    timeZone: 'Asia/Kolkata',
    secrets: [GEMINI_API_KEY, GROQ_API_KEY, FLIPKART_AFFILIATE_ID],
    memory: '512MiB',
    timeoutSeconds: 540,
  },
  async () => {
    logger.info('🔄 Starting hourly deal ingestion...')
    const stats = { added: 0, updated: 0, expired: 0, errors: 0 }

    try {
      const flipkartDeals = await fetchFlipkartDeals()
      const amazonDeals   = await fetchAmazonDeals()
      const allDeals      = [...flipkartDeals, ...amazonDeals]

      logger.info(`📦 Processing ${allDeals.length} deals`)

      for (const deal of allDeals) {
        try {
          // Check if deal already exists (by affiliate link)
          const existing = await db.collection('deals')
            .where('link', '==', deal.link)
            .limit(1)
            .get()

          // Auto-generate Telugu title using FREE Gemini/Groq
          let titleTe = deal.titleTe || ''
          if (!titleTe && GEMINI_API_KEY.value()) {
            titleTe = await generateTeluguTitle(
              deal.title,
              GEMINI_API_KEY.value(),
              GROQ_API_KEY.value()
            )
          }

          if (existing.empty) {
            // New deal → add it
            await db.collection('deals').add({
              ...deal,
              titleTe,
              active: true,
              createdAt: admin.firestore.FieldValue.serverTimestamp(),
              updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            })
            stats.added++
          } else {
            // Existing deal → only update if price changed
            const old = existing.docs[0].data()
            if (old.price !== deal.price) {
              await existing.docs[0].ref.update({
                price: deal.price,
                discountPercent: deal.discountPercent,
                updatedAt: admin.firestore.FieldValue.serverTimestamp(),
              })
              stats.updated++
            }
          }
        } catch (e) {
          logger.error(`Error on deal: ${deal.title}`, e)
          stats.errors++
        }
      }

      // Expire stale deals (not updated in 7 days)
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
      const stale = await db.collection('deals')
        .where('active', '==', true)
        .where('updatedAt', '<', sevenDaysAgo)
        .limit(50)
        .get()
      for (const doc of stale.docs) {
        await doc.ref.update({ active: false })
        stats.expired++
      }

      // Save run log
      await db.collection('_ingestionLogs').add({
        ...stats,
        timestamp: admin.firestore.FieldValue.serverTimestamp(),
      })

      logger.info('✅ Ingestion complete', stats)
    } catch (error) {
      logger.error('❌ Ingestion failed:', error)
    }
  }
)

// ════════════════════════════════════════════════════════════
// FUNCTION 2: RAG Search API (HTTP)
// Called by chatbot for semantic deal retrieval
// POST /ragSearch { query: string, lang: string }
// ════════════════════════════════════════════════════════════
export const ragSearch = onRequest(
  {
    secrets: [GEMINI_API_KEY, GROQ_API_KEY],
    memory: '512MiB',
    cors: true,
  },
  async (req, res) => {
    if (req.method !== 'POST') {
      res.status(405).json({ error: 'POST only' })
      return
    }

    const { query, lang = 'en' } = req.body
    if (!query?.trim()) {
      res.status(400).json({ error: 'query required' })
      return
    }

    try {
      // Fetch active deals
      const snap = await db.collection('deals')
        .where('active', '==', true)
        .limit(50)
        .get()
      const deals = snap.docs.map(d => ({ id: d.id, ...d.data() })) as any[]

      // Keyword-score and rank (no embedding API cost)
      const scored = deals
        .map(d => ({ deal: d, score: keywordScore(query, d) }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 5)

      const dealsContext = scored.map(({ deal: d }, i) =>
        `${i + 1}. ${d.title}${d.titleTe ? ` / ${d.titleTe}` : ''}\n` +
        `   ₹${d.price} on ${d.store} | ${d.discountPercent || 0}% OFF\n` +
        `   Link: ${d.link}`
      ).join('\n\n') || 'No deals found.'

      const systemPrompt = lang === 'te'
        ? `మీరు MegaDealsTelugu AI. క్రింది డీల్స్ మాత్రమే ఉపయోగించండి:\n${dealsContext}`
        : `You are MegaDealsTelugu AI. Use ONLY these deals:\n${dealsContext}\n\nIf no match → say "I couldn't find relevant deals right now."`

      const reply = await callFreeAI(
        [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: query },
        ],
        GEMINI_API_KEY.value(),
        GROQ_API_KEY.value()
      )

      // Log for analytics
      await db.collection('chatLogs').add({
        query, reply, lang,
        dealsFound: scored.length,
        timestamp: admin.firestore.FieldValue.serverTimestamp(),
      })

      res.json({ reply, dealsFound: scored.length })
    } catch (error: any) {
      logger.error('RAG error:', error)
      res.status(500).json({ reply: "I couldn't find relevant deals right now." })
    }
  }
)

// ════════════════════════════════════════════════════════════
// FUNCTION 3: Weekly Telegram Report
// Every Sunday 10AM IST → top deals digest pushed to channel
// ════════════════════════════════════════════════════════════
export const weeklyReport = onSchedule(
  {
    schedule: 'every sunday 10:00',
    timeZone: 'Asia/Kolkata',
    secrets: [TELEGRAM_BOT_TOKEN, GEMINI_API_KEY, GROQ_API_KEY],
    memory: '256MiB',
  },
  async () => {
    logger.info('📊 Generating weekly report...')
    try {
      const snap = await db.collection('deals')
        .where('active', '==', true)
        .orderBy('discountPercent', 'desc')
        .limit(5)
        .get()
      const topDeals = snap.docs.map(d => d.data())

      // Use free AI to write an exciting caption
      const dealsText = topDeals.map((d: any, i: number) =>
        `${i + 1}. ${d.title} — ₹${d.price} (${d.discountPercent}% OFF) on ${d.store}`
      ).join('\n')

      const aiCaption = await callFreeAI(
        [
          {
            role: 'system',
            content: 'Write a short exciting Telegram message in Telugu+English mixed for these deals. Use emojis. Max 80 words. End with "ఇప్పుడే చేరండి @MegaDealsTelugu!"',
          },
          { role: 'user', content: dealsText },
        ],
        GEMINI_API_KEY.value(),
        GROQ_API_KEY.value(),
        200
      )

      let message = `🔥 *MegaDealsTelugu Weekly Deals*\n━━━━━━━━━━━━━━━━\n\n`
      message += aiCaption + '\n\n'
      topDeals.forEach((d: any, i: number) => {
        message += `${i + 1}. ${d.emoji || '🛍️'} *${d.title}*\n`
        message += `   ₹${d.price?.toLocaleString('en-IN')} | *${d.discountPercent}% OFF* 🎯\n`
        if (d.link) message += `   [Get Deal →](${d.link})\n`
        message += '\n'
      })
      message += `✈ [Join @MegaDealsTelugu](https://t.me/megadealstelugu)`

      const token = TELEGRAM_BOT_TOKEN.value()
      if (token) await sendTelegramMessage(token, '@megadealstelugu', message)
      logger.info('✅ Weekly report sent to Telegram')
    } catch (error) {
      logger.error('Weekly report failed:', error)
    }
  }
)

// ════════════════════════════════════════════════════════════
// FUNCTION 4: Telegram Bot Webhook
// Handles /start, /deals, /mobiles, /audio, /laptops, /alerts
// and any free-text query via free AI
// ════════════════════════════════════════════════════════════
export const telegramWebhook = onRequest(
  {
    secrets: [TELEGRAM_BOT_TOKEN, GEMINI_API_KEY, GROQ_API_KEY],
    memory: '512MiB',
  },
  async (req, res) => {
    const token = TELEGRAM_BOT_TOKEN.value()
    const update = req.body
    if (!update?.message) { res.status(200).send('ok'); return }

    const chatId    = String(update.message.chat.id)
    const text      = (update.message.text || '').trim()
    const firstName = update.message.from?.first_name || 'Friend'

    let reply = ''

    if (text === '/start') {
      reply =
        `🙏 నమస్కారం ${firstName}!\n\n` +
        `*MegaDealsTelugu Bot* కి స్వాగతం! 🤖\n\n` +
        `*Commands:*\n` +
        `🔥 /deals — నేటి బెస్ట్ డీల్స్\n` +
        `📱 /mobiles — మొబైల్ డీల్స్\n` +
        `🎧 /audio — ఇయర్‌ఫోన్ & స్పీకర్ డీల్స్\n` +
        `💻 /laptops — ల్యాప్‌టాప్ డీల్స్\n` +
        `🔔 /alerts — ప్రైస్ అలర్ట్స్ ఆన్ చేయండి\n\n` +
        `లేదా మీకు కావలసిన product పేరు టైప్ చేయండి! 💬\n\n` +
        `🌐 [Website](https://megadealstelugu.web.app)`

    } else if (['/deals', '/mobiles', '/audio', '/laptops'].includes(text)) {
      const catMap: Record<string, string | null> = {
        '/deals': null,
        '/mobiles': 'mobiles',
        '/audio': 'audio',
        '/laptops': 'laptops',
      }
      const cat = catMap[text]
      let qRef: any = db.collection('deals').where('active', '==', true)
      if (cat) qRef = qRef.where('category', '==', cat)
      const snap = await qRef.orderBy('discountPercent', 'desc').limit(5).get()
      reply = formatDealsForTelegram(snap.docs.map((d: any) => ({ id: d.id, ...d.data() })))

    } else if (text === '/alerts') {
      await db.collection('alertSubscribers').doc(chatId).set({
        chatId,
        firstName,
        subscribedAt: admin.firestore.FieldValue.serverTimestamp(),
        active: true,
      })
      reply =
        `✅ *Price Alerts Activated!*\n\n` +
        `కొత్త deals వచ్చినప్పుడు instant notification పొందుతారు! 🔔\n\n` +
        `Type /stop anytime to unsubscribe.`

    } else {
      // Free-text query → answer with free AI + RAG context
      const snap = await db.collection('deals')
        .where('active', '==', true)
        .limit(20)
        .get()
      const deals = snap.docs.map(d => d.data()) as any[]
      const ctx = deals.slice(0, 8).map((d: any, i: number) =>
        `${i + 1}. ${d.title} — ₹${d.price} on ${d.store}` +
        (d.discountPercent ? ` | ${d.discountPercent}% OFF` : '')
      ).join('\n')

      reply = await callFreeAI(
        [
          {
            role: 'system',
            content: `You are MegaDealsTelugu Telegram bot. Answer in Telugu+English mix. Current deals:\n${ctx}\nOnly recommend deals from this list. Use *bold* for Telegram. Max 120 words.`,
          },
          { role: 'user', content: text },
        ],
        GEMINI_API_KEY.value(),
        GROQ_API_KEY.value(),
        200
      )
    }

    if (token) await sendTelegramMessage(token, chatId, reply)
    res.status(200).send('ok')
  }
)

// ════════════════════════════════════════════════════════════
// HELPER FUNCTIONS
// ════════════════════════════════════════════════════════════

async function generateTeluguTitle(
  englishTitle: string,
  geminiKey: string,
  groqKey: string
): Promise<string> {
  try {
    const reply = await callFreeAI(
      [
        {
          role: 'system',
          content: 'Translate this product title to Telugu. Keep brand names and numbers in English. Only output the translation, nothing else.',
        },
        { role: 'user', content: englishTitle },
      ],
      geminiKey,
      groqKey,
      80
    )
    return reply || ''
  } catch { return '' }
}

async function fetchFlipkartDeals(): Promise<any[]> {
  // Real Flipkart Affiliate API — plug in when you get approved
  // Apply at: https://affiliate.flipkart.com
  logger.info('Using mock Flipkart deals (real API: plug in FLIPKART_AFFILIATE_ID when approved)')
  return [
    {
      title: 'boAt Airdopes 141 TWS Earbuds',
      titleTe: 'బోట్ ఎయిర్‌డోప్స్ 141 – వైర్‌లెస్ ఇయర్‌బడ్స్',
      category: 'audio', store: 'Flipkart',
      price: 699, originalPrice: 2990, discountPercent: 77,
      currency: 'INR', emoji: '🎧', badge: 'LIGHTNING',
      link: 'https://www.flipkart.com/boat-airdopes-141',
      source: 'flipkart',
    },
    {
      title: 'Redmi 13C 5G – 6GB + 128GB',
      titleTe: 'రెడ్మీ 13C 5G – 6GB + 128GB',
      category: 'mobiles', store: 'Flipkart',
      price: 10999, originalPrice: 14999, discountPercent: 27,
      currency: 'INR', emoji: '📱', badge: 'HOT',
      link: 'https://www.flipkart.com/redmi-13c-5g',
      source: 'flipkart',
    },
    {
      title: 'Samsung Galaxy M14 5G – 6GB + 128GB',
      titleTe: 'సామ్‌సంగ్ M14 5G – 6GB + 128GB',
      category: 'mobiles', store: 'Flipkart',
      price: 12490, originalPrice: 16999, discountPercent: 27,
      currency: 'INR', emoji: '📱', badge: 'HOT',
      link: 'https://www.flipkart.com/samsung-galaxy-m14-5g',
      source: 'flipkart',
    },
  ]
}

async function fetchAmazonDeals(): Promise<any[]> {
  // Real Amazon PA API — configure when you get approved
  // Apply at: https://affiliate-program.amazon.in
  logger.info('Using mock Amazon deals (real API: configure PA API when approved)')
  return [
    {
      title: 'Fire TV Stick 4K – Alexa Voice Remote',
      titleTe: 'ఫైర్ TV స్టిక్ 4K – అలెక్సా వాయిస్ రిమోట్',
      category: 'tvs', store: 'Amazon',
      price: 2999, originalPrice: 5999, discountPercent: 50,
      currency: 'INR', emoji: '📺', badge: 'HOT',
      link: 'https://www.amazon.in/dp/B0BTMTKVHZ',
      source: 'amazon',
    },
    {
      title: 'Lenovo IdeaPad Slim 3 – Intel i5, 8GB RAM',
      titleTe: 'లెనోవో ల్యాప్‌టాప్ – విద్యార్థులకు ఉత్తమం',
      category: 'laptops', store: 'Amazon',
      price: 37990, originalPrice: 52000, discountPercent: 27,
      currency: 'INR', emoji: '💻', badge: 'NEW',
      link: 'https://www.amazon.in/dp/B0BWQBZKDX',
      source: 'amazon',
    },
  ]
}

function keywordScore(query: string, deal: any): number {
  const q = query.toLowerCase()
  const t = `${deal.title} ${deal.titleTe || ''} ${deal.category} ${deal.store}`.toLowerCase()
  const words = q.split(/\s+/).filter((w: string) => w.length > 2)
  if (!words.length) return 0
  return words.filter((w: string) => t.includes(w)).length / words.length
}

async function sendTelegramMessage(token: string, chatId: string, text: string): Promise<void> {
  if (!token) return
  const fetch = (await import('node-fetch')).default as any
  await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: 'Markdown',
      disable_web_page_preview: false,
    }),
  })
}

function formatDealsForTelegram(deals: any[]): string {
  if (!deals.length) return '😔 ప్రస్తుతం deals లేవు. త్వరలో కొత్తవి వస్తాయి!'
  let msg = `🔥 *MegaDealsTelugu – Best Deals*\n\n`
  deals.forEach((d, i) => {
    msg += `${i + 1}. ${d.emoji || '🛍️'} *${d.title}*\n`
    msg += `   ₹${d.price?.toLocaleString('en-IN')} on ${d.store}`
    if (d.discountPercent) msg += ` | *${d.discountPercent}% OFF* 🎯`
    msg += '\n'
    if (d.link) msg += `   [Get Deal →](${d.link})\n`
    msg += '\n'
  })
  msg += `✈ [More deals @MegaDealsTelugu](https://t.me/megadealstelugu)`
  return msg
}
