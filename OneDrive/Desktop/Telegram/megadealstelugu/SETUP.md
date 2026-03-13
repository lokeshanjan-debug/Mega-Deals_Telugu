# MegaDealsTelugu — Complete Setup Guide
# 100% FREE AI — No credit card needed!

═══════════════════════════════════════════════════════════
STEP 1: Get FREE AI Keys (Do this right now — 5 minutes!)
═══════════════════════════════════════════════════════════

KEY 1: Google Gemini 2.0 Flash (1,000 free requests/day)
  → Go to: https://aistudio.google.com/apikey
  → Sign in with your Google account
  → Click "Create API Key"
  → Copy key → paste in .env.local as: GEMINI_API_KEY=AIza...

KEY 2: Groq Llama 3.3 70B (14,400 free requests/day — blazing fast!)
  → Go to: https://console.groq.com
  → Sign up (only email, NO credit card ever!)
  → Click "API Keys" → "Create API Key"
  → Copy key → paste in .env.local as: GROQ_API_KEY=gsk_...

With both keys: 15,400 free AI responses per day!
If limits hit: keyword fallback works automatically (unlimited, free forever)

Also DELETE this line from your .env.local (no longer needed):
  OPENAI_API_KEY=...   ← DELETE THIS


═══════════════════════════════════════════════════════════
STEP 2: Update your .env.local file
═══════════════════════════════════════════════════════════

Open: C:\Users\HP\OneDrive\Desktop\Telegram\megadealstelugu\.env.local

Add these two lines:
  GEMINI_API_KEY=AIza...your_key
  GROQ_API_KEY=gsk_...your_key

Remove this line:
  OPENAI_API_KEY=...


═══════════════════════════════════════════════════════════
STEP 3: Add GitHub Secrets
═══════════════════════════════════════════════════════════

Go to: GitHub → Your Repo → Settings → Secrets and variables
       → Actions → New repository secret

Add ALL of these (exact names!):

  NEXT_PUBLIC_FIREBASE_API_KEY          (Firebase Console → Project Settings)
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN      telegram-6d3f0.firebaseapp.com
  NEXT_PUBLIC_FIREBASE_PROJECT_ID       telegram-6d3f0
  NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET   telegram-6d3f0.appspot.com
  NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID  (Firebase Console)
  NEXT_PUBLIC_FIREBASE_APP_ID           (Firebase Console)
  FIREBASE_ADMIN_PROJECT_ID             telegram-6d3f0
  FIREBASE_ADMIN_CLIENT_EMAIL           (Service Account email)
  FIREBASE_ADMIN_PRIVATE_KEY            (Service Account private key — paste full key with -----BEGIN...)
  FIREBASE_SERVICE_ACCOUNT_TELEGRAM_6D3F0   (Full JSON — see below)
  GEMINI_API_KEY                        (from aistudio.google.com — FREE!)
  GROQ_API_KEY                          (from console.groq.com — FREE!)
  TELEGRAM_BOT_TOKEN                    (from @BotFather on Telegram)

How to get FIREBASE_SERVICE_ACCOUNT_TELEGRAM_6D3F0:
  → Firebase Console → Project Settings → Service accounts
  → Click "Generate new private key"
  → Download the JSON file
  → Open it → Copy the ENTIRE content → paste as the secret value


═══════════════════════════════════════════════════════════
STEP 4: Initialize GitHub Actions CI/CD
═══════════════════════════════════════════════════════════

Open terminal in your project folder and run:

  firebase login
  firebase init hosting:github

When prompted:
  → Which GitHub repo? Type: your_username/megadealstelugu
  → Set up automatic deployments? Yes
  → Which branch for production? main

This auto-creates FIREBASE_SERVICE_ACCOUNT secret in GitHub!


═══════════════════════════════════════════════════════════
STEP 5: Deploy Cloud Functions
═══════════════════════════════════════════════════════════

Run these commands:

  cd functions
  npm install
  npm run build
  cd ..
  firebase deploy --only functions --project=telegram-6d3f0


═══════════════════════════════════════════════════════════
STEP 6: Set Secrets in Cloud Functions
═══════════════════════════════════════════════════════════

  firebase functions:secrets:set GEMINI_API_KEY
  (paste your key when prompted)

  firebase functions:secrets:set GROQ_API_KEY
  (paste your key when prompted)

  firebase functions:secrets:set TELEGRAM_BOT_TOKEN
  (paste your bot token when prompted)


═══════════════════════════════════════════════════════════
STEP 7: Deploy Firestore Rules + Indexes
═══════════════════════════════════════════════════════════

  firebase deploy --only firestore --project=telegram-6d3f0


═══════════════════════════════════════════════════════════
STEP 8: Set Telegram Bot Webhook
═══════════════════════════════════════════════════════════

Replace YOUR_TOKEN with your actual bot token and run:

  curl -X POST "https://api.telegram.org/botYOUR_TOKEN/setWebhook" \
    -H "Content-Type: application/json" \
    -d "{\"url\": \"https://us-central1-telegram-6d3f0.cloudfunctions.net/telegramWebhook\"}"


═══════════════════════════════════════════════════════════
STEP 9: Push to GitHub → Auto Deploy!
═══════════════════════════════════════════════════════════

  git add .
  git commit -m "feat: free AI chatbot + CI/CD + Cloud Functions"
  git push origin main

Watch it deploy at: GitHub → Actions tab 🚀


═══════════════════════════════════════════════════════════
HOW THE FREE AI PIPELINE WORKS
═══════════════════════════════════════════════════════════

User asks: "cheapest earphones under 1000"
                    ↓
1. Fetch deals from Firestore
                    ↓
2. Keyword-rank top 6 matching deals (free, no API cost)
                    ↓
3. Build RAG context:
   "Deal 1: boAt Airdopes 141 — ₹699 Flipkart | 77% OFF"
   "Deal 2: Redmi Earbuds — ₹999 Amazon | 50% OFF"
                    ↓
4. Try Gemini 2.0 Flash (FREE — 1,000/day)
   Prompt: "Use ONLY these deals to answer: [context]"
                    ↓  (if 1000/day limit hit)
5. Auto-switch to Groq Llama 3.3 70B (FREE — 14,400/day)
                    ↓  (if both limits hit — very rare)
6. Smart keyword fallback — always works, free forever
                    ↓
7. Log to Firestore chatLogs for admin analytics

No hallucination — AI can ONLY use deals in context!


═══════════════════════════════════════════════════════════
FILES UPDATED IN YOUR PROJECT
═══════════════════════════════════════════════════════════

  ✅ .github/workflows/firebase-deploy.yml  (NEW — CI/CD pipeline)
  ✅ app/api/chat/route.ts                  (UPDATED — free AI)
  ✅ functions/src/index.ts                 (NEW — Cloud Functions)
  ✅ functions/package.json                 (NEW)
  ✅ functions/tsconfig.json               (NEW)
  ✅ firebase.json                          (UPDATED — CDN + security headers)
  ✅ firestore.rules                        (UPDATED — chat logs added)
  ✅ firestore.indexes.json                 (UPDATED — compound indexes)
  ✅ .env.local.example                     (UPDATED — free AI keys)
  ✅ SETUP.md                              (NEW — this file!)


═══════════════════════════════════════════════════════════
FREE TIER LIMITS SUMMARY
═══════════════════════════════════════════════════════════

  Google Gemini 2.0 Flash  →  1,000 req/day   → No card
  Groq Llama 3.3 70B       → 14,400 req/day   → No card
  Keyword fallback         → Unlimited         → Free forever
  Firebase Hosting         → 10 GB/month       → No card
  Firestore reads          → 50,000/day        → No card
  Cloud Functions          → 2,000,000/month   → No card

  TOTAL: ~15,000+ AI responses/day — COMPLETELY FREE!


═══════════════════════════════════════════════════════════
PRODUCTION CHECKLIST
═══════════════════════════════════════════════════════════

  [ ] Gemini key obtained from aistudio.google.com
  [ ] Groq key obtained from console.groq.com
  [ ] Both keys added to .env.local
  [ ] OPENAI_API_KEY removed from .env.local
  [ ] All GitHub Secrets added (13 secrets total)
  [ ] firebase init hosting:github run
  [ ] functions/ folder deployed
  [ ] Firestore rules + indexes deployed
  [ ] Telegram bot webhook set
  [ ] npm run seed (seed initial deals)
  [ ] git push origin main → watch GitHub Actions
  [ ] Test chatbot: type "cheapest mobile under 15000"
  [ ] Test Telegram bot: send /start to your bot
  [ ] Check Firebase Console → Functions → Logs
