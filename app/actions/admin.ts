'use server';

import { createSafeAction, ActionError } from '@/lib/safe-action';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';

// ---------------------------------------------------------------------------
// 1. Course Management Actions
// ---------------------------------------------------------------------------

const createCourseSchema = z.object({
  code: z.string().min(1, 'Course ID/Code is required'),
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
});

async function createCourse(input: z.infer<typeof createCourseSchema>) {
  const existing = await prisma.course.findUnique({
    where: { code: input.code },
  });

  if (existing) {
    throw new ActionError(`Course code "${input.code}" already exists.`);
  }

  const course = await prisma.course.create({
    data: {
      code: input.code,
      title: input.title,
      description: input.description,
    },
  });

  revalidatePath('/admin/courses');
  return course;
}

export const createCourseAction = createSafeAction(
  createCourseSchema,
  ['SUPER_ADMIN'],
  createCourse
);

const updateCourseSchema = z.object({
  id: z.string().uuid(),
  code: z.string().min(1, 'Course ID/Code is required'),
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
});

async function updateCourse(input: z.infer<typeof updateCourseSchema>) {
  const existingCode = await prisma.course.findFirst({
    where: {
      code: input.code,
      NOT: { id: input.id },
    },
  });

  if (existingCode) {
    throw new ActionError(`Course code "${input.code}" is already in use by another course.`);
  }

  const course = await prisma.course.update({
    where: { id: input.id },
    data: {
      code: input.code,
      title: input.title,
      description: input.description,
    },
  });

  revalidatePath('/admin/courses');
  return course;
}

export const updateCourseAction = createSafeAction(
  updateCourseSchema,
  ['SUPER_ADMIN'],
  updateCourse
);

const deleteCourseSchema = z.object({
  id: z.string().uuid(),
});

async function deleteCourse(input: z.infer<typeof deleteCourseSchema>) {
  await prisma.course.delete({
    where: { id: input.id },
  });

  revalidatePath('/admin/courses');
  return { success: true };
}

export const deleteCourseAction = createSafeAction(
  deleteCourseSchema,
  ['SUPER_ADMIN'],
  deleteCourse
);

// ---------------------------------------------------------------------------
// 2. User Management Actions
// ---------------------------------------------------------------------------

const createUserSchema = z.object({
  universityId: z.string().min(1, 'University / Instructor ID is required'),
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email address').optional().or(z.literal('')),
  pin: z.string().min(4, 'PIN/Password must be at least 4 characters'),
  role: z.enum(['INSTRUCTOR', 'STUDENT']).default('INSTRUCTOR'),
});

async function createUser(input: z.infer<typeof createUserSchema>) {
  const existingUser = await prisma.user.findUnique({
    where: { universityId: input.universityId },
  });

  if (existingUser) {
    throw new ActionError(`User with ID "${input.universityId}" already exists.`);
  }

  const hashedPin = await bcrypt.hash(input.pin, 10);

  const user = await prisma.user.create({
    data: {
      universityId: input.universityId,
      name: input.name,
      email: input.email || null,
      pin: hashedPin,
      role: input.role,
    },
  });

  revalidatePath('/admin/users');
  return user;
}

export const createUserAction = createSafeAction(
  createUserSchema,
  ['SUPER_ADMIN'],
  createUser
);

const updateUserSchema = z.object({
  id: z.string().uuid(),
  universityId: z.string().min(1, 'University ID is required'),
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email address').optional().or(z.literal('')),
  pin: z.string().optional().or(z.literal('')),
});

async function updateUser(input: z.infer<typeof updateUserSchema>) {
  const existingUser = await prisma.user.findFirst({
    where: {
      universityId: input.universityId,
      NOT: { id: input.id },
    },
  });

  if (existingUser) {
    throw new ActionError(`University ID "${input.universityId}" is already taken by another user.`);
  }

  const dataToUpdate: Prisma.UserUpdateInput = {
    universityId: input.universityId,
    name: input.name,
    email: input.email || null,
  };

  if (input.pin && input.pin.trim().length > 0) {
    dataToUpdate.pin = await bcrypt.hash(input.pin, 10);
    // Also reset lockout/failed attempts if resetting password
    dataToUpdate.failedAttempts = 0;
    dataToUpdate.lockedUntil = null;
  }

  const user = await prisma.user.update({
    where: { id: input.id },
    data: dataToUpdate,
  });

  revalidatePath('/admin/users');
  return user;
}

export const updateUserAction = createSafeAction(
  updateUserSchema,
  ['SUPER_ADMIN'],
  updateUser
);

const deleteUserSchema = z.object({
  id: z.string().uuid(),
});

async function deleteUser(input: z.infer<typeof deleteUserSchema>) {
  const user = await prisma.user.findUnique({
    where: { id: input.id },
  });

  if (!user) {
    throw new ActionError('User not found.');
  }

  if (user.role === 'SUPER_ADMIN') {
    throw new ActionError('Super Admin accounts cannot be deleted.');
  }

  await prisma.user.delete({
    where: { id: input.id },
  });

  revalidatePath('/admin/users');
  return { success: true };
}

export const deleteUserAction = createSafeAction(
  deleteUserSchema,
  ['SUPER_ADMIN'],
  deleteUser
);
