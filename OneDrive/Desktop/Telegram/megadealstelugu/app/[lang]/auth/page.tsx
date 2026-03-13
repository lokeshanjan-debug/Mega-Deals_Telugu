import AuthPage from '@/components/AuthPage'
import { Lang } from '@/lib/translations'
import { i18n } from '@/i18n-config'

export async function generateStaticParams() {
    return i18n.locales.map((locale) => ({ lang: locale }))
}

export default function LoginPage({ params: { lang } }: { params: { lang: Lang } }) {
    return <AuthPage lang={lang} />
}
