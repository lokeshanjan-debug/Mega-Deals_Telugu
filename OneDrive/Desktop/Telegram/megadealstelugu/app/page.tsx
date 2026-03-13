'use client'
// app/page.tsx
// Handles locale redirect client-side (middleware disabled for static export)
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function RootPage() {
  const router = useRouter()

  useEffect(() => {
    // Detect browser language
    const lang = navigator.language?.startsWith('te') ? 'te' : 'en'
    router.replace(`/${lang}`)
  }, [router])

  return null
}
