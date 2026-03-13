// lib/deals.ts
import { adminDb } from './firebase-admin'

export type Deal = {
  id: string
  title: string
  titleTe: string
  displayTitle: string
  category: string
  store: string
  price: number
  originalPrice: number
  discountPercent: number
  link: string
  emoji: string
  badge?: string
  active: boolean
  createdAt?: string  // ✅ Always a plain string — safe for Client Components
}

const DEALS_COLLECTION = 'deals'

export async function getDeals(lang: 'en' | 'te', limitCount = 20): Promise<Deal[]> {
  try {
    if (!adminDb) {
      console.warn('Firebase Admin not initialized. Returning empty deals.')
      return []
    }

    const snapshot = await adminDb
      .collection(DEALS_COLLECTION)
      .where('active', '==', true)
      .limit(limitCount)
      .get()

    return snapshot.docs.map(doc => {
      const data = doc.data()

      // ✅ Serialize createdAt — Firestore Timestamp → plain ISO string
      let createdAt: string | undefined
      if (data.createdAt?.toDate) {
        createdAt = data.createdAt.toDate().toISOString()
      } else if (data.createdAt instanceof Date) {
        createdAt = data.createdAt.toISOString()
      } else if (typeof data.createdAt === 'string') {
        createdAt = data.createdAt
      }

      return {
        id: doc.id,
        title: data.title ?? '',
        titleTe: data.titleTe ?? data.title ?? '',
        displayTitle: (lang === 'te' && data.titleTe) ? data.titleTe : (data.title ?? ''),
        category: data.category ?? '',
        store: data.store ?? '',
        price: data.price ?? 0,
        originalPrice: data.originalPrice ?? 0,
        discountPercent: data.discountPercent ?? 0,
        link: data.link ?? '',
        emoji: data.emoji ?? '🛍️',
        badge: data.badge,
        active: data.active ?? true,
        createdAt,
      } as Deal
    })
  } catch (error) {
    console.error('Error fetching deals:', error)
    return []
  }
}

export async function addDeal(deal: Omit<Deal, 'id' | 'displayTitle' | 'createdAt'> & { titleTe?: string }) {
  try {
    if (!adminDb) {
      throw new Error('Firebase Admin not initialized')
    }
    return await adminDb.collection(DEALS_COLLECTION).add({
      ...deal,
      createdAt: new Date(),
    })
  } catch (error) {
    console.error('Error adding deal:', error)
    throw error
  }
}
