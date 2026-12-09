import express from 'express';
import multer from 'multer';
import Candidate from '../models/Candidate.js';
import Job from '../models/Job.js';
import { blockViewerWrites } from '../middleware/roleGuard.js';
import { parseAndCleanCandidateCsv } from '../utils/csvCleaner.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

const POPULATE_JOB = {
  path: 'jobId',
  select: 'title department location status',
};

const handleWriteError = (res, error) => {
  if (error.code === 11000) {
    return res.status(409).json({ error: 'A candidate with this email already exists.' });
  }
  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({ error: error.message });
  }
  return res.status(500).json({ error: error.message });
};

// GET /api/candidates - List all candidates with populated jobId
router.get('/', async (req, res) => {
  try {
    const filter = {};
    if (req.query.stage) filter.stage = req.query.stage;
    if (req.query.jobId) filter.jobId = req.query.jobId;

    const candidates = await Candidate.find(filter)
      .populate(POPULATE_JOB)
      .sort({ createdAt: -1 });

    res.json(candidates);
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: error.message });
  }
});

// POST /api/candidates/import-csv - Import and clean candidates from CSV
router.post('/import-csv', blockViewerWrites, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'CSV file is required (field name: "file").' });
    }

    const { validRows, skipped: parseSkipped, cleaningLog } = parseAndCleanCandidateCsv(
      req.file.buffer
    );

    let imported = 0;
    let updated = 0;
    let skipped = parseSkipped;

    const existingJobs = await Job.find().lean();
    const jobMap = new Map(
      existingJobs.map((j) => [j.title.trim().toLowerCase(), j._id])
    );

    for (const row of validRows) {
      const { rowNum, jobTitle, ...rowData } = row;
      try {
        const updatePayload = { ...rowData };
        if (req.body?.jobId) {
          updatePayload.jobId = req.body.jobId;
        } else if (jobTitle) {
          const key = jobTitle.trim().toLowerCase();
          let matchedJobId = jobMap.get(key);
          if (!matchedJobId) {
            const createdJob = await Job.create({
              title: jobTitle,
              department: 'General',
              location: 'Remote',
              status: 'Open',
            });
            matchedJobId = createdJob._id;
            jobMap.set(key, matchedJobId);
            cleaningLog.push(
              `Row ${rowNum} (${rowData.email}): auto-created job "${createdJob.title}".`
            );
          }
          updatePayload.jobId = matchedJobId;
        }

        const result = await Candidate.findOneAndUpdate(
          { email: rowData.email },
          { $set: updatePayload },
          {
            upsert: true,
            returnDocument: 'after',
            includeResultMetadata: true,
            runValidators: true,
          }
        );

        if (result.lastErrorObject?.updatedExisting) {
          updated += 1;
          cleaningLog.push(
            `Row ${rowNum} (${rowData.email}): already existed in database, updated.`
          );
        } else {
          imported += 1;
        }
      } catch (rowError) {
        skipped += 1;
        cleaningLog.push(`Skipped Row ${rowNum} (${rowData.email}): ${rowError.message}`);
      }
    }

    res.json({ imported, updated, skipped, cleaningLog });
  } catch (error) {
    res.status(400).json({ error: `Failed to parse CSV: ${error.message}` });
  }
});

// POST /api/candidates - Create a new candidate
router.post('/', blockViewerWrites, async (req, res) => {
  try {
    const candidate = await Candidate.create(req.body);
    await candidate.populate(POPULATE_JOB);
    res.status(201).json(candidate);
  } catch (error) {
    handleWriteError(res, error);
  }
});

// PATCH /api/candidates/:id/stage - Move candidate between hiring stages
router.patch('/:id/stage', blockViewerWrites, async (req, res) => {
  try {
    const { stage } = req.body;
    if (!stage) {
      return res.status(400).json({ error: 'Stage is required' });
    }

    const candidate = await Candidate.findByIdAndUpdate(
      req.params.id,
      { stage },
      { returnDocument: 'after', runValidators: true }
    ).populate(POPULATE_JOB);

    if (!candidate) {
      return res.status(404).json({ error: 'Candidate not found' });
    }

    res.json(candidate);
  } catch (error) {
    handleWriteError(res, error);
  }
});

// Shared handler for PUT and PATCH /api/candidates/:id
const updateCandidate = async (req, res) => {
  try {
    const candidate = await Candidate.findByIdAndUpdate(
      req.params.id,
      req.body,
      { returnDocument: 'after', runValidators: true }
    ).populate(POPULATE_JOB);

    if (!candidate) {
      return res.status(404).json({ error: 'Candidate not found' });
    }

    res.json(candidate);
  } catch (error) {
    handleWriteError(res, error);
  }
};

router.put('/:id', blockViewerWrites, updateCandidate);
router.patch('/:id', blockViewerWrites, updateCandidate);

// DELETE /api/candidates/:id - Delete a candidate
router.delete('/:id', blockViewerWrites, async (req, res) => {
  try {
    const candidate = await Candidate.findByIdAndDelete(req.params.id);

    if (!candidate) {
      return res.status(404).json({ error: 'Candidate not found' });
    }

    res.json({ message: 'Candidate deleted', id: candidate._id });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: error.message });
  }
});

export default router;
