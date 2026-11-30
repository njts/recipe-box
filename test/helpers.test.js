'use strict';

jest.mock('axios');

const axios = require('axios');

const { renderWelcomeEmail, sendEmail } = require('../src/email');
const { lookupNutrition } = require('../src/nutrition');

describe('welcome email', () => {
  test('greets the user by trimmed name and explains the free plan', () => {
    const text = renderWelcomeEmail({ name: '  Ana  ', plan: 'free' });
    expect(text).toContain('Hi Ana,');
    expect(text).toContain('You are on the free plan, which gives you 3 recipes a day.');
    expect(text).toContain('http://localhost:3000');
  });

  test('falls back to a generic greeting', () => {
    const text = renderWelcomeEmail({ name: '', plan: 'premium' });
    expect(text).toContain('Hi there,');
    expect(text).toContain('You are on the premium plan.');
  });

  test('skips sending when no mail API is configured', async () => {
    await expect(sendEmail('a@example.com', 'Hi', 'text')).resolves.toBe(false);
    expect(axios.post).not.toHaveBeenCalled();
  });
});

describe('nutrition lookup', () => {
  test('sums the nutrients the API returns', async () => {
    const get = jest.fn().mockResolvedValue({
      data: {
        calories: 412.6,
        totalNutrients: {
          PROCNT: { quantity: 27.4 },
          FAT: { quantity: 30.2 },
          CHOCDF: { quantity: 4.9 },
        },
      },
    });
    axios.create.mockReturnValue({ get });

    const facts = await lookupNutrition(['3 eggs', '50 g feta']);

    expect(facts).toEqual({ calories: 413, protein: 27, fat: 30, carbs: 5 });
    expect(axios.create).toHaveBeenCalledWith({ baseURL: 'https://api.edamam.com', timeout: 5000 });
    expect(get).toHaveBeenCalledWith('/api/nutrition-data', {
      params: { app_id: undefined, app_key: undefined, ingr: '3 eggs, 50 g feta' },
    });
  });
});
