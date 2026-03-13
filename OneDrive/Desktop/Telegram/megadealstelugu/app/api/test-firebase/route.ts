import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';

export async function GET() {
    try {
        const testDoc = adminDb.collection('system_test').doc('connection_check');
        await testDoc.set({
            last_tested: new Date().toISOString(),
            status: 'success'
        });

        const doc = await testDoc.get();

        return NextResponse.json({
            success: true,
            message: 'Successfully connected to Firestore!',
            data: doc.data()
        });
    } catch (error: any) {
        console.error('Firebase connection error:', error);
        return NextResponse.json({
            success: false,
            error: error.message
        }, { status: 500 });
    }
}
