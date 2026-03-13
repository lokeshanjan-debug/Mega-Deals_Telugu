// scripts/seed-simple.js
// Run with: node scripts/seed-simple.js

const { initializeApp, cert } = require('firebase-admin/app')
const { getFirestore } = require('firebase-admin/firestore')
const path = require('path')
const fs = require('fs')

// ─── Bulletproof .env.local parser ───────────────────────────────────────────
function loadEnv(filePath) {
  const content = fs.readFileSync(filePath, 'utf8')
  const result = {}
  const regex = /^([A-Z_][A-Z0-9_]*)=("[\s\S]*?(?<!\\)"|[^\n]*)/gm
  let match
  while ((match = regex.exec(content)) !== null) {
    let key = match[1].trim()
    let val = match[2].trim()
    if (val.startsWith('"') && val.endsWith('"')) {
      val = val.slice(1, -1)
    }
    result[key] = val
  }
  return result
}

const envPath = path.join(__dirname, '..', '.env.local')
const env = loadEnv(envPath)

const projectId   = env.FIREBASE_ADMIN_PROJECT_ID
const clientEmail = env.FIREBASE_ADMIN_CLIENT_EMAIL
const privateKey  = env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, '\n')

console.log('📋 Project ID   :', projectId)
console.log('📋 Client Email :', clientEmail)
console.log('📋 Key starts   :', privateKey?.substring(0, 40) + '...')

if (!projectId || !clientEmail || !privateKey) {
  console.error('❌ Missing credentials — check .env.local')
  process.exit(1)
}

// ─── Init Firebase Admin ─────────────────────────────────────────────────────
let app
try {
  app = initializeApp({
    credential: cert({ projectId, clientEmail, privateKey }),
    projectId,
  })
  console.log('✅ Firebase Admin initialized')
} catch (e) {
  console.error('❌ Firebase init failed:', e.message)
  process.exit(1)
}

// ─── Try connecting with explicit databaseId ──────────────────────────────────
// Your Firestore was created as "(default)" but region is asia-east1
// The Admin SDK needs explicit settings for non-us regions
const db = getFirestore(app)
db.settings({
  ignoreUndefinedProperties: true,
})

// ─── Sample Deals ─────────────────────────────────────────────────────────────
const SAMPLE_DEALS = [
  {
    title: 'Samsung Galaxy M34 5G – 8GB RAM',
    titleTe: 'సామ్‌సంగ్ గ్యాలక్సీ M34 – అత్యుత్తమ ధర',
    category: 'mobiles', store: 'Flipkart',
    price: 16999, originalPrice: 24999, discountPercent: 32,
    link: 'https://www.flipkart.com/samsung-galaxy-m34-5g',
    emoji: '📱', badge: 'LIGHTNING', active: true, createdAt: new Date(),
  },
  {
    title: 'boAt Rockerz 450 Wireless Headphones',
    titleTe: 'బోట్ రాకర్జ్ 450 – మేలైన శబ్దం',
    category: 'audio', store: 'Amazon',
    price: 899, originalPrice: 3990, discountPercent: 77,
    link: 'https://www.amazon.in/dp/B07X3FYD7S',
    emoji: '🎧', badge: 'HOT', active: true, createdAt: new Date(),
  },
  {
    title: 'Lenovo IdeaPad Slim 3 – Intel i5, 16GB',
    titleTe: 'లెనోవో ల్యాప్‌టాప్ – విద్యార్థులకు ఉత్తమం',
    category: 'laptops', store: 'Amazon',
    price: 39990, originalPrice: 55000, discountPercent: 27,
    link: 'https://www.amazon.in/dp/B0BWQBZKDX',
    emoji: '💻', badge: 'NEW', active: true, createdAt: new Date(),
  },
  {
    title: 'Redmi Smart TV X43 – 4K UHD Android',
    titleTe: 'రెడ్మీ స్మార్ట్ టీవీ X43 – 4K స్పష్టత',
    category: 'tvs', store: 'Flipkart',
    price: 24999, originalPrice: 36999, discountPercent: 32,
    link: 'https://www.flipkart.com/redmi-smart-tv-x43',
    emoji: '📺', badge: 'LIMITED', active: true, createdAt: new Date(),
  },
  {
    title: 'Realme Buds Air 5 Pro – ANC Earbuds',
    titleTe: 'రియల్‌మీ బడ్స్ ఎయిర్ 5 – నాయిస్ కాన్సెలేషన్',
    category: 'audio', store: 'Flipkart',
    price: 2499, originalPrice: 5999, discountPercent: 58,
    link: 'https://www.flipkart.com/realme-buds-air-5-pro',
    emoji: '🎵', badge: 'HOT', active: true, createdAt: new Date(),
  },
  {
    title: 'OnePlus Nord CE 3 Lite 5G – 8GB RAM',
    titleTe: 'వన్‌ప్లస్ నార్డ్ CE 3 లైట్ – తక్కువ ధరలో బెస్ట్',
    category: 'mobiles', store: 'Amazon',
    price: 17999, originalPrice: 25999, discountPercent: 31,
    link: 'https://www.amazon.in/dp/B0C3W5X7TK',
    emoji: '📱', badge: 'NEW', active: true, createdAt: new Date(),
  },
]

// ─── Seed ─────────────────────────────────────────────────────────────────────
async function seed() {
  console.log('\n🌱 Seeding', SAMPLE_DEALS.length, 'deals to Firestore...\n')

  try {
    console.log('🔌 Testing Firestore connection...')
    // Use set() on a known doc instead of get() — avoids NOT_FOUND on empty collections
    const pingRef = db.collection('_ping').doc('test')
    await pingRef.set({ ok: true, ts: new Date() })
    await pingRef.delete()
    console.log('✅ Firestore connection OK!\n')

    for (const deal of SAMPLE_DEALS) {
      const docRef = await db.collection('deals').add(deal)
      console.log(`✅ ${deal.emoji} ${deal.title}`)
      console.log(`   ID: ${docRef.id} | ₹${deal.price} | ${deal.store}\n`)
    }

    console.log('══════════════════════════════════════')
    console.log('🎉 SUCCESS! Seeded', SAMPLE_DEALS.length, 'deals!')
    console.log('══════════════════════════════════════')
    console.log('\n🔥 Check Firebase Console → Firestore → deals collection')
    console.log('🌐 Then run:  npm run dev')
    console.log('🌐 Open:     http://localhost:3000\n')
    process.exit(0)

  } catch (error) {
    console.error('\n══════════════════════════════════════')
    console.error('❌ SEED FAILED')
    console.error('   Code   :', error.code)
    console.error('   Message:', error.message)
    console.error('══════════════════════════════════════\n')

    if (error.code === 5 || String(error.code) === '5' || error.message?.includes('NOT_FOUND')) {
      console.log('🔧 ROOT CAUSE: Firestore database ID mismatch')
      console.log('   Your DB was created in asia-east1 region.')
      console.log('   The Admin SDK cannot find it because it may have a custom ID.\n')
      console.log('   FIX OPTIONS:')
      console.log('   Option A → Go to Firebase Console:')
      console.log('     https://console.firebase.google.com/project/telegram-6d3f0/firestore')
      console.log('     Check the database dropdown at the top — what name does it show?')
      console.log('     If it shows anything other than "(default)", tell Claude the name.\n')
      console.log('   Option B → Delete and recreate the database:')
      console.log('     Firebase Console → Firestore → ⚙️ → Delete database')
      console.log('     Then create a new one choosing: Native mode, (default) name, asia-south1 region\n')
    }

    if (error.message?.includes('PERMISSION_DENIED')) {
      console.log('🔧 ROOT CAUSE: Service account lacks Firestore permissions')
      console.log('   Go to: https://console.cloud.google.com/iam-admin/iam?project=telegram-6d3f0')
      console.log('   Find: firebase-adminsdk-fbsvc@telegram-6d3f0.iam.gserviceaccount.com')
      console.log('   Add role: Cloud Datastore User\n')
    }

    process.exit(1)
  }
}

seed()
