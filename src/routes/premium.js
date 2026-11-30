'use strict';

const express = require('express');

const { requireUser } = require('../auth');
const { createCheckoutSession, parseWebhook } = require('../billing');
const users = require('../users');

const router = express.Router();

router.post('/premium/checkout', requireUser, async (req, res, next) => {
  const user = users.get(req.user.sub);
  if (!user) {
    return res.status(401).json({ error: 'sign in first' });
  }
  if (user.plan === 'premium') {
    return res.status(409).json({ error: 'you are already on premium' });
  }

  try {
    const session = await createCheckoutSession(user);
    return res.json({ id: session.id, url: session.url });
  } catch (err) {
    return next(err);
  }
});

router.get('/premium/success', (req, res) => {
  res.redirect(req.query.next || '/?upgraded=1');
});

router.get('/premium/cancel', (req, res) => {
  res.redirect('/');
});

// Mounted before express.json() in app.js: Stripe signs the raw body.
function stripeWebhook(req, res) {
  let event;
  try {
    event = parseWebhook(req.body, req.headers['stripe-signature']);
  } catch (err) {
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object;
      users.upgrade(session.client_reference_id, session.customer);
      break;
    }
    case 'customer.subscription.deleted':
      users.downgradeByCustomer(event.data.object.customer);
      break;
    default:
      break;
  }
  return res.json({ received: true });
}

module.exports = { router, stripeWebhook };
