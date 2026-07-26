import { SignJWT, jwtVerify } from 'jose';

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is missing. Application cannot perform token operations without a secure JWT secret.');
  }
  return new TextEncoder().encode(secret);
}

export interface TokenPayload {
  userId: string;
  role: 'STUDENT' | 'INSTRUCTOR' | 'SUPER_ADMIN';
  type?: 'access' | 'refresh';
  [key: string]: any;
}

export async function signToken(
  payload: TokenPayload,
  expiresIn: string = '15m',
  tokenType: 'access' | 'refresh' = 'access'
) {
  const fullPayload = {
    ...payload,
    type: tokenType,
  };
  return new SignJWT(fullPayload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(getJwtSecret());
}

export async function generateAuthTokens(payload: TokenPayload) {
  const accessToken = await signToken(payload, '15m', 'access');
  const refreshToken = await signToken(payload, '7d', 'refresh');
  return { accessToken, refreshToken };
}

export async function verifyToken(
  token: string,
  expectedType: 'access' | 'refresh' = 'access'
): Promise<TokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    const typedPayload = payload as unknown as TokenPayload;
    if (typedPayload.type && typedPayload.type !== expectedType) {
      return null;
    }
    return typedPayload;
  } catch (error) {
    // Return null silently for expired or invalid tokens
    return null;
  }
}
