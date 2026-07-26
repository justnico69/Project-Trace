import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateAuthTokens, verifyToken } from '../lib/auth/jwt';

test('generateAuthTokens preserves the auth payload in the access token', async () => {
  const payload = {
    userId: 'user-123',
    role: 'STUDENT' as const,
    universityId: '2024-0001',
  };

  const { accessToken, refreshToken } = await generateAuthTokens(payload);
  const decoded = await verifyToken(accessToken);

  assert.ok(decoded);
  assert.equal(decoded?.userId, payload.userId);
  assert.equal(decoded?.role, payload.role);
  assert.equal(decoded?.universityId, payload.universityId);
  assert.equal(decoded?.type, 'access');

  // Verify refresh token cannot be verified as access token
  const refreshAsAccess = await verifyToken(refreshToken, 'access');
  assert.equal(refreshAsAccess, null);

  // Verify refresh token can be verified as refresh token
  const refreshAsRefresh = await verifyToken(refreshToken, 'refresh');
  assert.ok(refreshAsRefresh);
  assert.equal(refreshAsRefresh?.type, 'refresh');
});

test('throws application error when JWT_SECRET is missing', async () => {
  const originalSecret = process.env.JWT_SECRET;
  delete process.env.JWT_SECRET;

  await assert.rejects(
    async () => {
      await generateAuthTokens({
        userId: 'user-123',
        role: 'STUDENT',
      });
    },
    {
      name: 'Error',
      message: 'JWT_SECRET environment variable is missing. Application cannot perform token operations without a secure JWT secret.',
    }
  );

  process.env.JWT_SECRET = originalSecret;
});