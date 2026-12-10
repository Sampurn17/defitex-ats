# Defitex ATS

Defitex ATS is a single-recruiter Applicant Tracking System with a warm, minimalist candidate list and a floating AI hiring copilot. It combines **Messy CSV Sanitization**, a **Grounded Policy/DB RAG Chatbot** (`gemini-3.5-flash-lite`), and **Approval-Gated AI Actions**.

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

1. **Import Messy CSV & Manage Candidates**
   - Click **Import CSV** in the top-right navbar, select `sample_data/messy_candidates.csv`, and click **Upload & Clean CSV**.
   - Verify the modal displays **Imported / Updated / Skipped** counts and a detailed `cleaningLog` (trimming spaces, Title-Casing names, lowercasing emails, normalizing stages, converting notice periods like `"immediate"` / `"15 days"` to numbers, upserting duplicate emails, and skipping rows with missing emails, rejected stages, or non-existent jobs).
   - Use the search bar to filter by name, email, skills, or role.
   - Click any candidate row to open **Edit Candidate**, use the inline stage dropdown (`Applied`, `Screening`, `Interview`, `Offer`), or click **Reject & Delete** (with inline confirmation) to remove a candidate from MongoDB.

2. **Upload Policy & Test Grounded Citations**
   - Click **Policy** in the navbar and upload `sample_data/hiring_policy.md`.
   - Click the floating **ATS Copilot** button in the bottom-right corner and ask *"Summarize our hiring policy"* or *"Who has the shortest notice period?"*.
   - Verify responses include inline citation badges (`[Policy: hiring_policy.md]`, `[Candidate: ...]`), and out-of-scope questions return an honest *"I do not know."*

3. **Test Approval-Gated AI Actions**
   - Ask Copilot *"Move Marcus Chen to Offer"*, *"Update Alice Morgan's notice period to 10 days"*, or *"Reject and delete Samir Patel"*.
   - Copilot returns a **Pending Action Approval** card without mutating MongoDB yet. Click **Approve** to hit `POST /api/chat/execute-action` and watch the candidate list update immediately.
