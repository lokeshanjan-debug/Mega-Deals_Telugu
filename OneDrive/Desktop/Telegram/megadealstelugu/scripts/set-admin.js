/**
 * set-admin.js
 * Run ONCE to grant your Firebase account the admin role in Firestore.
 * Usage: node scripts/set-admin.js
 */

const { initializeApp, cert } = require('firebase-admin/app')
const { getFirestore } = require('firebase-admin/firestore')
require('dotenv').config({ path: '.env.local' })

const app = initializeApp({
  credential: cert({
    projectId: process.env.FIREBASE_ADMIN_PROJECT_ID,
    clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, '\n'),
  }),
})

const db = getFirestore(app)

// ── CHANGE THIS to your admin Firebase Auth UID ──────────────────────
// Find it in Firebase Console → Authentication → Users → copy the UID
const ADMIN_UID = 'tEGh9en6syX2n01naMM0SwFf1Ou1'
const ADMIN_EMAIL = 'charanvignesh358@gmail.com'
// ─────────────────────────────────────────────────────────────────────

async function setAdmin() {
  if (ADMIN_UID === 'PASTE_YOUR_UID_HERE') {
    console.error('❌ Please edit set-admin.js and replace ADMIN_UID with your actual Firebase UID.')
    process.exit(1)
  }

  await db.collection('users').doc(ADMIN_UID).set({
    email: ADMIN_EMAIL,
    role: 'admin',
    updatedAt: new Date().toISOString(),
  }, { merge: true })

  console.log(`✅ Successfully granted admin role to UID: ${ADMIN_UID}`)
  process.exit(0)
}

setAdmin().catch(err => {
  console.error('❌ Error:', err.message)
  process.exit(1)
})
