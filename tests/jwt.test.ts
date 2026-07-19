import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateAuthTokens, verifyToken } from '../lib/auth/jwt';

test('generateAuthTokens preserves the auth payload in the access token', async () => {
  const payload = {
    userId: 'user-123',
    role: 'STUDENT' as const,
    universityId: '2024-0001',
  };

  const { accessToken } = await generateAuthTokens(payload);
  const decoded = await verifyToken(accessToken);

  assert.ok(decoded);
  assert.equal(decoded?.userId, payload.userId);
  assert.equal(decoded?.role, payload.role);
  assert.equal(decoded?.universityId, payload.universityId);
});