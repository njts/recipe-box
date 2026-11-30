'use strict';

const crypto = require('crypto');

// Kept in memory: enough for one instance, lost on restart.
const users = new Map();

function create({ email, name }) {
  const user = {
    id: crypto.randomUUID(),
    email,
    name: name || '',
    plan: 'free',
    stripeCustomerId: null,
    usage: { day: null, count: 0 },
    recipes: [],
  };
  users.set(user.id, user);
  return user;
}

function get(id) {
  return users.get(id);
}

function findByEmail(email) {
  for (const user of users.values()) {
    if (user.email === email) {
      return user;
    }
  }
  return undefined;
}

function today(now) {
  return now.toISOString().slice(0, 10);
}

function canGenerate(user, limit, now = new Date()) {
  if (user.plan === 'premium') {
    return true;
  }
  return user.usage.day !== today(now) || user.usage.count < limit;
}

function recordGeneration(user, now = new Date()) {
  const day = today(now);
  if (user.usage.day !== day) {
    user.usage = { day, count: 0 };
  }
  user.usage.count += 1;
}

function saveRecipe(user, recipe) {
  const saved = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), ...recipe };
  user.recipes.unshift(saved);
  return saved;
}

function upgrade(id, stripeCustomerId) {
  const user = users.get(id);
  if (user) {
    user.plan = 'premium';
    user.stripeCustomerId = stripeCustomerId;
  }
  return user;
}

function downgradeByCustomer(stripeCustomerId) {
  for (const user of users.values()) {
    if (user.stripeCustomerId === stripeCustomerId) {
      user.plan = 'free';
      return user;
    }
  }
  return undefined;
}

function reset() {
  users.clear();
}

module.exports = {
  create,
  get,
  findByEmail,
  canGenerate,
  recordGeneration,
  saveRecipe,
  upgrade,
  downgradeByCustomer,
  reset,
};
