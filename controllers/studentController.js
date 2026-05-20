const StudentProfile = require('../models/StudentProfile');
const { studentAnalytics, enrichScores } = require('../services/analyticsService');
const { fetchUpcomingContests } = require('../services/codeforcesService');
const { syncStudentProfile } = require('../services/syncService');
const { validateLeetCodeUsername } = require('../services/leetcodeService');
const { validateCodeforcesHandle } = require('../services/codeforcesService');

async function currentProfile(req) {
  let profile = await StudentProfile.findOne({ user: req.session.user.id }).populate('user');
  if (!profile) {
    profile = await StudentProfile.create({
      user: req.session.user.id,
      usn: `MCT${String(req.session.user.id).slice(-6).toUpperCase()}`,
      branch: 'CSE',
      year: 1,
      leetcodeUsername: '',
      codeforcesUsername: '',
      skillTags: [],
      syncStatus: {
        leetcode: {
          source: 'none',
          ok: false,
          message: 'Add a LeetCode handle and sync to load live data.'
        },
        codeforces: {
          source: 'none',
          ok: false,
          message: 'Add a Codeforces handle and sync to load live data.'
        }
      }
    });
    profile = await profile.populate('user');
  }
  const plain = profile.toObject();
  if (!plain.user) {
    plain.user = {
      _id: req.session.user.id,
      name: req.session.user.name,
      email: req.session.user.email,
      avatar: req.session.user.avatar
    };
  }
  return plain;
}

exports.dashboard = async (req, res, next) => {
  try {
    const profile = await currentProfile(req);
    const peers = enrichScores(await StudentProfile.find().populate('user').lean());
    const analytics = studentAnalytics(profile);
    const rank = peers.find((p) => String(p._id) === String(profile._id))?.globalRank || peers.length || 1;
    res.render('student/dashboard', { title: 'Student Dashboard', profile, analytics, rank, peers: peers.slice(0, 5) });
  } catch (error) {
    next(error);
  }
};

exports.profile = async (req, res, next) => {
  try {
    res.render('student/profile', { title: 'Profile', profile: await currentProfile(req) });
  } catch (error) {
    next(error);
  }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const { leetcodeUsername, codeforcesUsername, weeklyProblems, targetRating } = req.body;
    if (leetcodeUsername) {
      const leetcode = await validateLeetCodeUsername(leetcodeUsername);
      if (!leetcode.valid) {
        req.flash('error', `LeetCode handle was not saved: ${leetcode.message}`);
        return res.redirect('/student/profile');
      }
    }
    if (codeforcesUsername) {
      const codeforces = await validateCodeforcesHandle(codeforcesUsername);
      if (!codeforces.valid) {
        req.flash('error', `Codeforces handle was not saved: ${codeforces.message}`);
        return res.redirect('/student/profile');
      }
    }
    let profile = await StudentProfile.findOneAndUpdate(
      { user: req.session.user.id },
      { leetcodeUsername, codeforcesUsername, goals: { weeklyProblems, targetRating } }
    );
    if (!profile) {
      await currentProfile(req);
      profile = await StudentProfile.findOneAndUpdate(
        { user: req.session.user.id },
        { leetcodeUsername, codeforcesUsername, goals: { weeklyProblems, targetRating } }
      );
    }
    const synced = await syncStudentProfile(profile._id, { force: true });
    const fallback = synced.syncStatus?.leetcode?.source === 'fallback' || synced.syncStatus?.codeforces?.source === 'fallback';
    req.flash(fallback ? 'error' : 'success', fallback ? 'Profile saved, but one service is using cached/fallback data.' : 'Profile updated and live handles synced.');
    res.redirect('/student/profile');
  } catch (error) {
    req.flash('error', `Handle validation failed: ${error.message}`);
    res.redirect('/student/profile');
  }
};

exports.contests = async (req, res, next) => {
  try {
    const profile = await currentProfile(req);
    const upcoming = await fetchUpcomingContests();
    res.render('student/contests', { title: 'Contests', profile, upcoming });
  } catch (error) {
    next(error);
  }
};

exports.analytics = async (req, res, next) => {
  try {
    const profile = await currentProfile(req);
    res.render('student/analytics', { title: 'Analytics', profile, analytics: studentAnalytics(profile) });
  } catch (error) {
    next(error);
  }
};

exports.settings = async (req, res, next) => {
  try {
    res.render('student/settings', { title: 'Settings', profile: await currentProfile(req) });
  } catch (error) {
    next(error);
  }
};

exports.compare = async (req, res, next) => {
  try {
    const profiles = enrichScores(await StudentProfile.find().populate('user').lean());
    const profile = await currentProfile(req);
    const me = profiles.find((p) => String(p.user._id) === req.session.user.id) || profile;
    const peer = profiles.find((p) => String(p._id) === req.query.peer) || profiles.find((p) => String(p._id) !== String(me._id)) || me;
    res.render('student/compare', { title: 'Compare', profiles, a: me, b: peer });
  } catch (error) {
    next(error);
  }
};

exports.sync = async (req, res, next) => {
  try {
    const profile = await StudentProfile.findOne({ user: req.session.user.id });
    if (!profile) {
      req.flash('error', 'Student profile not found.');
      return res.redirect('/student/dashboard');
    }
    const synced = await syncStudentProfile(profile._id, { force: true });
    const fallback = synced.syncStatus?.leetcode?.source === 'fallback' || synced.syncStatus?.codeforces?.source === 'fallback';
    req.flash(fallback ? 'error' : 'success', fallback ? 'Sync finished with cached/fallback data.' : 'Live data synced.');
    return res.redirect('/student/dashboard');
  } catch (error) {
    return next(error);
  }
};
