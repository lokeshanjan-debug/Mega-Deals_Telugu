// lib/userActivity.ts
// ─────────────────────────────────────────────
// Tracks user search queries & deal clicks
// ALL Firestore calls are wrapped in try/catch
// so they NEVER crash the app if DB is offline
// ─────────────────────────────────────────────
import {
  collection, addDoc, serverTimestamp,
  doc, updateDoc, increment, setDoc, getDoc,
} from 'firebase/firestore'
import { db, auth } from './firebase'

// ── Check if Firestore is reachable ─────────────────────
async function isFirestoreReady(): Promise<boolean> {
  try {
    // Quick connectivity test — read a tiny doc
    await getDoc(doc(db, '_ping', 'test'))
    return true
  } catch (e: any) {
    // offline, permission denied on _ping = DB exists but rules block it (that's fine)
    const code = e?.code
    if (code === 'permission-denied' || code === 'not-found') return true
    return false  // 'unavailable' or 'failed-precondition' = DB doesn't exist yet
  }
}

// ── Ensure user profile doc exists ───────────────────────
export async function ensureUserProfile(user: {
  uid: string
  displayName?: string | null
  email?: string | null
}) {
  if (!user?.uid) return
  try {
    const ref = doc(db, 'users', user.uid)
    const snap = await getDoc(ref)
    if (!snap.exists()) {
      await setDoc(ref, {
        name:              user.displayName || '',
        email:             user.email || '',
        joinDate:          serverTimestamp(),
        totalSavings:      0,
        totalDealsClicked: 0,
        totalSearches:     0,
      })
    }
  } catch (e: any) {
    // Firestore not set up yet — log warning, don't crash
    if (e?.code === 'unavailable' || e?.code === 'failed-precondition') {
      console.warn(
        '⚠️ Firestore is offline or not created yet.\n' +
        'Go to https://console.firebase.google.com → Firestore Database → Create database'
      )
    } else {
      console.warn('ensureUserProfile failed silently:', e?.code, e?.message)
    }
  }
}

// ── Log a search query ────────────────────────────────────
export async function logSearch(query: string) {
  const user = auth.currentUser
  if (!user || !query.trim()) return
  try {
    await addDoc(collection(db, 'users', user.uid, 'searchHistory'), {
      query:     query.trim(),
      timestamp: serverTimestamp(),
    })
    await updateDoc(doc(db, 'users', user.uid), {
      totalSearches: increment(1),
    })
  } catch (e: any) {
    console.warn('logSearch skipped (Firestore offline or not set up):', e?.code)
  }
}

// ── Log a deal click & add savings ───────────────────────
export async function logDealClick(deal: {
  id: string
  title: string
  titleTe?: string
  emoji?: string
  store: string
  category: string
  price: number
  originalPrice: number
  discountPercent?: number
  link: string
}) {
  const user = auth.currentUser
  if (!user) return
  const savings = Math.max(0, (deal.originalPrice || 0) - (deal.price || 0))
  try {
    await addDoc(collection(db, 'users', user.uid, 'clickHistory'), {
      dealId:          deal.id,
      title:           deal.title,
      titleTe:         deal.titleTe || '',
      emoji:           deal.emoji || '🛍️',
      store:           deal.store,
      category:        deal.category,
      price:           deal.price,
      originalPrice:   deal.originalPrice,
      discountPercent: deal.discountPercent || 0,
      savings,
      link:            deal.link,
      clickedAt:       serverTimestamp(),
    })
    await updateDoc(doc(db, 'users', user.uid), {
      totalSavings:      increment(savings),
      totalDealsClicked: increment(1),
    })
  } catch (e: any) {
    console.warn('logDealClick skipped (Firestore offline or not set up):', e?.code)
  }
}
