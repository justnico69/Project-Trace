'use server';

import { prisma } from '../../lib/prisma';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { generateAuthTokens } from '../../lib/auth/jwt';
import { cookies, headers } from 'next/headers';
import { buildRateLimitMessage, checkRateLimit } from '../../lib/rate-limit';
import { reportServerActionError } from '../../lib/observability';

const authSchema = z.object({
  universityId: z.string().min(1, 'University ID is required'),
  pin: z.string().regex(/^\d{4,6}$/, 'PIN must be 4 to 6 digits'),
});

const registerSchema = authSchema.extend({
  firstName: z.string().min(1, 'First name is required'),
  middleInitial: z.string().optional(),
  lastName: z.string().min(1, 'Last name is required'),
  suffix: z.string().optional(),
  email: z.string().email('Invalid email address'),
  sectionId: z.string().uuid('Section is required'),
});

export async function loginAction(data: z.infer<typeof authSchema>) {
  try {
    const requestHeaders = await headers();
    const clientKey = requestHeaders.get('x-forwarded-for') || requestHeaders.get('x-real-ip') || 'unknown';
    const rateLimit = checkRateLimit(`login:${clientKey}`, 5, 10 * 60 * 1000);
    if (!rateLimit.allowed) {
      return { success: false, error: buildRateLimitMessage(rateLimit.resetAt) };
    }

    const parsed = authSchema.safeParse(data);
    if (!parsed.success) {
      return { success: false, error: 'Invalid payload' };
    }

    const rawUnivId = parsed.data.universityId.trim();
    const { pin } = parsed.data;

    let user = await prisma.user.findUnique({
      where: { universityId: rawUnivId },
    });

    if (!user) {
      user = await prisma.user.findFirst({
        where: { universityId: { equals: rawUnivId, mode: 'insensitive' } },
      });
    }

    // To prevent timing attacks, we should always hash something
    if (!user) {
      await bcrypt.compare(pin, '$2a$12$DUMMYHASHFORSECURITYDUMMYHASHFORSECURITY');
      return { success: false, error: 'Login failed: Invalid Student ID or PIN.' };
    }

    // Check lockout
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      return { success: false, error: 'Login failed: Account is temporarily locked due to too many failed attempts. Please try again later.' };
    }

    const isMatch = await bcrypt.compare(pin, user.pin);

    if (!isMatch) {
      const newAttempts = user.failedAttempts + 1;
      let lockedUntil = null;
      if (newAttempts >= 5) {
        lockedUntil = new Date(Date.now() + 15 * 60 * 1000); // 15 mins
      }
      await prisma.user.update({
        where: { id: user.id },
        data: { failedAttempts: newAttempts, lockedUntil },
      });
      return { success: false, error: 'Login failed: Invalid Student ID or PIN.' };
    }

    // Success
    if (user.failedAttempts > 0 || user.lockedUntil) {
      await prisma.user.update({
        where: { id: user.id },
        data: { failedAttempts: 0, lockedUntil: null },
      });
    }

    const { accessToken, refreshToken } = await generateAuthTokens({
      userId: user.id,
      role: user.role,
      universityId: user.universityId,
    });

    const cookieStore = await cookies();
    
    // Set cookies
    cookieStore.set('access_token', accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 15 * 60, // 15 minutes
    });

    cookieStore.set('refresh_token', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60, // 7 days
    });

    return { success: true, role: user.role };
  } catch (error) {
    reportServerActionError('Login error', error);
    return { success: false, error: 'An unexpected error occurred.' };
  }
}

export async function registerAction(data: z.infer<typeof registerSchema>) {
  try {
    const requestHeaders = await headers();
    const clientKey = requestHeaders.get('x-forwarded-for') || requestHeaders.get('x-real-ip') || 'unknown';
    const rateLimit = checkRateLimit(`register:${clientKey}`, 3, 15 * 60 * 1000);
    if (!rateLimit.allowed) {
      return { success: false, error: buildRateLimitMessage(rateLimit.resetAt) };
    }

    const parsed = registerSchema.safeParse(data);
    if (!parsed.success) {
      return { success: false, error: 'Invalid payload' };
    }

    const { universityId: rawUnivId, pin, firstName, middleInitial, lastName, suffix, email, sectionId } = parsed.data;
    const universityId = rawUnivId.trim();

    const formattedMI = middleInitial ? `${middleInitial}.` : '';
    const formattedSuffix = suffix ? ` ${suffix}` : '';
    // Format: Last Name, First Name M.I. Suffix
    // Example: Gorres, Andreanne M. Sr.
    const fullName = `${lastName}, ${firstName} ${formattedMI}${formattedSuffix}`.trim().replace(/\s+/g, ' ');

    // Check if user already exists
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { universityId },
          { universityId: { equals: universityId, mode: 'insensitive' } }
        ]
      },
    });

    if (existingUser) {
      return { success: false, error: 'User already exists.' };
    }
    
    const existingPending = await prisma.pendingRegistration.findFirst({
      where: {
        OR: [
          { universityId },
          { universityId: { equals: universityId, mode: 'insensitive' } }
        ]
      },
    });

    if (existingPending) {
      return { success: false, error: 'Your registration is already pending approval.' };
    }

    const hashedPin = await bcrypt.hash(pin, 12);

    const section = await prisma.section.findUnique({
      where: { id: sectionId },
      select: { id: true },
    });

    if (!section) {
      return { success: false, error: 'Selected section was not found.' };
    }

    // Check if user is on the pre-approved roster for the selected section
    const rosterEntry = await prisma.roster.findFirst({
      where: {
        sectionId,
        OR: [
          { studentId: universityId },
          { studentId: { equals: universityId, mode: 'insensitive' } }
        ]
      },
    });

    if (rosterEntry) {
      // Auto-approve
      const user = await prisma.user.create({
        data: {
          universityId,
          name: fullName,
          email,
          pin: hashedPin,
          role: 'STUDENT',
        },
      });

      const { accessToken, refreshToken } = await generateAuthTokens({
        userId: user.id,
        role: user.role,
        universityId: user.universityId,
      });

      const cookieStore = await cookies();
      
      cookieStore.set('access_token', accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 15 * 60,
      });

      cookieStore.set('refresh_token', refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 7 * 24 * 60 * 60,
      });

      return { success: true, autoApproved: true, role: user.role };
    } else {
      // Put in pending queue
      await prisma.pendingRegistration.create({
        data: {
          universityId,
          name: fullName,
          email,
          pin: hashedPin,
          sectionId,
          status: 'PENDING',
        },
      });
      return { success: true, autoApproved: false };
    }
  } catch (error) {
    reportServerActionError('Registration error', error);
    return { success: false, error: 'An unexpected error occurred.' };
  }
}

export async function logoutAction() {
  const cookieStore = await cookies();
  cookieStore.delete('access_token');
  cookieStore.delete('refresh_token');
  return { success: true };
}
