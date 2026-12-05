import { SignJWT, jwtVerify } from 'jose';

function getSecretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error(
      'JWT_SECRET environment variable is missing. Application cannot perform token operations without a secure JWT secret.'
    );
  }
  return new TextEncoder().encode(secret);
}

export type TokenType = 'access' | 'refresh';

export interface TokenPayload {
  userId: string;
  role: 'STUDENT' | 'INSTRUCTOR' | 'SUPER_ADMIN';
  type?: TokenType;
  [key: string]: any;
}

export async function signToken(
  payload: TokenPayload,
  expiresIn: string = '15m',
  tokenType: TokenType = 'access'
) {
  const secret = getSecretKey();
  return new SignJWT({ ...payload, type: tokenType } as Record<string, unknown>)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(secret);
}

export async function generateAuthTokens(payload: TokenPayload) {
  const accessToken = await signToken(payload, '15m', 'access');
  const refreshToken = await signToken(payload, '7d', 'refresh');
  return { accessToken, refreshToken };
}

export async function verifyToken(
  token: string,
  expectedType: TokenType = 'access'
): Promise<TokenPayload | null> {
  try {
    const secret = getSecretKey();
    const { payload } = await jwtVerify(token, secret);
    const decoded = payload as unknown as TokenPayload;
    if (!decoded || decoded.type !== expectedType) {
      return null;
    }
    return decoded;
  } catch {
    // Return null silently for expired or invalid tokens
    return null;
  }
}
