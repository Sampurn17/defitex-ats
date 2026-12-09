# Architecture & Engineering Decisions

## Stack & Role Model
Defitex ATS uses the **MERN stack** (MongoDB Atlas + Mongoose, Express 5 ES modules, React 19, Vite, Tailwind CSS v4) with `@google/genai` (`GEMINI_MODEL`, defaulting to `gemini-3.5-flash-lite`). To ship a complete, evaluable ATS within a 6–8 hour scope without over-engineering auth, `client/src/api/client.js` sends an `x-user-role` header (`Recruiter` or `Viewer`) on every request. Server middleware (`server/middleware/roleGuard.js`) and `server/routes/chat.js` enforce read-only protection at the API boundary, returning `403 Forbidden` for `Viewer` writes.

## Deterministic CSV Cleaning
Messy spreadsheets are sanitized deterministically in `server/utils/csvCleaner.js` using `csv-parse/sync` instead of an LLM. Whitespace collapsing, Title-Casing, email lowercasing, word-boundary regex stage mapping, numeric notice-period parsing (`"immediate"` → `0`, `"15 days"` → `15`), and missing-field row skipping run in milliseconds at zero token cost while producing a transparent `cleaningLog`. Upserting by `email` (`Candidate.findOneAndUpdate`) prevents duplicate key errors on repeated rows or re-imports.

## Grounded Context Injection
On every `POST /api/chat` request, the server queries live `Job`, `Candidate` (populated with `jobId`), and the latest `PolicyDoc` from MongoDB and injects them into `systemInstruction`. Strict prompting requires inline `[Candidate: Name]` / `[Policy: Filename]` citations and explicit *"I do not know"* responses when facts are absent.

## Two-Step Approval Flow
Gemini function calling (`update_candidate_stage`, `update_candidate_notice_period`) never writes to MongoDB directly. `POST /api/chat` verifies `x-user-role` and returns a non-mutating `actionProposal` card to `CopilotDrawer.jsx`. Only clicking **Approve** triggers `POST /api/chat/execute-action`, which re-verifies `Recruiter` access and commits the update.

## Known Tradeoffs
- **Spoofable role header:** `x-user-role` is client-supplied and intended for demo switching; production would replace it with JWT or session-based auth.
- **Full-DB prompt stuffing:** Injecting all jobs and candidates into `systemInstruction` will not scale past a few hundred candidates; larger datasets would require vector/keyword retrieval.
- **Client-sent chat history:** Conversation memory (last 6 messages, capped at 2,000 chars each) is sent by the client rather than persisted server-side.
