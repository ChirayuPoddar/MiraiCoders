const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const Report = require('../models/Report');
const Contest = require('../models/Contest');
const { dashboardMetrics, enrichScores, contestTrend } = require('../services/analyticsService');
const { fetchUpcomingContests } = require('../services/codeforcesService');
const { syncStudentProfile } = require('../services/syncService');
const { syncAllStudents } = require('../services/syncService');
const { buildSummaryReport, toCsv } = require('../utils/generateReport');

async function profilesQuery(query = {}) {
  const filter = {};
  if (query.branch) filter.branch = query.branch;
  if (query.campus) filter.campus = query.campus;
  if (query.year) filter.year = Number(query.year);
  const profiles = await StudentProfile.find(filter).populate('user').lean();
  if (!query.q) return profiles;
  const needle = query.q.toLowerCase();
  return profiles.filter((p) =>
    [p.user?.name, p.user?.email, p.usn, p.leetcodeUsername, p.codeforcesUsername]
      .filter(Boolean)
      .some((v) => v.toLowerCase().includes(needle))
  );
}

exports.dashboard = async (req, res, next) => {
  try {
    const metrics = await dashboardMetrics();
    res.render('admin/dashboard', { title: 'Admin Dashboard', metrics });
  } catch (error) {
    next(error);
  }
};

exports.students = async (req, res, next) => {
  try {
    const profiles = await profilesQuery(req.query);
    res.render('admin/students', { title: 'Students', profiles, query: req.query });
  } catch (error) {
    next(error);
  }
};

exports.manageStudent = async (req, res, next) => {
  try {
    const profile = req.params.id ? await StudentProfile.findById(req.params.id).populate('user') : null;
    res.render('admin/manageStudent', { title: profile ? 'Edit Student' : 'Add Student', profile });
  } catch (error) {
    next(error);
  }
};

exports.saveStudent = async (req, res, next) => {
  try {
    const { name, email, password, usn, branch, campus, year, leetcodeUsername, codeforcesUsername, isActive } = req.body;
    let profile = req.params.id ? await StudentProfile.findById(req.params.id).populate('user') : null;
    if (!profile) {
      const user = await User.create({
        name,
        email,
        password: password || 'student123',
        role: 'Student',
        isActive: isActive === 'on',
        avatar: `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(name)}`
      });
      profile = await StudentProfile.create({
        user: user._id,
        usn,
        branch,
        campus,
        year,
        leetcodeUsername,
        codeforcesUsername,
        skillTags: ['Arrays', 'Graphs', 'DP']
      });
      profile = await syncStudentProfile(profile._id, { force: true });
    } else {
      profile.user.name = name;
      profile.user.email = email;
      profile.user.isActive = isActive === 'on';
      if (password) profile.user.password = password;
      await profile.user.save();
      Object.assign(profile, { usn, branch, campus, year, leetcodeUsername, codeforcesUsername });
      await profile.save();
      profile = await syncStudentProfile(profile._id, { force: true });
    }
    const status = [profile.syncStatus?.leetcode?.message, profile.syncStatus?.codeforces?.message].filter(Boolean).join(' ');
    req.flash('success', `Student record saved. ${status}`);
    res.redirect('/admin/students');
  } catch (error) {
    next(error);
  }
};

exports.deleteStudent = async (req, res, next) => {
  try {
    const profile = await StudentProfile.findById(req.params.id);
    if (profile) {
      await User.findByIdAndDelete(profile.user);
      await StudentProfile.findByIdAndDelete(profile._id);
    }
    req.flash('success', 'Student deleted.');
    res.redirect('/admin/students');
  } catch (error) {
    next(error);
  }
};

exports.leaderboard = async (req, res, next) => {
  try {
    const profiles = enrichScores(await profilesQuery(req.query));
    res.render('admin/leaderboard', { title: 'Leaderboard', profiles, query: req.query });
  } catch (error) {
    next(error);
  }
};

exports.compare = async (req, res, next) => {
  try {
    const profiles = enrichScores(await StudentProfile.find().populate('user').lean());
    if (profiles.length === 0) {
      req.flash('error', 'No students found to compare. Add students first.');
      return res.redirect('/admin/students');
    }
    const a = profiles.find((p) => String(p._id) === req.query.a) || profiles[0];
    const b = profiles.find((p) => String(p._id) === req.query.b) || profiles[1] || profiles[0];
    res.render('admin/compare', { title: 'Compare Students', profiles, a, b });
  } catch (error) {
    next(error);
  }
};

exports.contests = async (req, res, next) => {
  try {
    const upcoming = await fetchUpcomingContests();
    const contests = await Contest.find().sort({ startTime: -1 }).limit(20).populate('participants').lean();
    const profiles = await StudentProfile.find().lean();
    res.render('admin/contests', { title: 'Contest Analytics', upcoming, contests, trend: contestTrend(profiles) });
  } catch (error) {
    next(error);
  }
};

exports.reports = async (req, res, next) => {
  try {
    const profiles = enrichScores(await StudentProfile.find().populate('user').lean());
    const report = buildSummaryReport(profiles);
    const reports = await Report.find().sort({ createdAt: -1 }).limit(10).lean();
    res.render('admin/reports', { title: 'Reports', report, reports });
  } catch (error) {
    next(error);
  }
};

exports.exportCsv = async (req, res, next) => {
  try {
    const profiles = enrichScores(await StudentProfile.find().populate('user').lean());
    const report = buildSummaryReport(profiles);
    res.header('Content-Type', 'text/csv');
    res.attachment('mirai-codetrack-report.csv');
    res.send(toCsv(report.rows));
  } catch (error) {
    next(error);
  }
};

exports.settings = (req, res) => res.render('admin/settings', { title: 'Settings' });

exports.syncAll = async (req, res, next) => {
  try {
    const { campus } = req.body;
    const results = await syncAllStudents({ force: true, campus });
    const ok = results.filter((result) => result.ok).length;
    req.flash('success', `Manual sync ${campus ? `for ${campus} ` : ''}queued ${results.length} students and refreshed ${ok}.`);
    res.redirect('/admin/settings');
  } catch (error) {
    next(error);
  }
};

exports.syncStudent = async (req, res, next) => {
  try {
    const profile = await syncStudentProfile(req.params.id, { force: true });
    const fallback = profile.syncStatus?.leetcode?.source === 'fallback' || profile.syncStatus?.codeforces?.source === 'fallback';
    req.flash(fallback ? 'error' : 'success', fallback ? 'Sync finished with cached/fallback data. Check handles or API availability.' : 'Student live API data synced.');
    res.redirect('/admin/students');
  } catch (error) {
    next(error);
  }
};

exports.admins = async (req, res, next) => {
  try {
    const admins = await User.find({ role: 'Admin' }).lean();
    res.render('admin/admins', { title: 'Admins', admins });
  } catch (error) {
    next(error);
  }
};

exports.manageAdmin = async (req, res, next) => {
  try {
    const admin = req.params.id ? await User.findById(req.params.id).lean() : null;
    res.render('admin/manageAdmin', { title: admin ? 'Edit Admin' : 'Add Admin', admin });
  } catch (error) {
    next(error);
  }
};

exports.saveAdmin = async (req, res, next) => {
  try {
    const { name, email, password, isActive } = req.body;
    if (req.params.id) {
      const admin = await User.findById(req.params.id);
      admin.name = name;
      admin.email = email;
      admin.isActive = isActive === 'on';
      if (password) admin.password = password;
      await admin.save();
    } else {
      await User.create({
        name,
        email,
        password: password || 'admin123',
        role: 'Admin',
        isActive: isActive === 'on',
        avatar: `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(name)}`
      });
    }
    req.flash('success', 'Admin record saved.');
    res.redirect('/admin/admins');
  } catch (error) {
    next(error);
  }
};

exports.deleteAdmin = async (req, res, next) => {
  try {
    if (String(req.user._id) === String(req.params.id)) {
      req.flash('error', 'Cannot delete yourself.');
      return res.redirect('/admin/admins');
    }
    await User.findByIdAndDelete(req.params.id);
    req.flash('success', 'Admin deleted.');
    res.redirect('/admin/admins');
  } catch (error) {
    next(error);
  }
};

