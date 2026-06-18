# Zylnio — AI-Powered Learning OS

## What It Is
An AI-powered personalized learning platform. Users type a learning goal (e.g., "learn HTML", "become a data scientist") and the app generates a full structured course with:
- Roadmap of 6-12 modules
- Detailed lesson content (AI-written)
- Curated YouTube videos for each lesson
- Quizzes for each lesson
- Progress tracking

## Tech Stack
- **Frontend**: Next.js 14 (React, TypeScript, Tailwind CSS)
- **Database**: PostgreSQL via Supabase (auth + storage + DB)
- **AI**: OpenRouter (default) / OpenAI / Anthropic / Google / Groq — multi-provider fallback
- **Videos**: YouTube Data API v3 (multi-key rotation, cached in DB with 48h TTL)
- **Hosting**: Node.js SSR required (not static)

## Pages & Features

### Public
- **Landing page** (`/`) — Marketing page with animated UI, feature highlights, CTA to sign up

### Auth (Supabase)
- **Login** (`/login`)
- **Sign up** (`/signup`)
- **Reset password** (`/reset-password`)

### Dashboard (Authenticated)
- **Dashboard** (`/dashboard`) — Stats (active spaces, streak, lessons done), list of learning spaces, "Continue Learning" card
- **My Spaces** (`/spaces`) — Full grid of all user's learning spaces
- **New Space** (`/spaces/new`) — Create a learning space by typing a goal (AI auto-infers everything — no difficulty/duration selectors)
- **Space Detail** (`/spaces/[id]`) — Modules list, overall progress ring, "Start Learning" button
- **Learn** (`/spaces/[id]/learn`) — Sidebar with module/lesson tree, inline lesson viewer with YouTube embeds, prev/next navigation, mark complete
- **Lesson Detail** (`/spaces/[id]/lessons/[lessonId]`) — Full lesson page with objectives, concepts, summary, video embeds, mark complete
- **Settings** (`/settings`) — API key management (OpenAI, Anthropic, Google, Groq, OpenRouter, DeepSeek, Custom) with test connection + model picker

### API Routes
- `POST /api/generate` — Generates entire course in background (stages: analyze → roadmap → insert modules → generate lessons → find videos → create quizzes → schedule)
- `GET /api/generate?id=...` — Poll generation progress (streaming status + progress %)
- `GET /api/health` — Health check

## Key Technical Details

### Course Generation Flow
1. User submits goal → generation ID returned immediately
2. Stage 1: Analyze (brief delay)
3. Stage 2: AI generates roadmap (6-12 modules) → insert into DB
4. Stage 3: AI generates lesson content + metadata (parallelized, all modules at once)
5. Stage 4: AI expands search queries → YouTube API finds best videos per module → insert into DB
6. Stage 5: Create quizzes in DB
7. Stage 6: Complete

### AI Provider System
- Primary: OpenRouter (free tier available)
- Fallbacks: OpenAI, Anthropic, Google, Groq (if API keys configured)
- On 429 (rate limit): automatic fallback to next provider with exponential backoff
- Rate limit retry: 3 attempts per provider (2s, 4s, 8s delays)

### YouTube Video Search
- Multi-key rotation (up to 3 API keys via YOUTUBE_API_KEY, _2, _3)
- Quality scoring: 30% views, 30% engagement, 20% duration, 20% recency
- Videos cached in DB with 48h TTL
- Degraded mode: stale cache served when all keys are exhausted

### Database Models (PostgreSQL)
- `users` — Auth, plan, API keys, streak, settings
- `learning_spaces` — Course title, goal, difficulty, progress %
- `modules` — Module per course (title, order, estimated hours, difficulty)
- `lessons` — Lesson per module (content, objectives, concepts, summary, status)
- `videos` — YouTube videos linked to lessons (youtubeVideoId, channel, duration, score)
- `quizzes` — Quiz per lesson (title, passing score)
- `quiz_questions` — Questions per quiz
- `video_library` — Cached YouTube search results

## Runtime Requirements

### Minimum Specs
- **Node.js**: 18+ (Next.js 14 requirement)
- **Memory**: 512 MB minimum (1 GB recommended)
- **Storage**: 500 MB for app + dependencies (SSD preferred)
- **Database**: PostgreSQL (Supabase free tier handles this externally)

### Environment Variables Required
```
OPENROUTER_API_KEY          # Primary AI provider (or OPENAI_API_KEY)
OPENAI_API_KEY              # Optional fallback
ANTHROPIC_API_KEY           # Optional fallback
GOOGLE_API_KEY              # Optional fallback
GROQ_API_KEY                # Optional fallback
NEXT_PUBLIC_SUPABASE_URL    # Supabase project URL
NEXT_PUBLIC_SUPABASE_ANON_KEY  # Supabase anon key
SERVICE_ROLE_KEY            # Supabase service role key (for admin inserts)
YOUTUBE_API_KEY             # YouTube Data API key
YOUTUBE_API_KEY_2           # Optional fallback YouTube key
YOUTUBE_API_KEY_3           # Optional fallback YouTube key
```

### Performance Notes
- AI calls can take **15-60 seconds** per lesson (parallelized)
- Server-side rendering required (not static export)
- Function timeout must be **> 60 seconds** for generation endpoint
- Build command: `npm run build` (~30-60s on 1GB RAM)
- Start command: `npm run start` (runs on port 3000 by default)

## Current Status ✅
- All core features working
- 0 build errors
- Landing page, dashboard, settings, course generation, lesson viewer, video embeds all functional
- YouTube search with multi-key rotation and caching
- AI provider fallback on rate limits
- Parallelized lesson generation for speed
