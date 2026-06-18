# Zylnio Development Roadmap

## Current State: ~60% Complete
Core engine rebuilt with MiniMax M3. Fast generation (~10s), resilient error handling, AI-driven pre-generation, key cycling. Missing: quiz UI, flashcards, tutor, notes, projects pages.

---

## Phase 1 ✓ Complete — Fix Core Learning Flow
- [x] Parallelize lesson & video generation (45s → 15s)
- [x] Fix iframe error handling (thumbnail fallback + YouTube direct link)
- [x] Fix moduleCount always showing 0
- [x] Fix conflicting URL schemes ([id] vs [spaceId])
- [x] Replace hand-rolled markdown with react-markdown
- [x] Add mobile lesson navigation
- [x] Fix dashboard stats (now from DB)
- [x] Remove artificial sleep() delays

---

## Phase 2 ✓ Complete — AI Provider Overhaul
- [x] Remove Claude, Gemini, Groq, DeepSeek, OpenAI providers
- [x] Add MiniMax M3 provider (Anthropic-compatible API)
- [x] Build KeyPool system with auto-cycling
- [x] Multi-key support (up to 5 keys per provider)
- [x] 60s cooldown for rate-limited keys
- [x] Update settings page with multi-key management
- [x] Update .env.example with MINIMAX_API_KEY docs

---

## Phase 3 ✓ Complete — Engine Rebuild
- [x] Single provider: MiniMax M3 only (Anthropic-compatible)
- [x] 3-stage generation: Roadmap → Lessons → Videos (no quiz placeholders)
- [x] Promise.allSettled for lesson generation (1 failure doesn't crash all)
- [x] AI-driven pre-generation: analyzes goal, asks natural questions if needed
- [x] Better JSON parsing with multiple recovery strategies
- [x] Lesson generation split: metadata (small JSON) + content (plain markdown)
- [x] Updated new space page with conversational AI question flow
- [x] CLEAN config (removed dead provider configs)
- [x] All 7 packages pass typecheck

---

## Phase 4 — Missing Feature Pages (Priority: HIGH)

- [ ] Quiz page with AI-generated questions + YouTube transcript timestamps
- [ ] Flashcards page with spaced repetition review UI
- [ ] AI Tutor chat page in learning space
- [ ] Notes page with rich text while learning
- [ ] Projects page for capstone submissions
- [ ] Space settings page
- [ ] Study groups page

---

## Phase 5 — Polish & Production (Priority: MEDIUM)

- [ ] Add favicon and static assets to public/
- [ ] Initialize git repository
- [ ] Add proper ESLint config
- [ ] Write unit tests
- [ ] Add error boundaries
- [ ] Add robots.txt and SEO meta tags
- [ ] Rate limiting on API routes
- [ ] Security audit
- [ ] Performance optimization
- [ ] Stripe payment integration

---

## Active Tech Stack
| Layer | Tech |
|-------|------|
| AI | MiniMax M3 (Anthropic-compatible, 1M context) |
| Frontend | Next.js 14, React 18, TypeScript, Tailwind CSS |
| Database | PostgreSQL via Supabase, Prisma ORM |
| Auth | Supabase Auth |
| Video | YouTube Data API v3 (multi-key cycling) |
| Key Mgmt | KeyPool (round-robin cycling, auto-cooldown) |
