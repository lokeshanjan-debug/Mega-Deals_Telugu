'use client'
// components/Header.tsx
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import { auth } from '@/lib/firebase'
import { onAuthStateChanged, signOut, User } from 'firebase/auth'
import { t, Lang } from '@/lib/translations'

export default function Header({ lang }: { lang: Lang }) {
  const router = useRouter()
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)
  const [user, setUser] = useState<User | null>(null)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u)
      if (u) {
        import('@/lib/userActivity')
          .then(m => m.ensureUserProfile(u))
          .catch(() => {})
      }
    })
    return () => unsub()
  }, [])

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 10)
    window.addEventListener('scroll', handler, { passive: true })
    return () => window.removeEventListener('scroll', handler)
  }, [])

  // Close menu on route change
  useEffect(() => { setMenuOpen(false) }, [pathname])

  // Prevent body scroll when menu open
  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [menuOpen])

  function switchLang(newLang: Lang) {
    const newPath = pathname.replace(/^\/(en|te)/, `/${newLang}`)
    router.push(newPath)
  }

  const handleLogout = async () => {
    await signOut(auth)
    setMenuOpen(false)
    router.push(`/${lang}`)
  }

  const navLinks = [
    { href: `/${lang}#deals`, label: lang === 'te' ? '🔥 డీల్స్' : '🔥 Deals' },
    { href: `/${lang}#categories`, label: lang === 'te' ? '📦 వర్గాలు' : '📦 Categories' },
    { href: `/${lang}#features`, label: lang === 'te' ? 'ℹ గురించి' : 'ℹ About' },
  ]

  const mobileExtra = user
    ? [
        { href: `/${lang}/profile`, label: '👤 ' + (lang === 'te' ? 'నా ప్రొఫైల్' : 'My Profile') },
        { href: '/admin', label: '⚙ Admin Panel' },
      ]
    : [
        { href: `/${lang}/auth`, label: '👤 ' + (lang === 'te' ? 'లాగిన్ / సైన్‌అప్' : 'Login / Sign Up') },
      ]

  return (
    <>
      <header
        className="header-root"
        style={{
          background: scrolled ? 'rgba(7,7,7,0.97)' : 'rgba(7,7,7,0.92)',
          borderBottomColor: scrolled ? '#2a2a2a' : '#1a1a1a',
        }}
      >
        <div className="header-inner">

          {/* ── Logo ── */}
          <Link href={`/${lang}`} className="header-logo">
            <img
              src="/logo.png"
              alt="MegaDealsTelugu Logo"
              loading="lazy"
              onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none' }}
            />
            <div className="header-logo-text">
              <div className="header-logo-name">MegaDealsTelugu</div>
              <div className="header-logo-sub">మెగా డీల్స్</div>
            </div>
          </Link>

          {/* ── Desktop Nav ── */}
          <nav className="header-nav">
            {navLinks.map(link => (
              <Link key={link.href} href={link.href}>{link.label}</Link>
            ))}
          </nav>

          {/* ── Right Side ── */}
          <div className="header-right">

            {/* Language Toggle */}
            <div className="lang-toggle">
              {(['en', 'te'] as Lang[]).map(l => (
                <button
                  key={l}
                  onClick={() => switchLang(l)}
                  className={lang === l ? 'active' : ''}
                >
                  {l === 'en' ? 'EN' : 'తె'}
                </button>
              ))}
            </div>

            {/* Auth — desktop */}
            {user ? (
              <>
                <Link href={`/${lang}/profile`} className="header-login-btn">
                  👤 <span>{lang === 'te' ? 'ప్రొఫైల్' : 'Profile'}</span>
                </Link>
                <button
                  onClick={handleLogout}
                  style={{
                    background: 'none', border: '1px solid #2a2a2a',
                    color: 'var(--text-muted)', fontSize: 12, fontWeight: 600,
                    padding: '7px 12px', borderRadius: 9, cursor: 'pointer',
                  }}
                >
                  {lang === 'te' ? 'లాగ్‌అవుట్' : 'Logout'}
                </button>
              </>
            ) : (
              <Link href={`/${lang}/auth`} className="header-login-btn">
                👤 <span>{lang === 'te' ? 'లాగిన్' : 'Login'}</span>
              </Link>
            )}

            {/* Telegram — desktop only (hidden via CSS on mobile) */}
            <a
              href="https://t.me/megadealstelugu"
              target="_blank"
              rel="noopener noreferrer"
              className="header-tg-btn"
            >
              ✈ {t(lang, 'joinTelegram')}
            </a>

            {/* Hamburger — mobile only */}
            <button
              className="hamburger"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
            >
              {menuOpen ? '✕' : '☰'}
            </button>
          </div>
        </div>
      </header>

      {/* ── Mobile Drawer ── */}
      {menuOpen && (
        <div className="mobile-drawer" role="navigation">
          {/* Nav links */}
          {navLinks.map(link => (
            <a key={link.href} href={link.href} onClick={() => setMenuOpen(false)}>
              {link.label}
            </a>
          ))}

          {/* Auth links */}
          {mobileExtra.map(link => (
            <a key={link.href} href={link.href} onClick={() => setMenuOpen(false)}>
              {link.label}
            </a>
          ))}

          {/* Logout */}
          {user && (
            <button className="logout-btn" onClick={handleLogout}>
              🚪 {lang === 'te' ? 'లాగ్‌అవుట్' : 'Logout'}
            </button>
          )}

          {/* Telegram CTA */}
          <a
            href="https://t.me/megadealstelugu"
            target="_blank"
            rel="noopener noreferrer"
            className="tg-link"
            onClick={() => setMenuOpen(false)}
          >
            ✈ Join @MegaDealsTelugu
          </a>
        </div>
      )}
    </>
  )
}
