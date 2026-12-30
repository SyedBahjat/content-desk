# Content Desk

Live: https://content-desk-puce.vercel.app

Turns one AutoScale article into a LinkedIn post, a newsletter and ads, and checks the facts against the article.

```bash
npm install
cp .env.example .env         # add FREE_AI_API_KEY
npm run dev                  # http://localhost:3000
npm test
```

Deploy: import the repository in Vercel and set the variables from `.env.example`.

| Where | What |
|---|---|
| `lib/check.ts` | The fact check: plain code, runs in the browser on every edit |
| `lib/ai.ts` | Prompts |
| `lib/llm.ts` | Free AI models and the fallback order |
| `lib/voice.ts` | A voice for each brand, and the public lines behind it |
| `lib/channels.ts` | Channels, fields and character limits |
| `lib/extract.ts` | Article fetching and the allowed sites |
| `docs/` | Product brief and AI build log |
