# Deploying ArcKeeper to Google Cloud Platform (Firebase)

ArcKeeper runs entirely on Firebase Hosting + Cloud Firestore + Firebase Auth with **zero LLM API keys required** — easily staying within the **\$0/month free tier** (and well under a \$10/month GCP credit).

---

## 1. Create / Link Your Firebase Project
1. Go to the [Firebase Console](https://console.firebase.google.com/) and create a new project (or select your existing GCP project).
2. In **Project Settings → Your apps**, click **Add app (`</> Web`)**, register **ArcKeeper**, and copy the `firebaseConfig` values.
3. Copy `.env.example` to `.env.local` in the project root and paste your six `VITE_FIREBASE_*` values.
4. Update `.firebaserc` replacing `your-gcp-firebase-project-id` with your actual Firebase Project ID.

## 2. Enable Google Sign-In (Firebase Authentication)
1. In Firebase Console → **Build → Authentication → Get started**.
2. Open the **Sign-in method** tab → enable **Google** → choose a support email → **Save**.
3. Under **Authentication → Settings → Authorized domains**, confirm `localhost` and your Firebase Hosting domain (`<project-id>.web.app`) are listed.

## 3. Create Cloud Firestore Database
1. In Firebase Console → **Build → Firestore Database → Create database**.
2. Choose **Standard edition** and select region **`us-east1`** or **`us-central1`** (eligible for the permanent free tier).
3. Start in **Production mode** — our strict owner-only `firestore.rules` will be deployed next.

## 4. Build & Deploy via Firebase CLI
```bash
# Install Firebase CLI globally (once)
npm install -g firebase-tools

# Sign in to Google Cloud / Firebase
firebase login

# Build the production React + Vite bundle
npm run build

# Deploy Hosting + strict Firestore rules together
firebase deploy
```

Your live app will be available at `https://<your-project-id>.web.app` with offline-first cross-device Firestore sync!

## 5. Optional: Set a GCP Budget Alert
In **Google Cloud Console → Billing → Budgets & alerts**, create a **\$2–\$5 monthly budget alert** for peace of mind (personal ArcKeeper usage stays within the free Spark/Blaze allowance).
