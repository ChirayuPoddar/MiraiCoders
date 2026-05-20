const mongoose = require('mongoose');

const contestHistorySchema = new mongoose.Schema(
  {
    platform: { type: String, enum: ['LeetCode', 'Codeforces'], required: true },
    name: String,
    rank: Number,
    rating: Number,
    ratingChange: Number,
    problemsSolved: Number,
    totalProblems: Number,
    date: Date
  },
  { _id: false }
);

const activitySchema = new mongoose.Schema(
  {
    date: Date,
    count: Number,
    platform: String
  },
  { _id: false }
);

const studentProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    usn: { type: String, required: true, unique: true, uppercase: true, trim: true },
    branch: { type: String, required: true },
    campus: { type: String, enum: ['Rathinam', 'Hi-Tech'], default: 'Rathinam' },
    year: { type: Number, required: true, min: 1, max: 4 },
    leetcodeUsername: { type: String, trim: true },
    codeforcesUsername: { type: String, trim: true },
    leetcode: {
      solved: { type: Number, default: 0 },
      easy: { type: Number, default: 0 },
      medium: { type: Number, default: 0 },
      hard: { type: Number, default: 0 },
      contestRating: { type: Number, default: 0 },
      ranking: { type: Number, default: 0 },
      contributionPoints: { type: Number, default: 0 },
      reputation: { type: Number, default: 0 },
      topPercentage: { type: Number, default: 0 },
      attendedContests: { type: Number, default: 0 },
      submissionCalendar: { type: Map, of: Number, default: {} },
      recentSubmissions: [Object],
      badges: [Object],
      skills: [Object],
      ratingHistory: [contestHistorySchema]
    },
    codeforces: {
      rating: { type: Number, default: 0 },
      maxRating: { type: Number, default: 0 },
      rank: { type: String, default: 'unrated' },
      maxRank: { type: String, default: 'unrated' },
      contests: { type: Number, default: 0 },
      solved: { type: Number, default: 0 },
      ratingHistory: [contestHistorySchema],
      recentSubmissions: [Object],
      submissionStats: {
        accepted: { type: Number, default: 0 },
        attempted: { type: Number, default: 0 }
      }
    },
    combinedScore: { type: Number, default: 0 },
    streak: { type: Number, default: 0 },
    goals: {
      weeklyProblems: { type: Number, default: 10 },
      targetRating: { type: Number, default: 1600 }
    },
    skillTags: [{ type: String }],
    contestHistory: [contestHistorySchema],
    activityLogs: [activitySchema],
    cachedAnalytics: Object,
    syncStatus: {
      leetcode: {
        source: { type: String, enum: ['live', 'cache', 'fallback', 'none'], default: 'none' },
        ok: { type: Boolean, default: false },
        message: String,
        syncedAt: Date
      },
      codeforces: {
        source: { type: String, enum: ['live', 'cache', 'fallback', 'none'], default: 'none' },
        ok: { type: Boolean, default: false },
        message: String,
        syncedAt: Date
      }
    },
    lastSyncedAt: Date
  },
  { timestamps: true }
);

module.exports = mongoose.model('StudentProfile', studentProfileSchema);
