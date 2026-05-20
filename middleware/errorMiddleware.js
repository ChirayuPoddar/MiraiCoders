exports.notFound = (req, res) => {
  res.status(404).render('error/404', { title: 'Page not found' });
};

exports.errorHandler = (err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).render('error/500', {
    title: 'Server error',
    message: process.env.NODE_ENV === 'production' ? 'Something went wrong.' : err.message
  });
};
