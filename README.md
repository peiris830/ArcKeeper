# ArcKeeper

**ArcKeeper** is a cloud-synced interactive story studio, RPG state tracker, and prompt compiler built for anime and light-novel OOC RPGs inside **Gemini AI Pro** and **Claude Pro** — with **zero LLM API keys required**.

## Key Features
- **Zero-API-Key AI Sync Engine:** Compile **New Story Launch** or **Resume-in-New-Chat** prompts with live character & approximate token counts, then paste `/save` JSON blocks back to preview diffs and commit with automatic rollback checkpoints.
- **OOC & Isekai Zero Inspired Studio:**
  - **Character Sheet & Live HUD:** Auto-calculated `d20` modifiers, instant dice roller, bound authorities/skills, passive traits, and inventory.
  - **Living Codex & Relations:** `-100 Hostile` to `+100 Devoted` affinity meters, character cards & personal memories, faction reputations, OOC keyword-triggered lorebook, and a World Memory & Consequence pinboard.
  - **Slash Command Registry & Chip Composer:** 26 pre-loaded RPG & narrative commands (`/Relations`, `/POVSwitch`, `/Inner`, `/Daydream`, `/Audience`, `/Forum`, `/LuckyRoll`, `/Ending`, etc.), an **OOC Command Hub** bonus pack, and a slide-over **Turn Chip Composer**.
  - **Ambient Mood Soundscape:** Built-in Web Audio API anime/LN background ambience.
  - **Timeline Branching & Rollback:** Inspect any `/save` checkpoint, roll back losslessly, or fork a "What-If" parallel timeline.
- **Dual-Mode Storage:** Works instantly offline in **Local Preview Mode** (`localStorage`) and upgrades seamlessly to **Google Sign-In + Cloud Firestore** (`persistentLocalCache`) when Firebase keys are added.

## Local Quickstart
```bash
npm install
npm run dev
```

## Deploy to GitHub Pages
1. Create a new GitHub repository (e.g. `ArcKeeper`) and push `main`:
   ```bash
   git remote add origin https://github.com/<your-username>/ArcKeeper.git
   git push -u origin main
   ```
2. In your GitHub repo, open **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
3. The included workflow (`.github/workflows/deploy-pages.yml`) automatically builds and publishes to `https://<your-username>.github.io/ArcKeeper/`.
4. *(Optional — enable Cloud Firestore Sync on GitHub Pages)*: Add your 6 `VITE_FIREBASE_*` keys under **Settings → Secrets and variables → Actions**, and add `<your-username>.github.io` under **Firebase Console → Authentication → Settings → Authorized domains**.

## Deploy to Google Cloud / Firebase Hosting
See [DEPLOY_GCP.md](./DEPLOY_GCP.md) for the step-by-step Firebase Hosting, Google Sign-In, and strict owner-only Firestore rules checklist.
