const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'StudentProfile', required: true },
    platform: { type: String, enum: ['LeetCode', 'Codeforces', 'System'], default: 'System' },
    type: { type: String, required: true },
    title: { type: String, required: true },
    meta: Object,
    occurredAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Activity', activitySchema);
