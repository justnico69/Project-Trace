import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { generateAuthTokens } from '@/lib/auth/jwt';

// This route is for load testing ONLY.
// It is guarded by a secret header and should NEVER be enabled in production
// without the LOADTEST_SECRET environment variable being intentionally set.
function guardLoadtest(req: NextRequest) {
  const secret = process.env.LOADTEST_SECRET;
  if (!secret) return false; // Not configured — deny by default
  return req.headers.get('x-loadtest-secret') === secret;
}

export async function POST(req: NextRequest) {
  if (!guardLoadtest(req)) {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 });
  }

  try {
    const { universityId, pin } = await req.json();

    if (!universityId || !pin) {
      return NextResponse.json({ error: 'universityId and pin are required' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { universityId } });

    if (!user) {
      // Still run a hash to prevent timing attacks
      await bcrypt.compare(pin, '$2a$12$DUMMYHASHFORSECURITYDUMMYHASHFORSECURITY');
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const isMatch = await bcrypt.compare(pin, user.pin);
    if (!isMatch) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const { accessToken } = await generateAuthTokens({
      userId: user.id,
      role: user.role,
      universityId: user.universityId,
    });

    // Return token in body (not cookie) so K6 can easily manage it across requests
    return NextResponse.json({ access_token: accessToken, userId: user.id });
  } catch (error) {
    console.error('[loadtest/login]', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
