'use strict';

const { Configuration, OpenAIApi } = require('openai');

const config = require('./config');

const SYSTEM_PROMPT = [
  'You are a helpful home cook.',
  'Answer with JSON only, in this shape:',
  '{"title": string, "minutes": number, "ingredients": [string], "steps": [string]}',
].join(' ');

let client;

function getClient() {
  if (!client) {
    const configuration = new Configuration({ apiKey: config.openaiApiKey });
    client = new OpenAIApi(configuration);
  }
  return client;
}

function buildPrompt({ ingredients, diet, servings }) {
  let prompt = `Write a recipe for ${servings || 2} people using: ${ingredients}.`;
  if (diet) {
    prompt += ` The recipe must be ${diet}.`;
  }
  return prompt;
}

function parseRecipe(text) {
  try {
    const recipe = JSON.parse(text);
    return {
      title: recipe.title,
      minutes: recipe.minutes,
      ingredients: recipe.ingredients || [],
      steps: recipe.steps || [],
    };
  } catch (err) {
    // The model sometimes answers in prose; keep it rather than failing.
    return { title: 'Recipe', minutes: null, ingredients: [], steps: [text.trim()] };
  }
}

async function generateRecipe(input) {
  const completion = await getClient().createChatCompletion({
    model: config.openaiModel,
    temperature: 0.7,
    max_tokens: 700,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: buildPrompt(input) },
    ],
  });

  const text = completion.data.choices[0].message.content;
  return parseRecipe(text);
}

module.exports = { generateRecipe, buildPrompt, parseRecipe };
