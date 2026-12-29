# Deploying ArcKeeper MCP Server to Google Cloud Run

This lightweight **Streamable HTTP + OAuth 2.1 MCP Server** connects **Claude Pro** and **Gemini** directly to your live `arckeeper-3f304` Firestore database so your AI chats can list, load, create, branch, roll checks, and `/save` stories with **zero copy-pasting**.

Cloud Run scales to zero when idle and includes **2 million free requests/month** — staying at **\$0/month** well inside your \$10/month Google Cloud credit.

---

## Step 1: Find Your Firebase Auth UID
1. Open **Firebase Console → Security → Authentication → Users**.
2. Copy the **User UID** next to your signed-in Google account (e.g., `AbCdEf123456...`).
   - *(All MCP reads & writes are locked strictly to `users/{YOUR_UID}/stories/...`.)*

---

## Step 2: Generate a Random JWT Secret
Run in PowerShell (or use any 64-character random hex string):
```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## Step 3: Deploy Directly from Source to Cloud Run
From inside the `mcp-server/` directory:

```bash
# Make sure gcloud targets your Firebase/GCP project
gcloud config set project arckeeper-3f304

# Enable Cloud Run & Cloud Build APIs (first time only)
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com

# Deploy to Cloud Run (replace the 3 placeholder values below)
gcloud run deploy arckeeper-mcp \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars "FIREBASE_PROJECT_ID=arckeeper-3f304,ARCKEEPER_OWNER_UID=YOUR_FIREBASE_UID,ARCKEEPER_OWNER_PASSCODE=YOUR_STRONG_PASSCODE,ARCKEEPER_JWT_SECRET=YOUR_64_CHAR_HEX_SECRET"
```

> **Security Note:** `--allow-unauthenticated` only lets Claude/Gemini reach the HTTPS URL; every call to `/mcp` is strictly protected by **OAuth 2.1 + PKCE + your Owner Passcode**.

At the end of deploy, Cloud Run prints your live HTTPS Service URL, e.g.:
```text
https://arckeeper-mcp-xxxxxxxxxx-uc.a.run.app
```

Your MCP endpoint URL is:
```text
https://arckeeper-mcp-xxxxxxxxxx-uc.a.run.app/mcp
```

*(Optional but recommended: pin `PUBLIC_BASE_URL` to your exact Cloud Run URL so OAuth metadata always advertises the canonical origin:)*
```bash
gcloud run services update arckeeper-mcp \
  --region us-central1 \
  --update-env-vars "PUBLIC_BASE_URL=https://arckeeper-mcp-xxxxxxxxxx-uc.a.run.app"
```

*(Note on Firestore IAM permissions: Cloud Run's default Compute Engine service account usually has Editor/Datastore access automatically. If you ever see a Firestore permission error in Cloud Run logs, grant `roles/datastore.user` to your Cloud Run service account in GCP IAM.)*

---

## Step 4: Connect to Claude Pro (`claude.ai`, Desktop & Mobile)
1. Open **Claude** → **Settings → Connectors → Add custom connector**.
2. Name: **`ArcKeeper`**
3. Remote MCP Server URL: `https://arckeeper-mcp-xxxxxxxxxx-uc.a.run.app/mcp`
4. Click **Add** → Claude automatically opens the **ArcKeeper OAuth Approval Page** → enter your `ARCKEEPER_OWNER_PASSCODE` → click **Approve & Connect**.
5. Test inside any Claude Pro chat:
   - *"List my stories in ArcKeeper"*
   - *"Resume Sovereign of the Void from ArcKeeper"*
   - *"Create a new anime isekai story in ArcKeeper about a clockmaker who steals time"*
   - *"/save"* (Claude calls `commit_save_snapshot` directly — watch your ArcKeeper web dashboard update live!)

---

## Step 5: Connect to Gemini (`gemini.google.com`)
1. Where custom remote MCP apps are enabled for your account, open **Settings → Connected Apps → Add custom MCP server**.
2. Enter the exact same Streamable HTTP URL: `https://arckeeper-mcp-xxxxxxxxxx-uc.a.run.app/mcp`.
3. Complete the OAuth consent prompt with your `ARCKEEPER_OWNER_PASSCODE`.
4. *(If your Gemini account tier doesn't show custom MCP apps yet, ArcKeeper's 1-click **Copy for AI Chat** & **Import `/save`** workflow syncs with the exact same Firestore database!)*

---

## Adding More Tools Later
Open `mcp-server/src/mcp/createServer.ts`, add a new `server.tool(...)` block, and re-run `gcloud run deploy arckeeper-mcp --source . --region us-central1`. Claude and Gemini automatically discover new tools on the next chat!
