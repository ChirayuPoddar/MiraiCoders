const StudentProfile = require('../models/StudentProfile');
const { enrichScores } = require('../services/analyticsService');
const { validateLeetCodeUsername } = require('../services/leetcodeService');
const { validateCodeforcesHandle } = require('../services/codeforcesService');
const { syncStudentProfile } = require('../services/syncService');

exports.leaderboard = async (req, res, next) => {
  try {
    res.json(enrichScores(await StudentProfile.find().populate('user').lean()));
  } catch (error) {
    next(error);
  }
};

exports.compare = async (req, res, next) => {
  try {
    const profiles = enrichScores(await StudentProfile.find({ _id: { $in: [req.query.a, req.query.b] } }).populate('user').lean());
    res.json(profiles);
  } catch (error) {
    next(error);
  }
};

exports.sync = async (req, res, next) => {
  try {
    const profile = await StudentProfile.findById(req.params.id);
    if (!profile) return res.status(404).json({ message: 'Student not found' });
    const synced = await syncStudentProfile(profile._id, { force: true });
    return res.json({ message: 'Synced', profile: synced });
  } catch (error) {
    return next(error);
  }
};

exports.validateHandles = async (req, res) => {
  const response = {};
  if (req.query.leetcode) {
    try {
      response.leetcode = await validateLeetCodeUsername(req.query.leetcode);
    } catch (error) {
      response.leetcode = { valid: false, message: error.message };
    }
  }
  if (req.query.codeforces) {
    try {
      response.codeforces = await validateCodeforcesHandle(req.query.codeforces);
    } catch (error) {
      response.codeforces = { valid: false, message: error.message };
    }
  }
  res.json(response);
};
