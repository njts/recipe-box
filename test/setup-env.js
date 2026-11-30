'use strict';

process.env.JWT_SECRET = 'test-secret';
process.env.OPENAI_API_KEY = 'sk-test';
process.env.STRIPE_SECRET_KEY = 'sk_test_123';
process.env.STRIPE_WEBHOOK_SECRET = 'whsec_test';
process.env.STRIPE_PREMIUM_PRICE_ID = 'price_premium';
process.env.BASE_URL = 'http://localhost:3000';
delete process.env.MAIL_API_URL;
