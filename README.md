# Defitex ATS

Defitex ATS is a full-stack Applicant Tracking System with a black-and-blue Kanban workspace and an AI hiring copilot. It combines **CRUD + Messy CSV Sanitization**, a **Grounded Policy/DB RAG Chatbot** (`gemini-3.5-flash-lite`), and **Role-Gated Human-in-the-Loop Actions** (`Recruiter` vs. `Viewer`).

## Project Structure

```text
defitex-ats/
├── .env                  # PORT, MONGO_URI, GEMINI_API_KEY, GEMINI_MODEL
├── .env.example          # Template environment variables
├── client/               # React 19 + Vite + Tailwind CSS v4 frontend
├── server/               # Node.js (ES modules) + Express 5 + Mongoose backend
└── sample_data/          # messy_candidates.csv & hiring_policy.md for testing
```

## Prerequisites

- **Node.js** v18+ (tested on v24)
- **MongoDB Atlas URI** (or local MongoDB connection string)
- **Google Gemini API Key** (for `gemini-3.5-flash-lite`)

## Setup & Run

### 1. Configure environment variables

Copy `.env.example` to `.env` in the **project root** (`defitex-ats/.env`, loaded by `server/index.js`):

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string_here
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
```

### 2. Install dependencies

```bash
# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
```

### 3. Start the backend and frontend

Open two terminals from the project root:

```bash
# Terminal 1: Start Express API (port 5000)
cd server
npm run dev
```

```bash
# Terminal 2: Start Vite client (proxies /api -> http://localhost:5000)
cd client
npm run dev
```

Open the local Vite URL printed in Terminal 2 (typically `http://localhost:5173`).

---

## 2-Minute Evaluator Walkthrough

1. **Create a Job, Edit & Test Messy CSV Cleaning**
   - Ensure the top-right role toggle is set to **Recruiter**.
   - Click **New Job**, create e.g. `Full Stack Engineer` (`Engineering`, `Remote`). You can also click the pencil icon on any job pill to edit its details or status.
   - Click **Import CSV**, select `sample_data/messy_candidates.csv`, optionally assign it to the new role, and click **Upload & Clean CSV**.
   - Verify the modal displays **Imported / Updated / Skipped** counts (the duplicate `alice.morgan@gmail.com` row upserts cleanly, the broken row missing an email is skipped, and `cleaningLog` lists every normalization).
   - Click any candidate card on the Kanban board to open **Edit Candidate** (update fields, or click **Delete** with inline confirmation). In **Viewer** mode, clicking a card opens it read-only.

2. **Upload Policy & Test Grounded Citations**
   - Click **Policy Doc** in the navbar and upload `sample_data/hiring_policy.md`.
   - In the right-hand **ATS Copilot** drawer, click **"Summarize our hiring policy"** or ask **"Who has the shortest notice period?"**.
   - Verify responses include inline blue citation badges (`[Policy: hiring_policy.md]`, `[Candidate: ...]`), and out-of-scope questions (e.g., *"What is the CEO's favorite color?"*) return an honest *"I do not know."*

3. **Test Viewer Permission Blocks**
   - Flip the navbar role toggle to **Viewer**.
   - Notice write buttons (**New Job**, **Add Candidate**, **Import CSV**) and card stage dropdowns disable immediately.
   - Ask Copilot *"Move Marcus Chen to Offer"* — the backend checks `x-user-role: Viewer` and blocks the write with `403 Forbidden`.

4. **Test Recruiter Approval-Gated Actions**
   - Flip the toggle back to **Recruiter** and ask Copilot *"Move Marcus Chen to Offer"*.
   - Copilot returns a **Pending Action Approval** card without mutating MongoDB yet. Click **Approve** to hit `POST /api/chat/execute-action` and watch Marcus Chen's card move to **Offer** on the Kanban board.
