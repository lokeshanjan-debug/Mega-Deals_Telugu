import type { Metadata } from 'next'
import '../../styles/globals.css'
import { i18n } from '../../i18n-config'
import type { Lang } from '@/lib/translations'
import TelegramFloatingBtn from '@/components/TelegramFloatingBtn'

export async function generateStaticParams() {
    return i18n.locales.map((locale) => ({ lang: locale }))
}

export async function generateMetadata({ params }: { params: { lang: Lang } }): Promise<Metadata> {
    return {
        title: 'Mega Deals Telugu – Best Deals & Offers',
        description: 'Telugu లో అత్యుత్తమ డీల్స్, ఆఫర్లు మరియు కూపన్లు. Best deals and discount coupons in Telugu on mobiles, electronics, fashion & more.',
        openGraph: {
            title: 'Mega Deals Telugu – Best Deals & Offers',
            description: 'Telugu లో అత్యుత్తమ డీల్స్, ఆఫర్లు మరియు కూపన్లు.',
            images: [{ url: '/logo.png', width: 1080, height: 885, alt: 'MegaDealsTelugu' }],
            siteName: 'MegaDealsTelugu',
        },
        alternates: {
            canonical: 'https://megadealstelugu.web.app',
            languages: {
                'en': 'https://megadealstelugu.web.app/en',
                'te': 'https://megadealstelugu.web.app/te',
            },
        },
    }
}

export default function RootLayout({
    children,
    params,
}: {
    children: React.ReactNode
    params: { lang: Lang }
}) {
    return (
        <html lang={params.lang}>
            <head>
                {/* ── Viewport — CRITICAL for mobile ── */}
                <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=5" />

                {/* ── Favicon — explicit tags (more reliable than Next.js icons API in static export) ── */}
                <link rel="icon" type="image/png" sizes="32x32" href="/logo.png" />
                <link rel="icon" type="image/png" sizes="16x16" href="/logo.png" />
                <link rel="apple-touch-icon" sizes="180x180" href="/logo.png" />
                <link rel="shortcut icon" href="/logo.png" type="image/png" />

                {/* ── Theme color for mobile browser chrome ── */}
                <meta name="theme-color" content="#070707" />
                <meta name="msapplication-TileColor" content="#070707" />

                {/* ── Mobile web app ── */}
                <meta name="mobile-web-app-capable" content="yes" />
                <meta name="apple-mobile-web-app-capable" content="yes" />
                <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
                <meta name="apple-mobile-web-app-title" content="MegaDeals Telugu" />

                {/* ── Fix Edge lazy-load intervention that delays Firestore ── */}
                <meta name="lazyload" content="off" />
                <style dangerouslySetInnerHTML={{ __html: `
                  img { loading: eager !important; }
                  * { content-visibility: visible !important; }
                ` }} />
            </head>
            <body>
                {children}
                <TelegramFloatingBtn lang={params.lang} />
            </body>
        </html>
    )
}
