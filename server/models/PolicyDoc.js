import mongoose from 'mongoose';

const policyDocSchema = new mongoose.Schema({
  filename: {
    type: String,
    required: [true, 'Filename is required'],
    trim: true,
  },
  content: {
    type: String,
    required: [true, 'Policy document content is required'],
  },
  uploadedAt: {
    type: Date,
    default: Date.now,
  },
});

const PolicyDoc = mongoose.model('PolicyDoc', policyDocSchema);

export default PolicyDoc;
