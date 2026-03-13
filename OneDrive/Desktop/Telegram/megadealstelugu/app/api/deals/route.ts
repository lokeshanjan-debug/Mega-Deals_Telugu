// app/api/deals/route.ts
// ─────────────────────────────────────────────
// Deals API — fetch & add deals via Firestore
// ─────────────────────────────────────────────
import { NextRequest, NextResponse } from 'next/server'
import { adminDb } from '@/lib/firebase-admin'

// CORS headers helper
function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders() })
}

export async function GET(req: NextRequest) {
  try {
    if (!adminDb) {
      return NextResponse.json({ deals: [], count: 0 }, {
        headers: { ...corsHeaders(), 'Cache-Control': 'no-store' }
      })
    }

    const { searchParams } = new URL(req.url)
    const category = searchParams.get('category')
    const lang = searchParams.get('lang') || 'en'
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 50)

    let ref: FirebaseFirestore.Query = adminDb
      .collection('deals')
      .where('active', '==', true)
      .orderBy('createdAt', 'desc')
      .limit(limit)

    if (category && category !== 'all') {
      ref = adminDb.collection('deals')
        .where('active', '==', true)
        .where('category', '==', category)
        .orderBy('createdAt', 'desc')
        .limit(limit)
    }

    const snap = await ref.get()
    const deals = snap.docs.map(doc => {
      const data = doc.data()
      return {
        id: doc.id,
        ...data,
        displayTitle: (lang === 'te' && data.titleTe) ? data.titleTe : data.title,
        // Serialize timestamps for JSON
        createdAt: data.createdAt?.toDate?.()?.toISOString() || null,
      }
    })

    return NextResponse.json({ deals, count: deals.length }, {
      headers: { ...corsHeaders(), 'Cache-Control': 's-maxage=30, stale-while-revalidate=60' }
    })
  } catch (error: any) {
    console.error('Deals API GET error:', error)
    // Fallback to empty deals to prevent 500 error on frontend/preview if DB connection fails
    return NextResponse.json({ deals: [], count: 0 }, {
      headers: { ...corsHeaders(), 'Cache-Control': 'no-store' }
    })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()

    // Validate required fields
    const required = ['title', 'category', 'store', 'price', 'link', 'emoji']
    for (const field of required) {
      if (!body[field] && body[field] !== 0) {
        return NextResponse.json({ error: `Missing required field: ${field}` }, { status: 400 })
      }
    }

    // Calculate discount if missing
    let discountPercent = body.discountPercent || 0
    if (!discountPercent && body.price && body.originalPrice && body.originalPrice > body.price) {
      discountPercent = Math.round(((body.originalPrice - body.price) / body.originalPrice) * 100)
    }

    const deal = {
      title: String(body.title).trim(),
      titleTe: body.titleTe ? String(body.titleTe).trim() : '',
      category: body.category,
      store: body.store,
      price: Number(body.price),
      originalPrice: Number(body.originalPrice) || Number(body.price),
      discountPercent,
      link: String(body.link).trim(),
      emoji: body.emoji || '🛍️',
      badge: body.badge || 'HOT',
      active: true,
      createdAt: new Date(),
    }

    const ref = await adminDb.collection('deals').add(deal)

    return NextResponse.json({ id: ref.id, success: true }, { headers: corsHeaders() })
  } catch (error: any) {
    console.error('Deals API POST error:', error)
    return NextResponse.json(
      { error: 'Failed to add deal', details: error.message },
      { status: 500, headers: corsHeaders() }
    )
  }
}

// DELETE a deal
export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'Missing deal id' }, { status: 400 })

    await adminDb.collection('deals').doc(id).update({ active: false })
    return NextResponse.json({ success: true })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
