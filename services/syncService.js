const StudentProfile = require('../models/StudentProfile');
const Activity = require('../models/Activity');
const { fetchLeetCodeStats } = require('./leetcodeService');
const { fetchCodeforcesStats } = require('./codeforcesService');
const { calculateCombinedScore } = require('../utils/calculateRank');

function mergeContestHistory(leetcodeHistory = [], codeforcesHistory = []) {
  return [...leetcodeHistory, ...codeforcesHistory]
    .filter(Boolean)
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 60);
}

function buildSyncStatus(result, platform) {
  return {
    source: result.source || 'fallback',
    ok: Boolean(result.ok),
    message: result.message || `${platform} sync completed.`,
    syncedAt: result.fetchedAt || new Date()
  };
}

exports.syncStudentProfile = async (profileId, options = {}) => {
  const profile = await StudentProfile.findById(profileId);
  if (!profile) throw new Error('Student profile not found.');

  const [leetcodeResult, codeforcesResult] = await Promise.all([
    fetchLeetCodeStats(profile.leetcodeUsername, { force: options.force, cachedProfile: profile }),
    fetchCodeforcesStats(profile.codeforcesUsername, { force: options.force, cachedProfile: profile })
  ]);

  profile.leetcode = {
    ...profile.leetcode,
    ...leetcodeResult.stats
  };
  profile.codeforces = {
    ...profile.codeforces,
    ...codeforcesResult.stats
  };
  profile.activityLogs = leetcodeResult.activityLogs || profile.activityLogs || [];
  profile.streak = leetcodeResult.streak || 0;
  profile.skillTags = (leetcodeResult.stats?.skills || [])
    .map((skill) => skill.tagName)
    .filter(Boolean)
    .slice(0, 8);
  profile.contestHistory = mergeContestHistory(leetcodeResult.stats?.ratingHistory, codeforcesResult.history);
  profile.combinedScore = calculateCombinedScore(profile);
  profile.syncStatus = {
    leetcode: buildSyncStatus(leetcodeResult, 'LeetCode'),
    codeforces: buildSyncStatus(codeforcesResult, 'Codeforces')
  };
  profile.cachedAnalytics = {
    sourceSummary: [profile.syncStatus.leetcode.source, profile.syncStatus.codeforces.source],
    syncedAt: new Date()
  };
  profile.lastSyncedAt = new Date();
  await profile.save();

  await Activity.create({
    student: profile._id,
    platform: 'System',
    type: 'sync',
    title: `Synced ${profile.leetcodeUsername || 'LeetCode'} and ${profile.codeforcesUsername || 'Codeforces'}`,
    meta: {
      leetcode: profile.syncStatus.leetcode,
      codeforces: profile.syncStatus.codeforces
    }
  });

  return profile;
};

exports.syncAllStudents = async (options = {}) => {
  const staleCutoff = new Date(Date.now() - 6 * 60 * 60 * 1000);
  const filter = options.force ? {} : { $or: [{ lastSyncedAt: { $exists: false } }, { lastSyncedAt: { $lte: staleCutoff } }] };
  if (options.campus) filter.campus = options.campus;
  const profiles = await StudentProfile.find(filter).select('_id user leetcodeUsername codeforcesUsername lastSyncedAt');
  const results = [];
  for (const profile of profiles) {
    try {
      const synced = await exports.syncStudentProfile(profile._id, options);
      results.push({ id: profile._id, ok: true, syncedAt: synced.lastSyncedAt });
    } catch (error) {
      results.push({ id: profile._id, ok: false, message: error.message });
    }
  }
  return results;
};

exports.needsSync = (profile) => {
  if (!profile?.lastSyncedAt) return true;
  return Date.now() - new Date(profile.lastSyncedAt).getTime() > 6 * 60 * 60 * 1000;
};
