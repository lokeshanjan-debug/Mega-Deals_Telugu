'use client'

import { useState, useEffect } from 'react'
import { auth } from '@/lib/firebase'
import {
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    GoogleAuthProvider,
    signInWithPopup,
    signInWithRedirect,
    getRedirectResult,
    onAuthStateChanged,
    sendPasswordResetEmail,
    updateProfile,
} from 'firebase/auth'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Lang } from '@/lib/translations'
import { ensureUserProfile } from '@/lib/userActivity'

type Mode = 'login' | 'signup' | 'reset'

export default function AuthPage({ lang }: { lang: Lang }) {
    const router = useRouter()
    const [mode, setMode] = useState<Mode>('login')
    const [name, setName] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')
    const [loading, setLoading] = useState(false)
    const [googleLoading, setGoogleLoading] = useState(false)
    const [showPassword, setShowPassword] = useState(false)

    const googleProvider = new GoogleAuthProvider()
    googleProvider.setCustomParameters({
        prompt: 'select_account',
        login_hint: email || '',
    })
    googleProvider.addScope('email')
    googleProvider.addScope('profile')

    // Check if user is already logged in on mount + handle redirect result
    useEffect(() => {
        let redirectHandled = false

        // Handle Google redirect result FIRST
        getRedirectResult(auth)
            .then(async (result) => {
                if (result?.user) {
                    redirectHandled = true
                    try { await ensureUserProfile(result.user) } catch { /* non-critical */ }
                    router.push(`/${lang}`)
                }
            })
            .catch((err) => {
                if (err?.code && err.code !== 'auth/no-auth-event') {
                    setError(getAuthErrorMessage(err.code, err.message))
                }
                setGoogleLoading(false)
            })

        // Also handle already-logged-in users
        const unsub = onAuthStateChanged(auth, (u) => {
            if (u && !redirectHandled) router.push(`/${lang}`)
        })
        return () => unsub()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    function getAuthErrorMessage(code: string, fallback: string): string {
        switch (code) {
            case 'auth/popup-closed-by-user':
                return 'Google sign-in was cancelled. Please try again.'
            case 'auth/popup-blocked':
                return 'Popup was blocked by your browser. Trying redirect method...'
            case 'auth/cancelled-popup-request':
                return 'Another sign-in is in progress. Please wait.'
            case 'auth/account-exists-with-different-credential':
                return 'An account already exists with this email. Please login with email/password.'
            case 'auth/unauthorized-domain':
                return '⚠️ This domain is not authorized in Firebase Console. Go to Firebase → Authentication → Settings → Authorized Domains and add "localhost".'
            case 'auth/operation-not-allowed':
                return '⚠️ Google sign-in is not enabled. Go to Firebase Console → Authentication → Sign-in Methods and enable Google.'
            case 'auth/user-not-found':
                return 'No account found with this email.'
            case 'auth/wrong-password':
            case 'auth/invalid-credential':
                return 'Wrong email or password. Please try again.'
            case 'auth/email-already-in-use':
                return 'Email already registered. Please login instead.'
            case 'auth/invalid-email':
                return 'Invalid email address.'
            case 'auth/weak-password':
                return 'Password must be at least 6 characters.'
            case 'auth/too-many-requests':
                return 'Too many attempts. Please wait a few minutes and try again.'
            case 'auth/network-request-failed':
                return 'Network error. Please check your internet connection.'
            case 'auth/configuration-not-found':
                return '⚠️ Firebase Auth not configured. Enable Email/Password in Firebase Console → Authentication → Sign-in Methods.'
            default:
                return fallback || 'Something went wrong. Please try again.'
        }
    }

    const handleGoogleLogin = async () => {
        setError('')
        setGoogleLoading(true)

        try {
            const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
            const isSmallScreen = window.innerWidth < 768

            if (isMobile || isSmallScreen) {
                console.log('[AuthPage] Mobile/Small screen detected, using redirect flow.')
                await signInWithRedirect(auth, googleProvider)
                // Redirection happens here, the rest of the code won't run
            } else {
                console.log('[AuthPage] Desktop detected, using popup flow.')
                const gcred = await signInWithPopup(auth, googleProvider)
                console.log('[AuthPage] Popup success, user:', gcred.user.uid)
                try { await ensureUserProfile(gcred.user) } catch (e) { console.warn('[AuthPage] Profile sync failed:', e) }
                router.push(`/${lang}`)
            }
        } catch (err: any) {
            console.error('[AuthPage] Google Login Error:', err)
            if (err.code === 'auth/popup-blocked') {
                setError(getAuthErrorMessage(err.code, err.message))
                console.log('[AuthPage] Popup blocked, falling back to redirect...')
                signInWithRedirect(auth, googleProvider)
            } else if (err.code === 'auth/popup-closed-by-user' || err.code === 'auth/cancelled-popup-request') {
                setError('')
                setGoogleLoading(false)
            } else {
                setError(getAuthErrorMessage(err.code, err.message))
                setGoogleLoading(false)
            }
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setError('')
        setSuccess('')
        setLoading(true)

        try {
            if (mode === 'login') {
                const cred0 = await signInWithEmailAndPassword(auth, email, password)
                ensureUserProfile(cred0.user) // fire-and-forget
                router.push(`/${lang}`)
            } else if (mode === 'signup') {
                if (password !== confirmPassword) {
                    setError('Passwords do not match.')
                    setLoading(false)
                    return
                }
                if (password.length < 6) {
                    setError('Password must be at least 6 characters.')
                    setLoading(false)
                    return
                }
                const cred = await createUserWithEmailAndPassword(auth, email, password)
                if (name) await updateProfile(cred.user, { displayName: name })
                ensureUserProfile({ ...cred.user, displayName: name || cred.user.displayName }) // fire-and-forget
                router.push(`/${lang}`)
            } else if (mode === 'reset') {
                await sendPasswordResetEmail(auth, email)
                setSuccess('Password reset email sent! Check your inbox.')
            }
        } catch (err: any) {
            setError(getAuthErrorMessage(err.code, err.message))
        } finally {
            setLoading(false)
        }
    }

    return (
        <div style={{
            minHeight: '100vh',
            background: 'var(--darker)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            position: 'relative',
            overflow: 'hidden',
        }}>
            {/* Background glow */}
            <div style={{
                position: 'absolute', inset: 0, pointerEvents: 'none',
                background: `
                    radial-gradient(ellipse 60% 50% at 20% 50%, rgba(255,107,0,0.08) 0%, transparent 60%),
                    radial-gradient(ellipse 50% 60% at 80% 30%, rgba(0,137,123,0.07) 0%, transparent 60%)
                `,
            }} />

            <div style={{ width: '100%', maxWidth: 460, position: 'relative' }}>

                {/* Logo */}
                <div style={{ textAlign: 'center', marginBottom: 32 }}>
                    <Link href={`/${lang}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                        <div style={{
                            width: 48, height: 48, borderRadius: 12,
                            background: 'linear-gradient(135deg, #FF6B00, #C0392B)',
                            display: 'grid', placeItems: 'center',
                            fontSize: 24, fontWeight: 800, color: 'white',
                        }}>M</div>
                        <div style={{ textAlign: 'left' }}>
                            <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-primary)' }}>MegaDealsTelugu</div>
                            <div style={{ fontSize: 13, fontFamily: 'Tiro Telugu, serif', color: '#FF6B00' }}>మెగా డీల్స్</div>
                        </div>
                    </Link>
                </div>

                {/* Card */}
                <div style={{
                    background: '#161616',
                    border: '1px solid #2a2a2a',
                    borderRadius: 24,
                    padding: '36px 32px',
                    boxShadow: '0 24px 80px rgba(0,0,0,0.5)',
                }}>
                    {/* Tabs */}
                    {mode !== 'reset' && (
                        <div style={{
                            display: 'flex',
                            background: '#0f0f0f',
                            borderRadius: 12,
                            padding: 4,
                            marginBottom: 28,
                            border: '1px solid #1e1e1e',
                        }}>
                            {(['login', 'signup'] as Mode[]).map(m => (
                                <button key={m} onClick={() => { setMode(m); setError(''); setSuccess('') }} style={{
                                    flex: 1,
                                    background: mode === m ? 'linear-gradient(135deg, #FF6B00, #C0392B)' : 'none',
                                    border: 'none',
                                    color: mode === m ? 'white' : 'var(--text-muted)',
                                    fontFamily: 'Sora, sans-serif',
                                    fontSize: 14, fontWeight: 700,
                                    padding: '10px',
                                    borderRadius: 9,
                                    cursor: 'pointer',
                                    transition: 'all 0.2s',
                                }}>
                                    {m === 'login'
                                        ? (lang === 'te' ? '🔑 లాగిన్' : '🔑 Login')
                                        : (lang === 'te' ? '✨ నమోదు' : '✨ Sign Up')}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Title */}
                    <h1 style={{ fontSize: 22, fontWeight: 800, marginBottom: 4 }}>
                        {mode === 'login' && (lang === 'te' ? 'స్వాగతం! 👋' : 'Welcome back! 👋')}
                        {mode === 'signup' && (lang === 'te' ? 'అకౌంట్ తయారు చేయండి ✨' : 'Create your account ✨')}
                        {mode === 'reset' && '🔐 Reset Password'}
                    </h1>
                    <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 24 }}>
                        {mode === 'login' && (lang === 'te' ? 'డీల్స్ అలర్ట్లు పొందండి' : 'Get deal alerts & save more')}
                        {mode === 'signup' && (lang === 'te' ? 'ఉచితంగా చేరండి, మిలియన్లు ఆదా చేయండి' : 'Join free and start saving today')}
                        {mode === 'reset' && 'Enter your email to receive a reset link'}
                    </p>

                    {/* Error */}
                    {error && (
                        <div style={{
                            background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
                            color: '#f87171', borderRadius: 10, padding: '12px 14px',
                            fontSize: 13, marginBottom: 20, lineHeight: 1.5,
                        }}>⚠️ {error}</div>
                    )}
                    {success && (
                        <div style={{
                            background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)',
                            color: '#4ade80', borderRadius: 10, padding: '12px 14px',
                            fontSize: 13, marginBottom: 20,
                        }}>✅ {success}</div>
                    )}

                    {/* Google Sign In */}
                    {mode !== 'reset' && (
                        <>
                            <button onClick={handleGoogleLogin} disabled={googleLoading || loading} style={{
                                width: '100%',
                                background: googleLoading ? '#111' : '#1e1e1e',
                                border: '1px solid #2a2a2a',
                                color: 'var(--text-primary)',
                                borderRadius: 12,
                                padding: '13px',
                                fontFamily: 'Sora, sans-serif',
                                fontSize: 14, fontWeight: 600,
                                cursor: (googleLoading || loading) ? 'not-allowed' : 'pointer',
                                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
                                marginBottom: 20,
                                transition: 'all 0.2s',
                                opacity: googleLoading ? 0.7 : 1,
                            }}>
                                <svg width="18" height="18" viewBox="0 0 48 48">
                                    <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z" />
                                    <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z" />
                                    <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z" />
                                    <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z" />
                                </svg>
                                {googleLoading ? '⏳ Signing in...' : (lang === 'te' ? 'Google తో కొనసాగించండి' : 'Continue with Google')}
                            </button>

                            {/* Firebase setup tip (shown only when error mentions unauthorized/not enabled) */}
                            {error.includes('Firebase Console') && (
                                <div style={{
                                    background: 'rgba(245,197,24,0.08)', border: '1px solid rgba(245,197,24,0.2)',
                                    borderRadius: 10, padding: '12px 14px', marginBottom: 16, fontSize: 12,
                                    color: '#F5C518', lineHeight: 1.6,
                                }}>
                                    📋 <strong>How to fix:</strong><br />
                                    1. Go to <a href="https://console.firebase.google.com" target="_blank" rel="noopener noreferrer" style={{ color: '#F5C518' }}>console.firebase.google.com</a><br />
                                    2. Select project <strong>telegram-6d3f0</strong><br />
                                    3. Authentication → Sign-in method → Enable Google<br />
                                    4. Authentication → Settings → Authorized domains → Add <strong>localhost</strong>
                                </div>
                            )}

                            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
                                <div style={{ flex: 1, height: 1, background: '#2a2a2a' }} />
                                <span style={{ fontSize: 12, color: '#555', fontWeight: 600 }}>OR</span>
                                <div style={{ flex: 1, height: 1, background: '#2a2a2a' }} />
                            </div>
                        </>
                    )}

                    {/* Form */}
                    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

                        {mode === 'signup' && (
                            <div>
                                <label style={labelStyle}>
                                    {lang === 'te' ? 'పేరు' : 'Full Name'}
                                </label>
                                <input
                                    type="text"
                                    value={name}
                                    onChange={e => setName(e.target.value)}
                                    placeholder={lang === 'te' ? 'మీ పేరు' : 'Your name'}
                                    style={inputStyle}
                                />
                            </div>
                        )}

                        <div>
                            <label style={labelStyle}>
                                {lang === 'te' ? 'ఇమెయిల్' : 'Email'}
                            </label>
                            <input
                                type="email"
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                                placeholder="you@example.com"
                                required
                                style={inputStyle}
                            />
                        </div>

                        {mode !== 'reset' && (
                            <div>
                                <label style={labelStyle}>
                                    {lang === 'te' ? 'పాస్‌వర్డ్' : 'Password'}
                                </label>
                                <div style={{ position: 'relative' }}>
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        value={password}
                                        onChange={e => setPassword(e.target.value)}
                                        placeholder="••••••••"
                                        required
                                        style={{ ...inputStyle, paddingRight: 44 }}
                                    />
                                    <button type="button" onClick={() => setShowPassword(!showPassword)} style={{
                                        position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)',
                                        background: 'none', border: 'none', cursor: 'pointer',
                                        fontSize: 16, color: 'var(--text-muted)',
                                    }}>
                                        {showPassword ? '🙈' : '👁'}
                                    </button>
                                </div>
                            </div>
                        )}

                        {mode === 'signup' && (
                            <div>
                                <label style={labelStyle}>
                                    {lang === 'te' ? 'పాస్‌వర్డ్ నిర్ధారించండి' : 'Confirm Password'}
                                </label>
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    value={confirmPassword}
                                    onChange={e => setConfirmPassword(e.target.value)}
                                    placeholder="••••••••"
                                    required
                                    style={inputStyle}
                                />
                            </div>
                        )}

                        {mode === 'login' && (
                            <div style={{ textAlign: 'right', marginTop: -6 }}>
                                <button type="button" onClick={() => { setMode('reset'); setError(''); setSuccess('') }} style={{
                                    background: 'none', border: 'none', color: 'var(--saffron)',
                                    fontSize: 12, fontWeight: 600, cursor: 'pointer',
                                    fontFamily: 'Sora, sans-serif',
                                }}>
                                    {lang === 'te' ? 'పాస్‌వర్డ్ మర్చిపోయారా?' : 'Forgot password?'}
                                </button>
                            </div>
                        )}

                        <button type="submit" disabled={loading} style={{
                            width: '100%',
                            background: loading ? '#333' : 'linear-gradient(135deg, #FF6B00, #C0392B)',
                            border: 'none', color: 'white', borderRadius: 12, padding: '14px',
                            fontFamily: 'Sora, sans-serif', fontSize: 15, fontWeight: 700,
                            cursor: loading ? 'not-allowed' : 'pointer', marginTop: 4, transition: 'all 0.2s',
                        }}>
                            {loading ? '⏳ Please wait...' : (
                                mode === 'login' ? (lang === 'te' ? '🔑 లాగిన్ చేయండి' : '🔑 Login') :
                                    mode === 'signup' ? (lang === 'te' ? '✨ అకౌంట్ తయారు చేయండి' : '✨ Create Account') :
                                        '📧 Send Reset Link'
                            )}
                        </button>

                        {mode === 'reset' && (
                            <button type="button" onClick={() => { setMode('login'); setError(''); setSuccess('') }} style={{
                                background: 'none', border: 'none', color: 'var(--text-muted)',
                                fontSize: 13, cursor: 'pointer', fontFamily: 'Sora, sans-serif',
                                textAlign: 'center',
                            }}>
                                ← {lang === 'te' ? 'లాగిన్ కి తిరిగి వెళ్ళండి' : 'Back to Login'}
                            </button>
                        )}
                    </form>
                </div>

                {/* Benefits */}
                <div style={{ display: 'flex', justifyContent: 'center', gap: 24, marginTop: 24, flexWrap: 'wrap' }}>
                    {['🔔 Instant Alerts', '💰 Exclusive Deals', '✈ Telegram Access'].map(b => (
                        <span key={b} style={{ fontSize: 12, color: '#555', fontWeight: 600 }}>{b}</span>
                    ))}
                </div>
            </div>
        </div>
    )
}

const labelStyle: React.CSSProperties = {
    fontSize: 12, fontWeight: 700, color: 'var(--text-muted)',
    display: 'block', marginBottom: 6,
    textTransform: 'uppercase', letterSpacing: '0.06em',
}

const inputStyle: React.CSSProperties = {
    width: '100%',
    background: '#0f0f0f',
    border: '1px solid #2a2a2a',
    borderRadius: 10,
    color: 'var(--text-primary)',
    fontFamily: 'Sora, sans-serif',
    fontSize: 14,
    padding: '12px 14px',
    outline: 'none',
    transition: 'border-color 0.2s',
}
