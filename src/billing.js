'use strict';

const Stripe = require('stripe');

const config = require('./config');

const stripe = Stripe(config.stripeSecretKey, { apiVersion: '2022-11-15' });

async function createCheckoutSession(user) {
  return stripe.checkout.sessions.create({
    mode: 'subscription',
    payment_method_types: ['card'],
    line_items: [{ price: config.stripePremiumPriceId, quantity: 1 }],
    customer_email: user.email,
    client_reference_id: user.id,
    success_url: `${config.baseUrl}/premium/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${config.baseUrl}/premium/cancel`,
  });
}

// rawBody must be the unparsed request body, or the signature check fails.
function parseWebhook(rawBody, signature) {
  return stripe.webhooks.constructEvent(rawBody, signature, config.stripeWebhookSecret);
}

module.exports = { createCheckoutSession, parseWebhook };
