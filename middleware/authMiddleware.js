const User = require('../models/User');

exports.ensureAuth = async (req, res, next) => {
  if (req.session.user) {
    const user = await User.findById(req.session.user.id).lean();
    if (user && user.isActive !== false) {
      req.session.user = {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar
      };
      return next();
    }
    return req.session.destroy(() => res.redirect('/login'));
  }
  req.flash('error', 'Please sign in to continue.');
  return res.redirect('/login');
};

exports.ensureGuest = (req, res, next) => {
  if (!req.session.user) return next();
  return res.redirect('/dashboard');
};
