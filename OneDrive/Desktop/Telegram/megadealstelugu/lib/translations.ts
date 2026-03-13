// lib/translations.ts
// ─────────────────────────────────────────────
// All UI text in English + Telugu
// ─────────────────────────────────────────────

export type Lang = 'en' | 'te'

const translations = {
  en: {
    siteTagline: "Best Deals & Offers",
    heroTitle: "Best Deals & Offers in Telugu",
    heroSubtitle: "Save big on mobiles, electronics, fashion & more — curated daily for Telugu shoppers.",
    searchPlaceholder: "Search deals in Telugu or English...",
    searchBtn: "Search",
    todaysDeals: "Today's Hot Deals",
    categories: "Shop by Category",
    joinTelegram: "Join @MegaDealsTelugu",
    joinBannerTitle: "Get Instant Deal Alerts on Telegram",
    joinBannerDesc: "12,000+ Telugu shoppers already saving big. Join free!",
    getDeal: "Get Deal →",
    whyUs: "Why MegaDealsTelugu?",
    seeAll: "View All →",
    chatGreet: "Hi! I'm DealBot 🤖 Ask me for the best deals!",
    chatPlaceholder: "Ask about any deal...",
  },
  te: {
    siteTagline: "అత్యుత్తమ డీల్స్ & ఆఫర్లు",
    heroTitle: "తెలుగులో అత్యుత్తమ డీల్స్ & ఆఫర్లు",
    heroSubtitle: "మొబైల్స్, ఎలక్ట్రానిక్స్, ఫ్యాషన్ మరియు మరెన్నో — తెలుగు షాపర్లకు ప్రతిరోజూ క్యూరేట్ చేయబడింది.",
    searchPlaceholder: "తెలుగు లేదా ఇంగ్లీష్ లో డీల్స్ వెతకండి...",
    searchBtn: "వెతకండి",
    todaysDeals: "నేటి అత్యుత్తమ ఆఫర్లు 🔥",
    categories: "వర్గం ద్వారా షాపింగ్",
    joinTelegram: "@MegaDealsTelugu చేరండి",
    joinBannerTitle: "టెలిగ్రామ్‌లో తక్షణ డీల్ అలర్ట్‌లు పొందండి",
    joinBannerDesc: "12,000+ తెలుగు షాపర్లు ఇప్పటికే ఆదా చేసుకుంటున్నారు. ఉచితంగా చేరండి!",
    getDeal: "డీల్ పొందండి →",
    whyUs: "మెగా డీల్స్ ఎందుకు?",
    seeAll: "అన్నీ చూడండి →",
    chatGreet: "నమస్కారం! నేను DealBot 🤖 అత్యుత్తమ డీల్స్ అడగండి!",
    chatPlaceholder: "ఏదైనా డీల్ గురించి అడగండి...",
  },
}

export function t(lang: any, key: keyof typeof translations['en']): string {
  if (lang !== 'en' && lang !== 'te') {
    // console.warn(`[i18n] Invalid lang passed to t(): "${lang}". Falling back to "en".`)
    lang = 'en'
  }
  const dict = translations[lang as Lang] || translations['en']
  return dict[key] ?? translations['en'][key] ?? key
}

export default translations
