'use strict';

const express = require('express');
const _ = require('lodash');

const { issueToken, requireUser } = require('../auth');
const { renderWelcomeEmail, sendEmail } = require('../email');
const users = require('../users');

const router = express.Router();

router.post('/signup', async (req, res, next) => {
  const email = _.trim(req.body.email).toLowerCase();
  if (!email.includes('@')) {
    return res.status(400).json({ error: 'a valid email is required' });
  }

  try {
    let user = users.findByEmail(email);
    if (!user) {
      user = users.create({ email, name: req.body.name });
      await sendEmail(user.email, 'Welcome to Recipe Box', renderWelcomeEmail(user));
    }
    return res.status(201).json({ token: issueToken(user), plan: user.plan });
  } catch (err) {
    return next(err);
  }
});

router.get('/me', requireUser, (req, res) => {
  const user = users.get(req.user.sub);
  if (!user) {
    return res.status(404).json({ error: 'account not found' });
  }
  return res.json({ email: user.email, name: user.name, plan: user.plan, usage: user.usage });
});

module.exports = router;
