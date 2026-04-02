# Luma Studio

A premium Instagram-inspired social media web app 
using **Next.js**, **Tailwind CSS**, **Firebase** and **Google AI Studio Gemini**.

## ✅ Features implemented

- Authentication:
  - Email/password signup + login
  - Google sign-in with OAuth
  - Session state management
- Profiles (leaderboard placeholder)
- Feed:
  - Firestore-powered watch and realtime updates
  - Infinite-style post list
  - Likes, comments, double-tap interaction
  - UI animations and glassmorphism effects
- AI integrations (Gemini API):
  - Auto caption generation
  - Search recommendations (NLP search)
  - Feed ranking route
  - Moderation route
  - DM reply-generation assistant
- UX/UI:
  - Dark mode toggle
  - Soft shadows, gradients, polished spacing

## 🧩 Prerequisites

- Node.js 18+
- npm 10+
- Firebase CLI (`npm install -g firebase-tools`)

## 🚀 Local setup

1. `npm install`
2. `firebase login`
3. `firebase init` (select Firestore, Authentication, Hosting)

## 🔐 Environment variables

Create `.env.local` with:

```
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id

GOOGLE_AI_API_KEY=your_google_ai_studio_api_key
GOOGLE_AI_PROJECT_ID=your_google_project_id
```

## 📦 Run in development

`npm run dev`

## 📡 Deploy to Firebase Hosting

1. `npm run build`
2. `firebase deploy`

## 🛡️ Production notes

- Add Firestore rules for secure reading/writing.
- Use Firebase Storage security for media files.
- Extend Cloud Functions for notifications and moderation pipeline.
- Add logging and analytics (Firebase Analytics, Performance).

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
