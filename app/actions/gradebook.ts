'use server';

import { createSafeAction, ActionError } from '@/lib/safe-action';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { requireSectionOwnership } from '@/lib/auth/ownership';
import { buildDetailedQuestionReviews } from '@/lib/services/grading.service';

// ---------------------------------------------------------------------------
// 1. saveGradebookRecordAction (Overrides for defaults)
// ---------------------------------------------------------------------------
const saveGradebookRecordSchema = z.object({
  sectionId: z.string(),
  studentId: z.string(),
  midtermAttendanceScore: z.number().min(0).max(100).nullable().optional(),
  midtermQuizzesScore: z.number().min(0).max(100).nullable().optional(),
  finalAttendanceScore: z.number().min(0).max(100).nullable().optional(),
  finalQuizzesScore: z.number().min(0).max(100).nullable().optional(),
  finalGradeOverride: z.string().nullable().optional(),
});

async function saveGradebookRecord(input: z.infer<typeof saveGradebookRecordSchema>, _user: any) {
  const { sectionId, studentId, ...scores } = input;

  await requireSectionOwnership(sectionId, _user);

  const student = await prisma.user.findUnique({ where: { id: studentId } });
  if (!student || !student.universityId) throw new ActionError('Student not found.');

  const cleanUnivId = student.universityId.trim();
  const enrollment = await prisma.roster.findFirst({
    where: {
      sectionId,
      OR: [
        { studentId: cleanUnivId },
        { studentId: { equals: cleanUnivId, mode: 'insensitive' } },
        { studentId: studentId },
      ],
    },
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
  finalQuizzesWeight: z.number().min(0).max(100),
  finalAttendanceWeight: z.number().min(0).max(100),
  midtermContributionWeight: z.number().min(0).max(100),
  finalContributionWeight: z.number().min(0).max(100),
  finalExamType: z.enum(['COMPREHENSIVE', 'NON_COMPREHENSIVE']).optional(),
});

async function updateGradebookSettings(input: z.infer<typeof updateGradebookSettingsSchema>, _user: any) {
  const { sectionId, ...settingsData } = input;

  await requireSectionOwnership(sectionId, _user);

  const overallSum = settingsData.midtermContributionWeight + settingsData.finalContributionWeight;

  if (Math.abs(overallSum - 100) > 0.1) {
    throw new ActionError('Contribution weights must sum up to 100%');
  }

  const settings = await prisma.gradebookSettings.upsert({
    where: { sectionId },
    update: settingsData,
    create: {
      sectionId,
      ...settingsData,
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

// ---------------------------------------------------------------------------
// 3. createGradebookColumnAction
// ---------------------------------------------------------------------------
const createGradebookColumnSchema = z.object({
  sectionId: z.string(),
  name: z.string().min(1),
  maxScore: z.number().min(1),
  weight: z.number().min(0).max(100),
  period: z.enum(['MIDTERM', 'FINAL']),
});

async function createGradebookColumn(input: z.infer<typeof createGradebookColumnSchema>, _user: any) {
  const { sectionId, ...data } = input;
  await requireSectionOwnership(sectionId, _user);

  const column = await prisma.gradebookColumn.create({
    data: {
      sectionId,
      ...data,
    },
  });

  revalidatePath(`/instructor/sections/${sectionId}`);
  return { success: true, column };
}

export const createGradebookColumnAction = createSafeAction(
  createGradebookColumnSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  createGradebookColumn
);

// ---------------------------------------------------------------------------
// 4. deleteGradebookColumnAction
// ---------------------------------------------------------------------------
const deleteGradebookColumnSchema = z.object({
  sectionId: z.string(),
  columnId: z.string(),
});

async function deleteGradebookColumn(input: z.infer<typeof deleteGradebookColumnSchema>, _user: any) {
  const { sectionId, columnId } = input;
  await requireSectionOwnership(sectionId, _user);

  await prisma.gradebookColumn.delete({
    where: { id: columnId },
  });

  revalidatePath(`/instructor/sections/${sectionId}`);
  return { success: true };
}

export const deleteGradebookColumnAction = createSafeAction(
  deleteGradebookColumnSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  deleteGradebookColumn
);

// ---------------------------------------------------------------------------
// 5. saveGradebookScoreAction
// ---------------------------------------------------------------------------
const saveGradebookScoreSchema = z.object({
  sectionId: z.string(),
  columnId: z.string(),
  studentId: z.string(),
  score: z.number().min(0).nullable(),
});

async function saveGradebookScore(input: z.infer<typeof saveGradebookScoreSchema>, _user: any) {
  const { sectionId, columnId, studentId, score } = input;
  await requireSectionOwnership(sectionId, _user);

  const column = await prisma.gradebookColumn.findUnique({
    where: { id: columnId },
  });

  if (!column) throw new ActionError('Column not found.');
  if (score !== null && score > column.maxScore) {
    throw new ActionError(`Score cannot exceed maximum points of ${column.maxScore}.`);
  }

  let dbScore;
  if (score === null) {
    await prisma.gradebookScore.deleteMany({
      where: { columnId, studentId },
    });
  } else {
    dbScore = await prisma.gradebookScore.upsert({
      where: {
        columnId_studentId: {
          columnId,
          studentId,
        },
      },
      update: { score },
      create: { columnId, studentId, score },
    });
  }

  revalidatePath(`/instructor/sections/${sectionId}`);
  return { success: true, score: dbScore };
}

export const saveGradebookScoreAction = createSafeAction(
  saveGradebookScoreSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  saveGradebookScore
);

// ---------------------------------------------------------------------------
// 5. overrideSubmissionScoreAction (Manual override for quiz submissions)
// ---------------------------------------------------------------------------
const overrideSubmissionScoreSchema = z.object({
  submissionId: z.string().uuid(),
  score: z.number().min(0).max(100),
});

async function overrideSubmissionScore(input: z.infer<typeof overrideSubmissionScoreSchema>, user: any) {
  const submission = await prisma.submission.findUnique({
    where: { id: input.submissionId },
    include: { activity: true }
  });

  if (!submission) throw new ActionError('Submission not found.');

  await requireSectionOwnership(submission.activity.sectionId, user);

  if (submission.groupId) {
    // Update all submissions in the same group
    await prisma.submission.updateMany({
      where: { groupId: submission.groupId },
      data: { score: input.score }
    });
  } else {
    await prisma.submission.update({
      where: { id: input.submissionId },
      data: { score: input.score }
    });
  }

  revalidatePath(`/instructor/sections/${submission.activity.sectionId}`);
  return { success: true, submission };
}

export const overrideSubmissionScoreAction = createSafeAction(
  overrideSubmissionScoreSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  overrideSubmissionScore
);

// ---------------------------------------------------------------------------
// 6. getSubmissionDetailAction (Fetch detailed answers & questions on demand)
// ---------------------------------------------------------------------------
const getSubmissionDetailSchema = z.object({
  submissionId: z.string().uuid(),
});

async function getSubmissionDetail(input: z.infer<typeof getSubmissionDetailSchema>, user: any) {
  const submission = await prisma.submission.findUnique({
    where: { id: input.submissionId },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          universityId: true,
        },
      },
      submissionGroup: {
        select: {
          submissions: {
            select: {
              user: {
                select: { name: true, universityId: true }
              }
            }
          }
        }
      },
      activity: {
        include: {
          template: true,
        },
      },
    },
  });

  if (!submission) throw new ActionError('Submission not found.');

  await requireSectionOwnership(submission.activity.sectionId, user);

  let questions: any[] = [];
  try {
    const rawQ = submission.activity.template.questions;
    if (typeof rawQ === 'string') {
      const parsed = JSON.parse(rawQ);
      if (Array.isArray(parsed)) questions = parsed;
    } else if (Array.isArray(rawQ)) {
      questions = rawQ;
    }
  } catch {
    questions = [];
  }

  const answers = (submission.answers as Record<string, any>) || {};

  let totalMaxScore = 0;
  if (Array.isArray(questions)) {
    questions.forEach((q: any) => {
      totalMaxScore += q?.maxScore || 1;
    });
  }
  if (totalMaxScore === 0) totalMaxScore = 10;

  const earnedPoints = Math.round((submission.score / 100) * totalMaxScore);

  return {
    submissionId: submission.id,
    studentName: submission.user.name,
    universityId: submission.user.universityId,
    quizTitle: submission.activity.template.title,
    score: submission.score,
    earnedPoints,
    totalMaxScore,
    violationCount: submission.violationCount,
    focusLost: submission.focusLost,
    timeTaken: submission.timeTaken,
    createdAt: submission.createdAt,
    questions,
    answers,
    groupId: submission.groupId,
    groupMembers: submission.submissionGroup?.submissions.map((s: any) => ({
      name: s.user.name,
      universityId: s.user.universityId
    })) || [],
    detailedQuestions: buildDetailedQuestionReviews(questions, answers),
  };
}

export const getSubmissionDetailAction = createSafeAction(
  getSubmissionDetailSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  getSubmissionDetail
);

