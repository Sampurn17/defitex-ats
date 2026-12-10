# Architecture & Engineering Decisions

## Stack & Single-Recruiter Model
Defitex ATS uses the **MERN stack** (MongoDB Atlas + Mongoose, Express 5 ES modules, React 19, Vite, Tailwind CSS v4) with `@google/genai` (`GEMINI_MODEL`, defaulting to `gemini-3.5-flash-lite`). The app assumes a single Recruiter user, focusing on CSV-based candidate intake, a clean 4-stage candidate list (`Applied`, `Screening`, `Interview`, `Offer`), and explicit **Reject & Delete** actions.

## Deterministic CSV Cleaning
Messy spreadsheets are sanitized deterministically in `server/utils/csvCleaner.js` using `csv-parse/sync` instead of an LLM. Whitespace collapsing, Title-Casing, email lowercasing, word-boundary regex stage mapping, numeric notice-period parsing (`"immediate"` → `0`, `"15 days"` → `15`), and skipping rows with missing fields or rejected stages run in milliseconds at zero token cost while producing a transparent `cleaningLog`. Upserting by `email` (`Candidate.findOneAndUpdate`) prevents duplicate key errors on repeated rows or re-imports, and `POST /api/candidates/import-csv` links candidates strictly to existing `Job` records.

## Grounded Context Injection
On every `POST /api/chat` request, the server queries live `Job`, `Candidate` (populated with `jobId`), and the latest `PolicyDoc` from MongoDB and injects them into `systemInstruction`. Strict prompting requires inline `[Candidate: Name]` / `[Policy: Filename]` citations and explicit *"I do not know"* responses when facts are absent.

## Two-Step Approval Flow
Gemini function calling supports `update_candidate_stage`, `update_candidate_notice_period`, and `reject_and_delete_candidate`, and never mutates MongoDB directly. `POST /api/chat` returns a non-mutating `actionProposal` card to `CopilotDrawer.jsx`. Only clicking **Approve** triggers `POST /api/chat/execute-action`, which validates the payload and commits the update or deletion.

## Known Tradeoffs
- **No authentication:** Designed for single-recruiter local/demo use; production deployment would add JWT or session-based auth.
- **Full-DB prompt stuffing:** Injecting all jobs and candidates into `systemInstruction` will not scale past a few hundred candidates; larger datasets would require vector/keyword retrieval.
- **Client-sent chat history:** Conversation memory (last 6 messages, capped at 2,000 chars each) is sent by the client rather than persisted server-side.
