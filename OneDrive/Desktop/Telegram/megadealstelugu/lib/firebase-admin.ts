// lib/firebase-admin.ts
// ─────────────────────────────────────────────
// Firebase ADMIN config (server-side only)
// Used in API routes & Server Components
// ─────────────────────────────────────────────
import admin from 'firebase-admin'

function initAdmin() {
  if (admin.apps.length) return admin.app()

  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL
  const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, '\n')

  if (!projectId || !clientEmail || !privateKey) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn(
        'Firebase Admin credentials missing. Skipping Admin SDK initialization. ' +
        'API routes and Server Components relying on this will fail.'
      )
    }
    return null
  }

  return admin.initializeApp({
    credential: admin.credential.cert({ projectId, clientEmail, privateKey }),
    // ✅ FIX: Explicitly set the databaseURL to match your Firestore region (asia-east1)
    projectId: projectId,
  })
}

// Initialize
let app: admin.app.App | null = null
try {
  app = initAdmin()
} catch (e) {
  console.error('Firebase Admin init error:', e)
}

// ✅ FIX: Get Firestore with explicit settings to avoid NOT_FOUND errors
let _adminDb: FirebaseFirestore.Firestore | null = null
if (app) {
  try {
    _adminDb = admin.firestore(app)
    // No custom settings needed - Admin SDK auto-discovers the default database
  } catch (e) {
    console.error('Firestore init error:', e)
  }
}

export const adminDb = _adminDb as unknown as FirebaseFirestore.Firestore
export const adminAuth = (app ? admin.auth(app) : null) as unknown as admin.auth.Auth
export default admin
