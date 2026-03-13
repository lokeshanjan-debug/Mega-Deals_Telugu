// lib/security.ts
// ─────────────────────────────────────────────
// Input validation, sanitization, and rate
// limiting utilities for MegaDealsTelugu
// ─────────────────────────────────────────────

// ── Input Sanitization ────────────────────────────────────────

/**
 * Strip HTML tags and dangerous characters from a string.
 * Prevents XSS when values are later rendered to the DOM.
 */
export function sanitizeString(input: unknown, maxLength = 1000): string {
  if (typeof input !== 'string') return ''
  return input
    .slice(0, maxLength)
    .replace(/[<>"'`]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#x27;', '`': '&#x60;' }[c] ?? c))
    .trim()
}

/**
 * Validate and sanitize a search query string.
 * Allows only alphanumerics, spaces, hyphens, dots.
 */
export function sanitizeSearchQuery(input: unknown, maxLength = 200): string {
  if (typeof input !== 'string') return ''
  return input
    .slice(0, maxLength)
    .replace(/[^a-zA-Z0-9\u0C00-\u0C7F\s\-.,]/g, '') // Allow Telugu Unicode range
    .trim()
}

/**
 * Validate an email address format.
 */
export function isValidEmail(email: unknown): boolean {
  if (typeof email !== 'string') return false
  return /^[^\s@]{1,64}@[^\s@]{1,253}\.[^\s@]{2,}$/.test(email.trim())
}

/**
 * Validate a positive numeric price value.
 */
export function isValidPrice(price: unknown): boolean {
  return typeof price === 'number' && isFinite(price) && price >= 0 && price < 10_000_000
}

/**
 * Validate a URL — only allow https:// links to known safe domains.
 * Add more domains as needed.
 */
const ALLOWED_URL_DOMAINS = [
  'amazon.in', 'amazon.com',
  'flipkart.com',
  'myntra.com',
  'ajio.com',
  'meesho.com',
  'snapdeal.com',
  'tatacliq.com',
  'nykaa.com',
  'jiomart.com',
]

export function isValidDealUrl(url: unknown): boolean {
  if (typeof url !== 'string') return false
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'https:') return false
    const hostname = parsed.hostname.replace(/^www\./, '')
    return ALLOWED_URL_DOMAINS.some((d) => hostname === d || hostname.endsWith('.' + d))
  } catch {
    return false
  }
}

// ── Rate Limiting (in-memory, per-server — use Redis for multi-instance) ──

const rateLimitStore = new Map<string, { count: number; resetAt: number }>()

/**
 * Simple in-memory rate limiter.
 * Returns true if the request should be ALLOWED, false if rate-limited.
 * @param key       Unique key, e.g. IP address or user UID
 * @param limit     Max requests per window
 * @param windowMs  Window duration in milliseconds
 */
export function rateLimit(key: string, limit = 30, windowMs = 60_000): boolean {
  const now = Date.now()
  const entry = rateLimitStore.get(key)

  if (!entry || now > entry.resetAt) {
    rateLimitStore.set(key, { count: 1, resetAt: now + windowMs })
    return true
  }

  if (entry.count >= limit) return false

  entry.count++
  return true
}

// ── CSRF Token Helpers ────────────────────────────────────────

/**
 * Generate a random CSRF token (for use in forms).
 */
export function generateCsrfToken(): string {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint8Array(32)
    crypto.getRandomValues(arr)
    return Array.from(arr).map((b) => b.toString(16).padStart(2, '0')).join('')
  }
  // Fallback (Node.js)
  return require('crypto').randomBytes(32).toString('hex')
}

// ── API Response Helpers ─────────────────────────────────────

export function apiError(message: string, status = 400) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    },
  })
}

export function apiSuccess(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    },
  })
}
