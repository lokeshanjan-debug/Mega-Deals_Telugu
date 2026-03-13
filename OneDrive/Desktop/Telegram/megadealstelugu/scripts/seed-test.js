
const admin = require('firebase-admin');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

async function seed() {
    console.log('--- Seeding Firestore ---');
    const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID;
    const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
    const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, '\n');

    if (!projectId || !clientEmail || !privateKey) {
        console.error('Missing credentials!');
        return;
    }

    try {
        const app = admin.initializeApp({
            credential: admin.credential.cert({ projectId, clientEmail, privateKey }),
        }, 'seeding-app');

        const db = admin.firestore(app);

        // Create a test deal
        const deal = {
            title: 'Test Deal ' + new Date().toLocaleTimeString(),
            category: 'mobiles',
            store: 'Amazon',
            price: 999,
            originalPrice: 1999,
            discountPercent: 50,
            link: 'https://amazon.in',
            emoji: '📱',
            active: true,
            createdAt: admin.firestore.FieldValue.serverTimestamp()
        };

        console.log('Writing test deal...');
        const res = await db.collection('deals').add(deal);
        console.log('Successfully added deal with ID:', res.id);

        // Create a system test doc
        await db.collection('system_test').doc('ping').set({
            last_active: admin.firestore.FieldValue.serverTimestamp(),
            status: 'ready'
        });
        console.log('Successfully wrote to system_test collection');

        console.log('SUCCESS: Firestore is fully operational.');
    } catch (e) {
        console.error('SEEDING ERROR:', e.message);
        if (e.stack) console.error(e.stack);
    }
}

seed();
