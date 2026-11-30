'use strict';

const mockCreateChatCompletion = jest.fn();

jest.mock('openai', () => ({
  Configuration: jest.fn(),
  OpenAIApi: jest.fn().mockImplementation(() => ({
    createChatCompletion: mockCreateChatCompletion,
  })),
}));

const request = require('supertest');
const jwt = require('jsonwebtoken');

const { createApp } = require('../src/app');
const users = require('../src/users');

function completion(content) {
  return { data: { choices: [{ message: { role: 'assistant', content } }] } };
}

const omelette = JSON.stringify({
  title: 'Spinach and feta omelette',
  minutes: 10,
  ingredients: ['3 eggs', '1 handful spinach', '50 g feta'],
  steps: ['Whisk the eggs.', 'Wilt the spinach.', 'Cook with the feta.'],
});

describe('recipes', () => {
  let app;
  let token;

  beforeEach(async () => {
    users.reset();
    mockCreateChatCompletion.mockReset();
    app = createApp();
    const res = await request(app).post('/signup').send({ email: 'cook@example.com', name: ' Sam ' });
    token = res.body.token;
  });

  test('generates a recipe from the ingredients', async () => {
    mockCreateChatCompletion.mockResolvedValue(completion(omelette));

    const res = await request(app)
      .post('/recipes')
      .set('Authorization', `Bearer ${token}`)
      .send({ ingredients: '  eggs, spinach, feta ', diet: 'vegetarian' });

    expect(res.status).toBe(201);
    expect(res.body.title).toBe('Spinach and feta omelette');
    expect(res.body.steps).toHaveLength(3);
    expect(res.body.nutrition).toBeUndefined();

    const [request0] = mockCreateChatCompletion.mock.calls[0];
    expect(request0.model).toBe('gpt-3.5-turbo');
    expect(request0.messages[1].content).toBe(
      'Write a recipe for 2 people using: eggs, spinach, feta. The recipe must be vegetarian.'
    );
  });

  test('keeps a prose answer instead of failing', async () => {
    mockCreateChatCompletion.mockResolvedValue(completion('Fry the eggs with spinach.'));

    const res = await request(app)
      .post('/recipes')
      .set('Authorization', `Bearer ${token}`)
      .send({ ingredients: 'eggs' });

    expect(res.status).toBe(201);
    expect(res.body.steps).toEqual(['Fry the eggs with spinach.']);
  });

  test('rejects an empty ingredient list', async () => {
    const res = await request(app)
      .post('/recipes')
      .set('Authorization', `Bearer ${token}`)
      .send({ ingredients: '   ' });

    expect(res.status).toBe(400);
    expect(mockCreateChatCompletion).not.toHaveBeenCalled();
  });

  test('stops free accounts after the daily limit', async () => {
    mockCreateChatCompletion.mockResolvedValue(completion(omelette));

    for (let i = 0; i < 3; i += 1) {
      const ok = await request(app)
        .post('/recipes')
        .set('Authorization', `Bearer ${token}`)
        .send({ ingredients: 'eggs' });
      expect(ok.status).toBe(201);
    }

    const res = await request(app)
      .post('/recipes')
      .set('Authorization', `Bearer ${token}`)
      .send({ ingredients: 'eggs' });
    expect(res.status).toBe(402);
    expect(res.body.upgrade).toBe('/premium/checkout');
  });

  test('lists saved recipes and returns one by id', async () => {
    mockCreateChatCompletion.mockResolvedValue(completion(omelette));
    const created = await request(app)
      .post('/recipes')
      .set('Authorization', `Bearer ${token}`)
      .send({ ingredients: 'eggs' });

    const list = await request(app).get('/recipes').set('Authorization', `Bearer ${token}`);
    expect(list.status).toBe(200);
    expect(list.body).toEqual([
      expect.objectContaining({ id: created.body.id, title: 'Spinach and feta omelette' }),
    ]);

    const one = await request(app)
      .get(`/recipes/${created.body.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(one.status).toBe(200);
    expect(one.body.ingredients).toContain('3 eggs');

    const missing = await request(app).get('/recipes/nope').set('Authorization', `Bearer ${token}`);
    expect(missing.status).toBe(404);
  });

  test('requires a valid token', async () => {
    const none = await request(app).post('/recipes').send({ ingredients: 'eggs' });
    expect(none.status).toBe(401);

    const forged = jwt.sign({ sub: 'someone' }, 'another-secret');
    const bad = await request(app)
      .post('/recipes')
      .set('Authorization', `Bearer ${forged}`)
      .send({ ingredients: 'eggs' });
    expect(bad.status).toBe(401);
  });

  test('answers unknown paths with 404', async () => {
    const res = await request(app).get('/no/such/page');
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('not found');
  });
});
