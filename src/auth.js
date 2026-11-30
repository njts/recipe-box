'use strict';

const jwt = require('jsonwebtoken');

const config = require('./config');

function issueToken(user) {
  return jwt.sign({ sub: user.id, email: user.email }, config.jwtSecret, { algorithm: 'HS256', expiresIn: '7d' });
}

function requireUser(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : req.query.token;
  if (!token) {
    return res.status(401).json({ error: 'sign in first' });
  }

  try {
    req.user = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
    return next();
  } catch (err) {
    return res.status(401).json({ error: 'your session has expired, sign in again' });
  }
}

module.exports = { issueToken, requireUser };
