module.exports = (...roles) => (req, res, next) => {
  if (!req.session.user || !roles.includes(req.session.user.role)) {
    req.flash('error', 'You do not have permission to view that page.');
    return res.redirect('/dashboard');
  }
  return next();
};
