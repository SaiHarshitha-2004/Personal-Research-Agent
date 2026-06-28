# Personal Research Agent

A smart research assistant that takes any topic, searches the web, summarizes sources using AI, ranks them by credibility, and saves everything with proper citations — all in one clean interface.

---

## What it does

1. You type a topic (e.g. "climate change")
2. It searches the web using Tavily and fetches real sources
3. It sends each source to Gemini AI for summarization and scoring
4. It ranks sources by relevance and domain credibility
5. It saves everything to a local database with citations
6. You see ranked, summarized results with key points

---

## Tech stack

| Layer | Tool |
|---|---|
| Frontend | Next.js |
| Backend API | Node.js (API routes) |
| Web search | Tavily API |
| AI summarizer | Google Gemini 1.5 Flash |
| Database | SQLite + Prisma ORM |
| Language | TypeScript |

---

## Project structure

```
research-agent/
│
├── pages/
│   ├── index.tsx              # Search UI — home page
│   ├── notes.tsx              # Saved research sessions
│   └── api/
│       └── research.ts        # Main API route (orchestrates pipeline)
│
├── lib/
│   ├── search.ts              # Tavily web search logic
│   ├── summarizer.ts          # Gemini AI summarizer
│   ├── ranker.ts              # Source ranking logic
│   └── citations.ts           # Citation formatter
│
├── prisma/
│   ├── schema.prisma          # Database models
│   └── dev.db                 # SQLite database (auto-created)
│
├── .env                       # API keys (never commit this)
├── .env.example               # Template for env variables
├── package.json
└── README.md
```

---

## Getting started

### Prerequisites

Make sure you have these installed on your machine:

- Node.js v18 or higher — [nodejs.org](https://nodejs.org)
- npm (comes with Node.js)

Check your versions:

```bash
node --version
npm --version
```

---

### Step 1 — Clone or create the project

```bash
# Create a new Next.js project
npx create-next-app@latest research-agent --typescript
cd research-agent
```

---

### Step 2 — Install dependencies

```bash
npm install @tavily/core @google/genai dotenv
npm install prisma @prisma/client
npm install -D typescript @types/node
```

---

### Step 3 — Get your API keys

You need two free API keys:

**Tavily (web search) — 1,000 free searches/month**
1. Go to [app.tavily.com](https://app.tavily.com)
2. Sign up for free
3. Copy your API key from the dashboard

**Google Gemini (AI summarizer) — free tier, no card needed**
1. Go to [aistudio.google.com](https://aistudio.google.com)
2. Click "Get API key"
3. Create a new key and copy it

---

### Step 4 — Set up environment variables

Create a `.env` file in the root of your project:

```bash
touch .env
```

Add your keys:

```env
TAVILY_API_KEY=tvly-xxxxxxxxxxxxxxxxxxxxxxxx
GEMINI_API_KEY=AIzaSyxxxxxxxxxxxxxxxxxxxxxxxx
```

> Never commit your `.env` file. It's already in `.gitignore` by default in Next.js projects.

---

### Step 5 — Set up the database

Initialize Prisma:

```bash
npx prisma init
```

Replace the contents of `prisma/schema.prisma` with:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = "file:./dev.db"
}

model ResearchSession {
  id        String   @id @default(cuid())
  query     String
  createdAt DateTime @default(now())
  sources   Source[]
}

model Source {
  id         String          @id @default(cuid())
  url        String
  title      String
  summary    String
  score      Float
  sourceType String
  keyPoints  String
  citation   String
  sessionId  String
  session    ResearchSession @relation(fields: [sessionId], references: [id])
}
```

Run the migration to create the database:

```bash
npx prisma migrate dev --name init
```

---

### Step 6 — Run the project

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## How the pipeline works

```
User types query
      ↓
POST /api/research
      ↓
Tavily search (5-6 results)
      ↓
Gemini summarizes each source in parallel
      ↓
Ranker scores by relevance + domain credibility
      ↓
Prisma saves session + sources to SQLite
      ↓
Frontend renders ranked results with citations
```

---

## Core files explained

### `lib/search.ts` — web search

```typescript
import { tavily } from '@tavily/core';

export async function searchWeb(query: string) {
  const client = tavily({ apiKey: process.env.TAVILY_API_KEY });

  const result = await client.search(query, {
    searchDepth: "advanced",
    maxResults: 6,
  });

  return result.results.map(r => ({
    url: r.url,
    title: r.title,
    snippet: r.content,
  }));
}
```

### `lib/summarizer.ts` — AI summarizer

```typescript
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function summarizeSource(snippet: string, query: string) {
  const response = await ai.models.generateContent({
    model: "gemini-1.5-flash",
    contents: `You are a research assistant. Summarize this source about "${query}".
Return JSON only, no extra text:
{
  "summary": "2-3 sentence summary",
  "key_points": ["point 1", "point 2"],
  "relevance": 8,
  "source_type": "scientific"
}

Source: ${snippet}`,
  });

  const raw = response.candidates[0].content.parts[0].text;
  const clean = raw.replace(/\`\`\`json|\`\`\`/g, "").trim();
  return JSON.parse(clean);
}
```

### `lib/ranker.ts` — source ranking

```typescript
const DOMAIN_SCORES: Record<string, number> = {
  ".gov": 2.0,
  ".edu": 1.8,
  "nature.com": 1.7,
  "pubmed": 1.6,
  "wikipedia.org": 0.5,
};

export function rankSources(sources: any[]) {
  return sources
    .map(source => {
      let bonus = 0;
      for (const [domain, score] of Object.entries(DOMAIN_SCORES)) {
        if (source.url.includes(domain)) bonus = score;
      }
      return { ...source, finalScore: source.relevance + bonus };
    })
    .sort((a, b) => b.finalScore - a.finalScore);
}
```

---

## API reference

### `POST /api/research`

**Request body:**
```json
{
  "query": "climate change"
}
```

**Response:**
```json
{
  "sessionId": "clx123abc",
  "query": "climate change",
  "sources": [
    {
      "title": "NASA Climate Change",
      "url": "https://nasa.gov/climate",
      "summary": "NASA data shows temperatures rising...",
      "key_points": ["Temperatures rising since 1970", "Human-caused"],
      "relevance": 9.4,
      "source_type": "scientific",
      "citation": "NASA. (2024). Climate Change. Retrieved from nasa.gov/climate"
    }
  ]
}
```

---

## Environment variables

| Variable | Description | Where to get it |
|---|---|---|
| `TAVILY_API_KEY` | Web search API key | app.tavily.com |
| `GEMINI_API_KEY` | Google AI summarizer key | aistudio.google.com |

---

## Free tier limits

| Service | Free limit |
|---|---|
| Tavily | 1,000 searches / month |
| Gemini 1.5 Flash | 15 requests / minute, 1M tokens / day |
| SQLite | Unlimited (local file) |

---

## Roadmap

- [x] Web search with Tavily
- [x] AI summarization with Gemini
- [x] Source ranking by relevance + domain
- [x] Save sessions to database
- [ ] Export citations as PDF
- [ ] Search history page
- [ ] Multiple export formats (APA, MLA, Chicago)
- [ ] Browser extension

---

## Common errors and fixes

**`Error: model not found`**
You used `gemini-3.5-flash`. Change it to `gemini-1.5-flash`.

**`SyntaxError: Unexpected token`**
Gemini wrapped the JSON in backticks. Add `.replace(/\`\`\`json|\`\`\`/g, "").trim()` before `JSON.parse()`.

**`Invalid API key`**
Make sure your `.env` file is in the root folder and you restarted the dev server after adding keys.

**`Cannot find module '@tavily/core'`**
Run `npm install @tavily/core` again.

---

## License

MIT — free to use, modify, and share.