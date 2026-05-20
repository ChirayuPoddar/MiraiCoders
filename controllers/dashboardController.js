exports.index = (req, res) => {
  if (req.session.user.role === 'Admin') return res.redirect('/admin/dashboard');
  return res.redirect('/student/dashboard');
};
