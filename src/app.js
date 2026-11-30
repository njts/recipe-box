'use strict';

const path = require('path');

const express = require('express');

const accountRoutes = require('./routes/account');
const premium = require('./routes/premium');
const recipeRoutes = require('./routes/recipes');

function createApp() {
  const app = express();
  app.disable('x-powered-by');

  app.post('/webhooks/stripe', express.raw({ type: 'application/json' }), premium.stripeWebhook);

  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(express.static(path.join(__dirname, '..', 'public')));

  app.get('/healthz', (req, res) => res.send('ok'));

  app.use(accountRoutes);
  app.use(recipeRoutes);
  app.use(premium.router);

  app.get('*', (req, res) => {
    res.status(404).json({ error: 'not found' });
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (process.env.NODE_ENV !== 'test') {
      console.error(err);
    }
    res.status(500).json({ error: 'something went wrong, try again' });
  });

  return app;
}

module.exports = { createApp };
