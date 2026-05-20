const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    type: { type: String, enum: ['Weekly', 'Monthly', 'Branch', 'Low Activity'], required: true },
    generatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    summary: String,
    metrics: Object,
    rows: [Object]
  },
  { timestamps: true }
);

module.exports = mongoose.model('Report', reportSchema);
