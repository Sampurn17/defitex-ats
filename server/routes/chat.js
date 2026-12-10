import express from 'express';
import { GoogleGenAI, Type } from '@google/genai';
import Job from '../models/Job.js';
import Candidate from '../models/Candidate.js';
import PolicyDoc from '../models/PolicyDoc.js';

const router = express.Router();

const getModelName = () => process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const VALID_STAGES = ['Applied', 'Screening', 'Interview', 'Offer'];

const ATS_TOOLS = [
  {
    functionDeclarations: [
      {
        name: 'update_candidate_stage',
        description:
          'Propose moving a candidate to a new active hiring stage (Applied, Screening, Interview, or Offer).',
        parameters: {
          type: Type.OBJECT,
          properties: {
            candidateId: {
              type: Type.STRING,
              description: 'The MongoDB _id of the candidate from the live candidates list.',
            },
            candidateName: {
              type: Type.STRING,
              description: 'The full name of the candidate.',
            },
            newStage: {
              type: Type.STRING,
              enum: VALID_STAGES,
              description: 'The target hiring stage.',
            },
          },
          required: ['candidateName', 'newStage'],
        },
      },
      {
        name: 'update_candidate_notice_period',
        description: "Propose updating a candidate's notice period in days.",
        parameters: {
          type: Type.OBJECT,
          properties: {
            candidateId: {
              type: Type.STRING,
              description: 'The MongoDB _id of the candidate from the live candidates list.',
            },
            candidateName: {
              type: Type.STRING,
              description: 'The full name of the candidate.',
            },
            noticePeriodDays: {
              type: Type.NUMBER,
              description: 'The updated notice period in days (non-negative integer).',
            },
          },
          required: ['candidateName', 'noticePeriodDays'],
        },
      },
      {
        name: 'reject_and_delete_candidate',
        description:
          'Propose rejecting and permanently deleting a candidate from the database.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            candidateId: {
              type: Type.STRING,
              description: 'The MongoDB _id of the candidate from the live candidates list.',
            },
            candidateName: {
              type: Type.STRING,
              description: 'The full name of the candidate to reject and delete.',
            },
          },
          required: ['candidateName'],
        },
      },
    ],
  },
];

const getUserRole = (req) => req.get('x-user-role')?.trim().toLowerCase() || '';

const buildContextBlock = (jobs, candidates, policy) => {
  const jobsText =
    jobs.length > 0
      ? jobs
          .map(
            (j) =>
              `- [ID: ${j._id}] ${j.title} | Department: ${j.department} | Location: ${j.location} | Status: ${j.status}`
          )
          .join('\n')
      : 'None';

  const candidatesText =
    candidates.length > 0
      ? candidates
          .map((c) => {
            const roleTitle = c.jobId?.title || 'Unassigned';
            const skills = c.skills?.length ? c.skills.join(', ') : 'None listed';
            const notes = c.notes || 'None';
            return `- [ID: ${c._id}] Name: ${c.name} | Email: ${c.email} | Phone: ${c.phone || 'N/A'} | Role: ${roleTitle} | Stage: ${c.stage} | Notice Period: ${c.noticePeriodDays} days | Skills: ${skills} | Notes: ${notes}`;
          })
          .join('\n')
      : 'None';

  const policyText = policy
    ? `Filename: ${policy.filename} (Uploaded: ${policy.uploadedAt?.toISOString()})\n${policy.content}`
    : 'No hiring policy document is currently uploaded.';

  return `=== LIVE JOBS (${jobs.length}) ===
${jobsText}

=== LIVE CANDIDATES (${candidates.length}) ===
${candidatesText}

=== LATEST HIRING POLICY ===
${policyText}`;
};

const findCandidateFromArgs = (candidates, args = {}) => {
  if (args.candidateId) {
    const byId = candidates.find((c) => String(c._id) === String(args.candidateId));
    if (byId) return byId;
  }
  if (args.candidateName) {
    const target = args.candidateName.trim().toLowerCase();
    const exact = candidates.find((c) => c.name.trim().toLowerCase() === target);
    if (exact) return exact;
    return candidates.find((c) => c.name.trim().toLowerCase().includes(target)) || null;
  }
  return null;
};

// POST /api/chat - Ask questions or propose candidate updates via Gemini function calling
router.post('/', async (req, res) => {
  try {
    const userMessage = (req.body?.message ?? req.body?.prompt ?? '').toString().trim();
    if (!userMessage) {
      return res.status(400).json({ error: 'Message is required.' });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
    }

    const [jobs, candidates, latestPolicy] = await Promise.all([
      Job.find().sort({ createdAt: -1 }).lean(),
      Candidate.find().populate('jobId', 'title department location status').sort({ createdAt: -1 }).lean(),
      PolicyDoc.findOne().sort({ uploadedAt: -1 }).lean(),
    ]);

    const contextBlock = buildContextBlock(jobs, candidates, latestPolicy);

    const systemInstruction = [
      'You are the Defitex ATS assistant.',
      'Answer questions ONLY using the live database records (Jobs, Candidates) and the Latest Hiring Policy provided below.',
      'Cite your sources inline whenever referencing a candidate or policy using [Candidate: Name] or [Policy: Filename].',
      'Write in plain text only. Never use LaTeX or math notation (such as $\\le$, $\\ge$, or $...$); use plain text like <=, >=, or words instead.',
      'If the answer is not present in the provided database records or policy document, straight-up say you do not know—do not guess or invent information.',
      'If the user asks to update a candidate stage or notice period, call the appropriate tool.',
      '',
      contextBlock,
    ].join('\n');

    const modelName = getModelName();
    const rawHistory = Array.isArray(req.body?.history) ? req.body.history.slice(-6) : [];
    const contents = rawHistory
      .filter(
        (item) =>
          item &&
          (item.role === 'user' || item.role === 'assistant') &&
          typeof item.text === 'string' &&
          item.text.trim().length > 0
      )
      .map((item) => ({
        role: item.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: item.text.trim().slice(0, 2000) }],
      }));

    contents.push({
      role: 'user',
      parts: [{ text: userMessage.slice(0, 2000) }],
    });

    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: modelName,
      config: {
        systemInstruction,
        tools: ATS_TOOLS,
      },
      contents,
    });

    const functionCall = response.functionCalls?.[0];
    if (functionCall) {
      const args = functionCall.args || {};
      const matchedCandidate = findCandidateFromArgs(candidates, args);

      if (!matchedCandidate) {
        return res.json({
          reply: `I could not find a candidate matching "${args.candidateName || args.candidateId || 'unknown'}" in the database.`,
          model: modelName,
          actionProposal: null,
        });
      }

      if (functionCall.name === 'update_candidate_stage') {
        const summary = `Move ${matchedCandidate.name} from "${matchedCandidate.stage}" to "${args.newStage}"`;
        return res.json({
          reply: `I've prepared a pending action: ${summary}. Please approve to apply this change.`,
          model: modelName,
          actionProposal: {
            type: 'update_candidate_stage',
            candidateId: String(matchedCandidate._id),
            candidateName: matchedCandidate.name,
            currentStage: matchedCandidate.stage,
            newStage: args.newStage,
            summary,
          },
        });
      }

      if (functionCall.name === 'update_candidate_notice_period') {
        const days = Math.max(0, Math.round(Number(args.noticePeriodDays)));
        const summary = `Update ${matchedCandidate.name}'s notice period from ${matchedCandidate.noticePeriodDays} days to ${days} days`;
        return res.json({
          reply: `I've prepared a pending action: ${summary}. Please approve to apply this change.`,
          model: modelName,
          actionProposal: {
            type: 'update_candidate_notice_period',
            candidateId: String(matchedCandidate._id),
            candidateName: matchedCandidate.name,
            currentNoticePeriodDays: matchedCandidate.noticePeriodDays,
            noticePeriodDays: days,
            summary,
          },
        });
      }

      if (functionCall.name === 'reject_and_delete_candidate') {
        const summary = `Reject and permanently delete ${matchedCandidate.name} from the database`;
        return res.json({
          reply: `I've prepared a pending action: ${summary}. Please approve to permanently remove this candidate.`,
          model: modelName,
          actionProposal: {
            type: 'reject_and_delete_candidate',
            candidateId: String(matchedCandidate._id),
            candidateName: matchedCandidate.name,
            summary,
          },
        });
      }
    }

    res.json({
      reply: response.text || '',
      model: modelName,
      actionProposal: null,
    });
  } catch (error) {
    res.status(500).json({ error: `Chat request failed: ${error.message}` });
  }
});

// POST /api/chat/execute-action - Execute an approved actionProposal
router.post('/execute-action', async (req, res) => {
  try {
    const { type, candidateId, newStage, noticePeriodDays } = req.body || {};

    if (!type || !candidateId) {
      return res.status(400).json({ error: 'Action type and candidateId are required.' });
    }

    if (type === 'reject_and_delete_candidate') {
      const deleted = await Candidate.findByIdAndDelete(candidateId);
      if (!deleted) {
        return res.status(404).json({ error: 'Candidate not found.' });
      }
      return res.json({
        success: true,
        message: `Rejected and deleted ${deleted.name}.`,
        deletedId: String(deleted._id),
      });
    }

    let updateFields;
    if (type === 'update_candidate_stage') {
      if (!VALID_STAGES.includes(newStage)) {
        return res.status(400).json({ error: `Invalid stage. Must be one of: ${VALID_STAGES.join(', ')}` });
      }
      updateFields = { stage: newStage };
    } else if (type === 'update_candidate_notice_period') {
      const parsedDays = Number(noticePeriodDays);
      if (Number.isNaN(parsedDays) || parsedDays < 0) {
        return res.status(400).json({ error: 'noticePeriodDays must be a non-negative number.' });
      }
      updateFields = { noticePeriodDays: Math.round(parsedDays) };
    } else {
      return res.status(400).json({ error: `Unsupported action type: ${type}` });
    }

    const updatedCandidate = await Candidate.findByIdAndUpdate(
      candidateId,
      updateFields,
      { returnDocument: 'after', runValidators: true }
    ).populate('jobId', 'title department location status');

    if (!updatedCandidate) {
      return res.status(404).json({ error: 'Candidate not found.' });
    }

    res.json({
      success: true,
      message: `Action "${type}" executed for ${updatedCandidate.name}.`,
      candidate: updatedCandidate,
    });
  } catch (error) {
    if (error.name === 'CastError' || error.name === 'ValidationError') {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: `Failed to execute action: ${error.message}` });
  }
});

export default router;
