'use strict';

require('dotenv').config();

const config = {
  port: parseInt(process.env.PORT || '3000', 10),
  baseUrl: process.env.BASE_URL || 'http://localhost:3000',
  jwtSecret: process.env.JWT_SECRET,

  openaiApiKey: process.env.OPENAI_API_KEY,
  openaiModel: process.env.OPENAI_MODEL || 'gpt-3.5-turbo',

  stripeSecretKey: process.env.STRIPE_SECRET_KEY,
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
  stripePremiumPriceId: process.env.STRIPE_PREMIUM_PRICE_ID,

  nutritionApiUrl: process.env.NUTRITION_API_URL || 'https://api.edamam.com',
  nutritionAppId: process.env.NUTRITION_APP_ID,
  nutritionAppKey: process.env.NUTRITION_APP_KEY,

  mailApiUrl: process.env.MAIL_API_URL,
  mailApiKey: process.env.MAIL_API_KEY,

  freeRecipesPerDay: parseInt(process.env.FREE_RECIPES_PER_DAY || '3', 10),
};

module.exports = config;
