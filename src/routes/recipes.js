'use strict';

const express = require('express');
const _ = require('lodash');

const { generateRecipe } = require('../ai');
const { requireUser } = require('../auth');
const config = require('../config');
const { lookupNutrition } = require('../nutrition');
const users = require('../users');

const router = express.Router();

router.post('/recipes', requireUser, async (req, res, next) => {
  const user = users.get(req.user.sub);
  if (!user) {
    return res.status(401).json({ error: 'sign in first' });
  }

  const ingredients = _.trim(req.body.ingredients);
  if (!ingredients) {
    return res.status(400).json({ error: 'tell us what ingredients you have' });
  }
  if (!users.canGenerate(user, config.freeRecipesPerDay)) {
    return res.status(402).json({ error: 'daily limit reached', upgrade: '/premium/checkout' });
  }

  try {
    const recipe = await generateRecipe({
      ingredients,
      diet: _.trim(req.body.diet),
      servings: req.body.servings,
    });
    users.recordGeneration(user);

    if (user.plan === 'premium' && recipe.ingredients.length > 0) {
      recipe.nutrition = await lookupNutrition(recipe.ingredients);
    }

    return res.status(201).json(users.saveRecipe(user, recipe));
  } catch (err) {
    return next(err);
  }
});

// GET /recipes lists the saved recipes; GET /recipes/:id returns one.
router.get('/recipes/:id?', requireUser, (req, res) => {
  const user = users.get(req.user.sub);
  if (!user) {
    return res.status(401).json({ error: 'sign in first' });
  }
  if (!req.params.id) {
    return res.json(user.recipes.map((r) => _.pick(r, ['id', 'title', 'minutes', 'createdAt'])));
  }

  const recipe = _.find(user.recipes, { id: req.params.id });
  if (!recipe) {
    return res.status(404).json({ error: 'recipe not found' });
  }
  return res.json(recipe);
});

module.exports = router;
