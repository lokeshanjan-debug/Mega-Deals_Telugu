import Header from '@/components/Header'
import Hero from '@/components/Hero'
import SearchBar from '@/components/SearchBar'
import Categories from '@/components/Categories'
import DealsGrid from '@/components/DealsGrid'
import TelegramBanner from '@/components/TelegramBanner'
import Features from '@/components/Features'
import Footer from '@/components/Footer'
import ChatBot from '@/components/ChatBot'
import { Lang } from '@/lib/translations'
import { getDeals } from '@/lib/deals'
import { i18n } from '@/i18n-config'

export async function generateStaticParams() {
    return i18n.locales.map((locale) => ({ lang: locale }))
}

export const revalidate = 60 // ISR: Revalidate every 60 seconds (Limited in static export)

export default async function Page({ params: { lang } }: { params: { lang: Lang } }) {
    // Don't pass static deals — DealsGrid always fetches live from Firestore
    // This ensures new/deleted deals appear instantly without rebuilding

    return (
        <>
            <Header lang={lang} />
            <main>
                <Hero lang={lang} />
                <SearchBar lang={lang} />
                <div className="container">
                    <Categories lang={lang} />
                    <DealsGrid deals={[]} lang={lang} />
                </div>
                <TelegramBanner lang={lang} />
                <div className="container">
                    <Features lang={lang} />
                </div>
            </main>
            <Footer lang={lang} />
            <ChatBot lang={lang} />
        </>
    )
}
