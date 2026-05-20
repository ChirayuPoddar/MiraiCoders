module.exports = {
  name: 'mirai.sid',
  secret: process.env.SESSION_SECRET || 'dev-mirai-codetrack-secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 1000 * 60 * 60 * 24 * 7
  }
};
