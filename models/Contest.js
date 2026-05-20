const mongoose = require('mongoose');

const contestSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    platform: { type: String, enum: ['LeetCode', 'Codeforces'], required: true },
    startTime: Date,
    durationSeconds: Number,
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'StudentProfile' }],
    topRankers: [
      {
        student: { type: mongoose.Schema.Types.ObjectId, ref: 'StudentProfile' },
        rank: Number,
        ratingChange: Number
      }
    ]
  },
  { timestamps: true }
);

module.exports = mongoose.model('Contest', contestSchema);
