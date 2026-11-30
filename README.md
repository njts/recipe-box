# Recipe Box

Recipe Box turns the ingredients you have into a recipe. It is an Express app (Node 16) that asks the OpenAI API for a recipe, adds nutrition facts for premium users from a nutrition API, and sells the premium plan through Stripe Checkout. Free accounts get three recipes a day.

It reads `JWT_SECRET`, `OPENAI_API_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` and `STRIPE_PREMIUM_PRICE_ID` from the environment (see `.env.example`).

To run it: `npm ci --ignore-scripts`, copy `.env.example` to `.env` and fill it in, then `npm start` (port 3000). Point a Stripe webhook at `/webhooks/stripe`.

To run the tests: `npm ci --ignore-scripts` and then `npm test`. OpenAI, Stripe and the nutrition API are mocked, so the tests need no network and no keys. CI runs the same commands on pull requests.
