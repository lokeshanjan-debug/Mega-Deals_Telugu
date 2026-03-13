// lib/firebase.ts
// ─────────────────────────────────────────────
// Firebase CLIENT-SIDE config (browser only)
// ─────────────────────────────────────────────
import { initializeApp, getApps, getApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore'

// NOTE: For static export (output: 'export'), NEXT_PUBLIC_ env vars must be
// available at build time. These are hardcoded here as a reliable fallback.
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? 'AIzaSyBMrdNvTjeW6XleGklgLfXcHwonLFMRUcs',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? 'telegram-6d3f0.firebaseapp.com',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? 'telegram-6d3f0',
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ?? 'telegram-6d3f0.firebasestorage.app',
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? '290879060571',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? '1:290879060571:web:33fcf91599b635acf8dd7e',
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID ?? 'G-MR1LGD7LX8',
}

// Prevent duplicate init during Next.js hot reload
const app = getApps().length ? getApp() : initializeApp(firebaseConfig)

export const auth = getAuth(app)

// Use persistent cache so deals load instantly on repeat visits
// and work correctly across all browsers including Edge
export const db = getApps().length > 1
  ? getFirestore(app)
  : (() => {
      try {
        return initializeFirestore(app, {
          localCache: persistentLocalCache({
            tabManager: persistentMultipleTabManager()
          })
        })
      } catch {
        return getFirestore(app)
      }
    })()

// Optional: lazy analytics (browser only, non-blocking)
export const initAnalytics = async () => {
  if (typeof window === 'undefined') return null
  try {
    const { getAnalytics, isSupported } = await import('firebase/analytics')
    if (await isSupported()) return getAnalytics(app)
  } catch { /* ignore */ }
  return null
}

export default app
