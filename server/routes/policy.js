import path from 'path';
import express from 'express';
import multer from 'multer';
import { PDFParse } from 'pdf-parse';
import PolicyDoc from '../models/PolicyDoc.js';
import { blockViewerWrites } from '../middleware/roleGuard.js';

const router = express.Router();

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.md', '.txt']);

const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return cb(new Error('Only .pdf, .md, and .txt files are allowed.'));
    }
    return cb(null, true);
  },
});

const uploadSingleFile = (req, res, next) => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message });
    }
    return next();
  });
};

const extractPolicyText = async (file) => {
  const ext = path.extname(file.originalname).toLowerCase();

  if (ext === '.pdf') {
    const parser = new PDFParse({ data: file.buffer });
    try {
      const result = await parser.getText();
      return (result.text || '').trim();
    } finally {
      await parser.destroy();
    }
  }

  return file.buffer.toString('utf8').trim();
};

// GET /api/policy - Fetch the most recently uploaded hiring policy
router.get('/', async (req, res) => {
  try {
    const policy = await PolicyDoc.findOne().sort({ uploadedAt: -1 });
    res.json(policy);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

const handlePolicyUpload = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Policy file is required (field name: "file").' });
    }

    const content = await extractPolicyText(req.file);
    if (!content) {
      return res.status(400).json({ error: 'Uploaded policy file contains no readable text.' });
    }

    const policy = await PolicyDoc.create({
      filename: req.file.originalname,
      content,
      uploadedAt: new Date(),
    });

    res.status(201).json(policy);
  } catch (error) {
    res.status(500).json({ error: `Failed to process policy file: ${error.message}` });
  }
};

// POST /api/policy and POST /api/policy/upload - Upload a hiring policy (.pdf, .md, .txt)
router.post('/', blockViewerWrites, uploadSingleFile, handlePolicyUpload);
router.post('/upload', blockViewerWrites, uploadSingleFile, handlePolicyUpload);

export default router;
