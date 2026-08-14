'use server';

import { createSafeAction, ActionError } from '@/lib/safe-action';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { checkRateLimit, buildRateLimitMessage } from '@/lib/rate-limit';
import { headers } from 'next/headers';

const changePinSchema = z.object({
  currentPin: z.string().min(4).max(6),
  newPin: z.string().regex(/^\d{6}$/, 'New PIN must be exactly 6 digits'),
  confirmPin: z.string().regex(/^\d{6}$/, 'Confirm PIN must be exactly 6 digits'),
}).refine((data) => data.newPin === data.confirmPin, {
  message: 'New PIN and Confirm PIN do not match',
  path: ['confirmPin'],
});

async function changePin(input: z.infer<typeof changePinSchema>, user: any) {
  const requestHeaders = await headers();
  const clientKey = requestHeaders.get('x-forwarded-for') || requestHeaders.get('x-real-ip') || 'unknown';
  const rateLimit = checkRateLimit(`change-pin:${user.userId}:${clientKey}`, 5, 10 * 60 * 1000);
  if (!rateLimit.allowed) {
    throw new ActionError(buildRateLimitMessage(rateLimit.resetAt));
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: user.userId },
  });

  if (!dbUser) {
    throw new ActionError('User not found.');
  }

  const isMatch = await bcrypt.compare(input.currentPin, dbUser.pin);
  if (!isMatch) {
    throw new ActionError('Incorrect current PIN.');
  }

  const hashedNewPin = await bcrypt.hash(input.newPin, 12);

  await prisma.user.update({
    where: { id: dbUser.id },
    data: {
      pin: hashedNewPin,
      pinChanged: true,
    },
  });

  return { success: true, message: 'PIN updated successfully.' };
}

export const changePinAction = createSafeAction(
  changePinSchema,
  ['STUDENT', 'INSTRUCTOR', 'SUPER_ADMIN'],
  changePin
);
