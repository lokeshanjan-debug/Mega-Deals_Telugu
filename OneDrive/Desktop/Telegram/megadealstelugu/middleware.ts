// middleware.ts
// NOTE: This middleware is intentionally disabled for static export (output: 'export').
// Locale detection/redirect is handled client-side in app/page.tsx instead.
// Keeping this file to avoid import errors, but the matcher ensures it never runs.

import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  return NextResponse.next()
}

// Empty matcher = middleware never runs (safe for static export)
export const config = {
  matcher: [],
}
