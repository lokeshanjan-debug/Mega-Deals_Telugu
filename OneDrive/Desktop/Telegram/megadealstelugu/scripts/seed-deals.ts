import { initializeApp, cert } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import * as dotenv from 'dotenv'

dotenv.config({ path: '.env.local' })

// Service Account Key from environment variables
const serviceAccount = {
    projectId: process.env.FIREBASE_ADMIN_PROJECT_ID,
    clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, '\n'),
}

if (!serviceAccount.projectId || !serviceAccount.clientEmail || !serviceAccount.privateKey) {
    console.error('❌ Missing Firebase Admin credentials in .env.local')
    process.exit(1)
}

const app = initializeApp({
    credential: cert(serviceAccount),
})

const db = getFirestore(app)

const SAMPLE_DEALS = [
    {
        title: 'Samsung Galaxy M34 5G – 8GB RAM', titleTe: 'సామ్‌సంగ్ గ్యాలక్సీ M34 – అత్యుత్తమ ధర',
        category: 'mobiles', store: 'Flipkart', price: 16999, originalPrice: 24999,
        discountPercent: 32, link: 'https://flipkart.com', emoji: '📱', badge: 'LIGHTNING', active: true,
    },
    {
        title: 'boAt Rockerz 450 Wireless Headphones', titleTe: 'బోట్ రాకర్జ్ – మేలైన శబ్దం',
        category: 'audio', store: 'Amazon', price: 899, originalPrice: 3990,
        discountPercent: 77, link: 'https://amazon.in', emoji: '🎧', badge: 'HOT', active: true,
    },
    {
        title: 'Lenovo IdeaPad Slim 3 – Intel i5, 16GB', titleTe: 'లెనోవో ల్యాప్‌టాప్ – విద్యార్థులకు ఉత్తమం',
        category: 'laptops', store: 'Amazon', price: 39990, originalPrice: 55000,
        discountPercent: 27, link: 'https://amazon.in', emoji: '💻', badge: 'NEW', active: true,
    },
    {
        title: 'Redmi Smart TV X43 – 4K UHD Android', titleTe: 'రెడ్మీ స్మార్ట్ టీవీ – 4K స్పష్టత',
        category: 'tvs', store: 'Flipkart', price: 24999, originalPrice: 36999,
        discountPercent: 32, link: 'https://flipkart.com', emoji: '📺', badge: 'LIMITED', active: true,
    },
]

async function seed() {
    console.log('🌱 Seeding deals to Firestore...')
    const batch = db.batch()
    const collectionRef = db.collection('deals')

    for (const deal of SAMPLE_DEALS) {
        const docRef = collectionRef.doc()
        batch.set(docRef, {
            ...deal,
            createdAt: new Date(),
        })
    }

    await batch.commit()
    console.log('✅ Seeding complete!')
    process.exit(0)
}

seed().catch(console.error)
