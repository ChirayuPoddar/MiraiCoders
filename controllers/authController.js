const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const { syncStudentProfile } = require('../services/syncService');

function sessionUser(user) {
  return { id: user._id, name: user.name, email: user.email, role: user.role, avatar: user.avatar };
}

exports.showLogin = (req, res) => res.render('auth/login', { title: 'Sign in' });

exports.showRegister = (req, res) => res.render('auth/register', { title: 'Create account' });

exports.register = async (req, res, next) => {
  try {
    const { name, email, password, role, usn, branch, year, leetcodeUsername, codeforcesUsername } = req.body;
    if (!name || !email || !password || password.length < 6) {
      req.flash('error', 'Please provide a name, email, and a password of at least 6 characters.');
      return res.redirect('/register');
    }
    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) {
      req.flash('error', 'An account already exists for that email.');
      return res.redirect('/register');
    }
    const safeRole = role === 'Admin' ? 'Admin' : 'Student';
    const user = await User.create({
      name,
      email,
      password,
      role: safeRole,
      avatar: `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(name)}`
    });
    if (safeRole === 'Student') {
      const profile = await StudentProfile.create({
        user: user._id,
        usn: usn || `MCT${Math.random().toString(36).substring(2, 5).toUpperCase()}${Date.now().toString().slice(-4)}`,
        branch: branch || 'CSE',
        year: Number(year || 2),
        leetcodeUsername,
        codeforcesUsername,
        skillTags: []
      });
      if (leetcodeUsername || codeforcesUsername) await syncStudentProfile(profile._id, { force: true });
    }
    req.session.user = sessionUser(user);
    req.flash('success', 'Welcome to Mirai CodeTrack.');
    return res.redirect('/dashboard');
  } catch (error) {
    return next(error);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password, role } = req.body;
    const user = await User.findOne({ email: (email || '').toLowerCase(), role });
    if (!user || !(await user.comparePassword(password || '')) || !user.isActive) {
      req.flash('error', 'Invalid credentials or inactive account.');
      return res.redirect('/login');
    }
    req.session.user = sessionUser(user);
    req.flash('success', `Welcome back, ${user.name}.`);
    return res.redirect('/dashboard');
  } catch (error) {
    return next(error);
  }
};

exports.logout = (req, res) => {
  req.session.destroy(() => res.redirect('/login'));
};
