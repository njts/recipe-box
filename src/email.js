'use strict';

const fs = require('fs');
const path = require('path');

const _ = require('lodash');
const axios = require('axios');

const config = require('./config');

const welcomeSource = fs.readFileSync(path.join(__dirname, '..', 'templates', 'welcome.txt'), 'utf8');
const welcomeTemplate = _.template(welcomeSource);

function renderWelcomeEmail(user) {
  return welcomeTemplate({
    name: _.trim(user.name) || 'there',
    plan: user.plan,
    freeRecipesPerDay: config.freeRecipesPerDay,
    appUrl: config.baseUrl,
  });
}

async function sendEmail(to, subject, text) {
  if (!config.mailApiUrl) {
    return false;
  }
  await axios.post(
    `${config.mailApiUrl}/messages`,
    { to, subject, text },
    { headers: { Authorization: `Bearer ${config.mailApiKey}` }, timeout: 10000 }
  );
  return true;
}

module.exports = { renderWelcomeEmail, sendEmail };
