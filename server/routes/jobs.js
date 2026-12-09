import express from 'express';
import Job from '../models/Job.js';
import { blockViewerWrites } from '../middleware/roleGuard.js';

const router = express.Router();

// GET /api/jobs - List all jobs
router.get('/', async (req, res) => {
  try {
    const filter = {};
    if (req.query.status) {
      filter.status = req.query.status;
    }

    const jobs = await Job.find(filter).sort({ createdAt: -1 });
    res.json(jobs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/jobs - Create a new job
router.post('/', blockViewerWrites, async (req, res) => {
  try {
    const { title, department, location, status } = req.body;
    const job = await Job.create({ title, department, location, status });
    res.status(201).json(job);
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: error.message });
  }
});

// Shared handler for PUT and PATCH /api/jobs/:id
const updateJob = async (req, res) => {
  try {
    const { title, department, location, status } = req.body;
    const updates = {};
    if (title !== undefined) updates.title = title;
    if (department !== undefined) updates.department = department;
    if (location !== undefined) updates.location = location;
    if (status !== undefined) updates.status = status;

    const job = await Job.findByIdAndUpdate(req.params.id, updates, {
      returnDocument: 'after',
      runValidators: true,
    });

    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    res.json(job);
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: error.message });
  }
};

router.put('/:id', blockViewerWrites, updateJob);
router.patch('/:id', blockViewerWrites, updateJob);

export default router;
