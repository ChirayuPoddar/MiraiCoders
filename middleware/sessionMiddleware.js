const session = require('express-session');
const MongoStore = require('connect-mongo');
const sessionConfig = require('../config/session');

module.exports = session({
  ...sessionConfig,
  store: MongoStore.create({
    mongoUrl: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/mirai_codetrack',
    ttl: 60 * 60 * 24 * 7
  })
});
