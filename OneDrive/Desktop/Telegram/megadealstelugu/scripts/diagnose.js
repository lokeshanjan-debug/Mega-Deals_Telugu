
const admin = require('firebase-admin');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

async function diagnose() {
    console.log('--- Firestore Admin Diagnosis (JS) ---');
    const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID;
    const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
    const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, '\n');

    console.log('Project ID:', projectId);
    console.log('Client Email:', clientEmail);
    console.log('Private Key length:', privateKey?.length || 0);

    if (!projectId || !clientEmail || !privateKey) {
        console.error('Missing credentials in .env.local!');
        return;
    }

    try {
        const app = admin.initializeApp({
            credential: admin.credential.cert({ projectId, clientEmail, privateKey }),
        }, 'diagnostic-app-' + Date.now());

        const db = admin.firestore(app);
        console.log('Attempting to list collections...');
        const collections = await db.listCollections();
        console.log('Collections count:', collections.length);
        console.log('Collections:', collections.map(c => c.id));

        console.log('Attempting to read a test document...');
        const doc = await db.collection('system_test').doc('ping').get();
        console.log('Read success! Doc exists:', doc.exists);

        console.log('SUCCESS: Connection verified.');
    } catch (e) {
        console.error('DIAGNOSIS ERROR:');
        console.error('Code:', e.code);
        console.error('Message:', e.message);
        if (e.details) console.error('Details:', e.details);
        if (e.stack) console.error('Stack:', e.stack);
    }
}

diagnose();
