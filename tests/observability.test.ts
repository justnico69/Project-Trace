import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reportServerActionError } from '../lib/observability';

test('reportServerActionError writes a scoped console message', () => {
  const originalError = console.error;
  const calls: unknown[][] = [];

  console.error = (...args: unknown[]) => {
    calls.push(args);
  };

  try {
    reportServerActionError('Login error', new Error('boom'));
  } finally {
    console.error = originalError;
  }

  assert.equal(calls.length, 1);
  assert.equal(calls[0]?.[0], '[Login error]');
});