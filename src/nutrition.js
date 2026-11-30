'use strict';

const axios = require('axios');

const config = require('./config');

let client;

function getClient() {
  if (!client) {
    client = axios.create({ baseURL: config.nutritionApiUrl, timeout: 5000 });
  }
  return client;
}

async function lookupNutrition(ingredients) {
  const response = await getClient().get('/api/nutrition-data', {
    params: {
      app_id: config.nutritionAppId,
      app_key: config.nutritionAppKey,
      ingr: ingredients.join(', '),
    },
  });

  const { calories, totalNutrients = {} } = response.data;
  const grams = (key) => Math.round((totalNutrients[key] && totalNutrients[key].quantity) || 0);
  return {
    calories: Math.round(calories || 0),
    protein: grams('PROCNT'),
    fat: grams('FAT'),
    carbs: grams('CHOCDF'),
  };
}

module.exports = { lookupNutrition };
