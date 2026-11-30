'use strict';

const mockStripe = {
  checkout: { sessions: { create: jest.fn() } },
  webhooks: { constructEvent: jest.fn() },
};

jest.mock('stripe', () => jest.fn(() => mockStripe));

const request = require('supertest');

const { createApp } = require('../src/app');
const users = require('../src/users');

describe('premium plan', () => {
  let app;
  let token;
  let user;

  beforeEach(async () => {
    users.reset();
    mockStripe.checkout.sessions.create.mockReset();
    mockStripe.webhooks.constructEvent.mockReset();
    app = createApp();
    const res = await request(app).post('/signup').send({ email: 'pay@example.com' });
    token = res.body.token;
    user = users.findByEmail('pay@example.com');
  });

  test('starts a Stripe Checkout session for the premium price', async () => {
    mockStripe.checkout.sessions.create.mockResolvedValue({
      id: 'cs_test_1',
      url: 'https://checkout.stripe.com/c/pay/cs_test_1',
    });

    const res = await request(app).post('/premium/checkout').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.url).toBe('https://checkout.stripe.com/c/pay/cs_test_1');
    expect(mockStripe.checkout.sessions.create).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: 'subscription',
        payment_method_types: ['card'],
        line_items: [{ price: 'price_premium', quantity: 1 }],
        customer_email: 'pay@example.com',
        client_reference_id: user.id,
      })
    );
  });

  test('upgrades the account when checkout completes', async () => {
    mockStripe.webhooks.constructEvent.mockImplementation((body) => JSON.parse(body.toString()));
    const event = {
      type: 'checkout.session.completed',
      data: { object: { client_reference_id: user.id, customer: 'cus_123' } },
    };

    const res = await request(app)
      .post('/webhooks/stripe')
      .set('Content-Type', 'application/json')
      .set('Stripe-Signature', 't=1,v1=abc')
      .send(JSON.stringify(event));

    expect(res.status).toBe(200);
    expect(users.get(user.id).plan).toBe('premium');

    const [rawBody, signature, secret] = mockStripe.webhooks.constructEvent.mock.calls[0];
    expect(Buffer.isBuffer(rawBody)).toBe(true);
    expect(signature).toBe('t=1,v1=abc');
    expect(secret).toBe('whsec_test');
  });

  test('downgrades the account when the subscription ends', async () => {
    users.upgrade(user.id, 'cus_123');
    mockStripe.webhooks.constructEvent.mockReturnValue({
      type: 'customer.subscription.deleted',
      data: { object: { customer: 'cus_123' } },
    });

    const res = await request(app)
      .post('/webhooks/stripe')
      .set('Content-Type', 'application/json')
      .send('{}');

    expect(res.status).toBe(200);
    expect(users.get(user.id).plan).toBe('free');
  });

  test('rejects a webhook with a bad signature', async () => {
    mockStripe.webhooks.constructEvent.mockImplementation(() => {
      throw new Error('No signatures found matching the expected signature for payload');
    });

    const res = await request(app)
      .post('/webhooks/stripe')
      .set('Content-Type', 'application/json')
      .send('{}');

    expect(res.status).toBe(400);
    expect(users.get(user.id).plan).toBe('free');
  });

  test('redirects back after a successful payment', async () => {
    const res = await request(app).get('/premium/success?session_id=cs_test_1');
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/?upgraded=1');
  });
});
