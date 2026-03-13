// scripts/test-firebase.ts
import { adminDb } from '../lib/firebase-admin';
import * as dotenv from 'dotenv';
import path from 'path';

// Load environment variables from .env.local
dotenv.config({ path: path.resolve(__dirname, '../.env.local') });

async function testConnection() {
    console.log('Testing Firebase Admin connection...');
    try {
        const testDoc = adminDb.collection('system_test').doc('connection_check');
        await testDoc.set({
            last_tested: new Date().toISOString(),
            status: 'success'
        });

        const doc = await testDoc.get();
        if (doc.exists) {
            console.log('Successfully connected to Firestore!');
            console.log('Document data:', doc.data());
        } else {
            console.log('Firestore connected, but document was not found.');
        }
    } catch (error) {
        console.error('Error connecting to Firebase:', error);
    }
}

testConnection();
