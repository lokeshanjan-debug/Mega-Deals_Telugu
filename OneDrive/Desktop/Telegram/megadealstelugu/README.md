# MegaDealsTelugu 🔥

> Telugu's #1 deals platform — bilingual (English + Telugu), Firebase-powered, with AI chatbot.

---

## 🚀 Quick Start

```bash
npm install
npm run dev
# → http://localhost:3000
```

---

## ⚙️ Environment Variables

Copy `.env.local.example` → `.env.local` and fill in:

| Variable | Where to get it |
|---|---|
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Firebase Console → Project Settings → Your Apps |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Same |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Same |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | Same |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Same |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Same |
| `FIREBASE_ADMIN_PROJECT_ID` | Firebase Console → Project Settings |
| `FIREBASE_ADMIN_CLIENT_EMAIL` | Firebase Console → Service Accounts → Generate key |
| `FIREBASE_ADMIN_PRIVATE_KEY` | Same JSON file |
| `OPENAI_API_KEY` | platform.openai.com (optional — chatbot works without it) |

---

## 🔥 Firebase Setup Checklist

1. **Authentication** → Enable Email/Password + Google sign-in
2. **Firestore** → Create database in production mode
3. **Deploy Firestore rules**: `firebase deploy --only firestore:rules`
4. **Deploy Firestore indexes**: `firebase deploy --only firestore:indexes`

---

## 📁 Project Structure

```
app/
  [lang]/           → Localized pages (en/te)
    page.tsx        → Home page
    auth/page.tsx   → Login / Sign up
    search/page.tsx → Search results
  admin/page.tsx    → Admin dashboard (protected)
  api/
    deals/route.ts  → GET/POST/DELETE deals API
    chat/route.ts   → AI chatbot API

components/
  Header.tsx        → Sticky header with auth state
  Hero.tsx          → Hero banner
  SearchBar.tsx     → Live search with quick tags
  DealsGrid.tsx     → Deal cards with share & copy
  Categories.tsx    → Category grid
  Features.tsx      → Why MegaDealsTelugu section
  TelegramBanner.tsx → Join Telegram CTA
  Footer.tsx        → Footer links
  ChatBot.tsx       → AI floating chatbot
  AuthPage.tsx      → Login/Signup/Reset page

lib/
  firebase.ts       → Client-side Firebase (auth, db)
  firebase-admin.ts → Server-side Firebase Admin
  deals.ts          → Server-side deal fetching
  translations.ts   → English + Telugu translations
```

---

## 🌐 Pages

| URL | Description |
|---|---|
| `/en` or `/te` | Home (auto-detected by browser language) |
| `/en/auth` | Login / Sign up |
| `/en/search?q=laptop` | Search results |
| `/admin` | Admin dashboard (login required) |

---

## 🤖 AI Chatbot

- Works **without** OpenAI key using smart keyword fallback
- With `OPENAI_API_KEY` set → uses GPT-4o-mini for intelligent responses
- Always uses your live Firestore deals as context

---

## 🚢 Deployment

### Vercel (Recommended)
```bash
npx vercel
```
Add all environment variables in Vercel dashboard.

### Firebase Hosting + Cloud Functions
```bash
firebase deploy
```

> ⚠️ **Important**: `output: 'export'` is disabled in `next.config.js` because API routes require a server. Use Vercel or Firebase Functions for full-stack hosting.

---

## 📦 Adding Deals

**Via Admin Panel**: Go to `/admin`, login with your Firebase email, use the "Add Deal" form.

**Via API** (programmatic):
```bash
curl -X POST http://localhost:3000/api/deals \
  -H "Content-Type: application/json" \
  -d '{"title":"Redmi Note 13","price":12999,"originalPrice":18999,"store":"Flipkart","category":"mobiles","link":"https://...","emoji":"📱","badge":"HOT"}'
```

---

## 🔒 Security

- Firestore rules: only Admin SDK can write deals (no client-side writes)
- Admin page: protected by Firebase Auth (login required)
- API routes run server-side with Admin SDK credentials

---

Built with ❤️ for Telugu shoppers
