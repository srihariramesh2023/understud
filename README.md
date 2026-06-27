# Understud — AI Socratic Tutor

Paste any notes or topic. Understud teaches it back through Socratic dialogue using a free AI model via OpenRouter.

## Deploy to Vercel in 5 minutes

### Step 1 — Get your free OpenRouter API key
1. Go to https://openrouter.ai/keys
2. Sign up (no credit card needed)
3. Click "Create Key" and copy it

### Step 2 — Push this project to GitHub
1. Create a new repo at https://github.com/new
2. Run these commands in this folder:
```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/YOUR_USERNAME/understud.git
git push -u origin main
```

### Step 3 — Deploy on Vercel
1. Go to https://vercel.com and sign in with GitHub
2. Click "Add New Project"
3. Import your `understud` repo
4. Before clicking Deploy, go to **Environment Variables** and add:
   - Name: `OPENROUTER_API_KEY`
   - Value: `sk-or-v1-your-key-here` (paste your key from Step 1)
5. Click **Deploy**

That's it. Vercel gives you a live URL like `understud.vercel.app` in about 60 seconds.

## Run locally
```bash
npm install
cp .env.local.example .env.local
# Edit .env.local and paste your OpenRouter key
npm run dev
# Open http://localhost:3000
```

## How the AI works
- Model: `meta-llama/llama-4-scout:free` via OpenRouter (completely free, 200 req/day)
- Your API key stays on the server (`app/api/chat/route.ts`) — never sent to the browser
- The Socratic tutor prompt is in that same file — edit it to change how the AI teaches
- To use a different free model, change `FREE_MODEL` in `app/api/chat/route.ts`

## Free model options on OpenRouter
- `meta-llama/llama-4-scout:free` — fast, great for chat (default)
- `meta-llama/llama-4-maverick:free` — smarter, 128K context
- `deepseek/deepseek-r1:free` — strong reasoning
- Full list: https://openrouter.ai/models (filter by free)
