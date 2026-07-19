import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildRateLimitMessage, checkRateLimit } from '../lib/rate-limit';

test('checkRateLimit allows requests until the limit is reached', () => {
  const key = `rate-limit-${Date.now()}-${Math.random()}`;

  const first = checkRateLimit(key, 2, 60_000);
  const second = checkRateLimit(key, 2, 60_000);
  const third = checkRateLimit(key, 2, 60_000);

  assert.equal(first.allowed, true);
  assert.equal(second.allowed, true);
  assert.equal(third.allowed, false);
  assert.equal(third.remaining, 0);
});

test('checkRateLimit resets after the window expires', async () => {
  const key = `rate-limit-reset-${Date.now()}-${Math.random()}`;

  const first = checkRateLimit(key, 1, 5);
  const blocked = checkRateLimit(key, 1, 5);

  assert.equal(first.allowed, true);
  assert.equal(blocked.allowed, false);

  await new Promise((resolve) => setTimeout(resolve, 10));

  const afterReset = checkRateLimit(key, 1, 5);
  assert.equal(afterReset.allowed, true);
});

test('buildRateLimitMessage includes a retry delay', () => {
  const message = buildRateLimitMessage(Date.now() + 2500);

  assert.match(message, /Too many requests\./);
  assert.match(message, /Try again in [0-9]+ seconds\./);
});