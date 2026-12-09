# Architecture & Engineering Decisions

## 1. MERN + `@google/genai` with Header-Based Role Switching
To deliver a complete, testable ATS within a 6–8 hour scope, we chose the **MERN stack** (MongoDB Atlas + Mongoose, Express 5 ES modules, React 19, Vite, Tailwind CSS v4) paired with `@google/genai` (`gemini-3.5-flash-lite`). Rather than building JWT login flows that slow down evaluation, `client/src/api/client.js` attaches an `x-user-role` header (`Recruiter` or `Viewer`) to every request. On the server, `server/middleware/roleGuard.js` (`blockViewerWrites`) and `server/routes/chat.js` enforce read-only protection at the API boundary so `Viewer` writes are rejected with `403 Forbidden` regardless of UI state.

## 2. Deterministic CSV Cleaning vs. LLM Parsing
Messy recruiter spreadsheets are handled deterministically in `server/utils/csvCleaner.js` using `csv-parse/sync` rather than an LLM. Deterministic rules—collapsing whitespace, Title-Casing names, lowercasing emails, regex/keyword stage mapping into the 5 valid Kanban stages, parsing text notice periods (`"immediate"`, `"15 days"`, `"2 weeks"`, `"1 month"`) into integer days, and skipping rows missing `name` or `email`—run in milliseconds at zero token cost and produce a transparent `cleaningLog`. Upserting via `Candidate.findOneAndUpdate({ email }, ..., { upsert: true })` guarantees duplicate emails in re-uploads never cause key collisions.

## 3. Grounded Live-Context Injection & Inline Citations
In `POST /api/chat`, the server queries live `Job`, `Candidate` (populated with `jobId`), and the latest `PolicyDoc` on every request and injects them into `systemInstruction`. The prompt strictly constrains `gemini-3.5-flash-lite` to answer only from that context, cite sources inline as `[Candidate: Name]` or `[Policy: Filename]`, and explicitly state when information is absent rather than guessing.

## 4. Two-Step Approval-Gated AI Mutations
Letting an LLM mutate MongoDB directly on a chat prompt risks unintended data changes. We split Gemini function calling (`update_candidate_stage`, `update_candidate_notice_period`) into a two-step handshake:
1. `POST /api/chat` checks `x-user-role` first (blocking `Viewer` immediately), then returns a non-mutating `actionProposal` object to `CopilotDrawer.jsx`.
2. Only when the Recruiter clicks **Approve** does the client call `POST /api/chat/execute-action`, which re-verifies `x-user-role === 'recruiter'`, validates the payload, and commits the update to MongoDB.
