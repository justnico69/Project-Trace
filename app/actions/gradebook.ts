'use server';

import { createSafeAction, ActionError } from '@/lib/safe-action';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { requireSectionOwnership } from '@/lib/auth/ownership';

// ---------------------------------------------------------------------------
// 1. saveGradebookRecordAction
// ---------------------------------------------------------------------------
const saveGradebookRecordSchema = z.object({
  sectionId: z.string(),
  studentId: z.string(),
  attendanceScore: z.number().min(0).max(100).nullable().optional(),
  quizzesScore: z.number().min(0).max(100).nullable().optional(),
  performanceScore: z.number().min(0).max(100).nullable().optional(),
  pitScore: z.number().min(0).max(100).nullable().optional(),
  prelimExam: z.number().min(0).max(100).nullable().optional(),
  midtermLabExam: z.number().min(0).max(100).nullable().optional(),
  midtermWrittenExam: z.number().min(0).max(100).nullable().optional(),
  finalLabExam: z.number().min(0).max(100).nullable().optional(),
  finalWrittenExam: z.number().min(0).max(100).nullable().optional(),
});

async function saveGradebookRecord(input: z.infer<typeof saveGradebookRecordSchema>, _user: any) {
  const { sectionId, studentId, ...scores } = input;

  await requireSectionOwnership(sectionId, _user);

  const student = await prisma.user.findUnique({ where: { id: studentId } });
  if (!student || !student.universityId) throw new ActionError('Student not found.');

  const enrollment = await prisma.roster.findFirst({
    where: { sectionId, studentId: student.universityId },
    select: { id: true },
  });

  if (!enrollment) {
    throw new ActionError('Student is not enrolled in this section.');
  }

  const record = await prisma.gradebookRecord.upsert({
    where: {
      sectionId_studentId: {
        sectionId,
        studentId,
      },
    },
    update: scores,
    create: {
      sectionId,
      studentId,
      ...scores,
    },
  });

  revalidatePath(`/instructor/sections/${sectionId}`);
  return { success: true, record };
}

export const saveGradebookRecordAction = createSafeAction(
  saveGradebookRecordSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  saveGradebookRecord
);

// ---------------------------------------------------------------------------
// 2. updateGradebookSettingsAction
// ---------------------------------------------------------------------------
const updateGradebookSettingsSchema = z.object({
  sectionId: z.string(),
  midtermQuizzesWeight: z.number().min(0).max(100),
  midtermAttendanceWeight: z.number().min(0).max(100),
  midtermPerformanceWeight: z.number().min(0).max(100),
  midtermPitWeight: z.number().min(0).max(100),
  midtermPrelimExamWeight: z.number().min(0).max(100),
  midtermExamWeight: z.number().min(0).max(100),

  finalQuizzesWeight: z.number().min(0).max(100),
  finalAttendanceWeight: z.number().min(0).max(100),
  finalPerformanceWeight: z.number().min(0).max(100),
  finalPitWeight: z.number().min(0).max(100),
  finalExamWeight: z.number().min(0).max(100),

  midtermContributionWeight: z.number().min(0).max(100),
  finalContributionWeight: z.number().min(0).max(100),
});

async function updateGradebookSettings(input: z.infer<typeof updateGradebookSettingsSchema>, _user: any) {
  const { sectionId, ...weights } = input;

  await requireSectionOwnership(sectionId, _user);

  // Validate weight sums
  const midtermSum =
    weights.midtermQuizzesWeight +
    weights.midtermAttendanceWeight +
    weights.midtermPerformanceWeight +
    weights.midtermPitWeight +
    weights.midtermPrelimExamWeight +
    weights.midtermExamWeight;

  const finalSum =
    weights.finalQuizzesWeight +
    weights.finalAttendanceWeight +
    weights.finalPerformanceWeight +
    weights.finalPitWeight +
    weights.finalExamWeight;

  const overallSum = weights.midtermContributionWeight + weights.finalContributionWeight;

  // We allow minor floating point inaccuracies, but check if they are close to 100
  if (Math.abs(midtermSum - 100) > 0.1) {
    throw new ActionError('Midterm period weights must sum up to 100%');
  }
  if (Math.abs(finalSum - 100) > 0.1) {
    throw new ActionError('Final period weights must sum up to 100%');
  }
  if (Math.abs(overallSum - 100) > 0.1) {
    throw new ActionError('Contribution weights must sum up to 100%');
  }

  const settings = await prisma.gradebookSettings.upsert({
    where: { sectionId },
    update: weights,
    create: {
      sectionId,
      ...weights,
    },
  });

  revalidatePath(`/instructor/sections/${sectionId}`);
  return { success: true, settings };
}

export const updateGradebookSettingsAction = createSafeAction(
  updateGradebookSettingsSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  updateGradebookSettings
);
