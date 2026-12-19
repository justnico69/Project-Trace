'use server';

import { randomUUID } from 'node:crypto';
import { createSafeAction, ActionError } from '@/lib/safe-action';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { requireSectionOwnership, requireEnrolledStudentsInSection } from '@/lib/auth/ownership';
import { ALLOWED_FINAL_GRADE_OVERRIDES } from '@/lib/grade-calculator';
import { normalizeGradeEntry } from '@/lib/excel-grade-parser';
import { buildDetailedQuestionReviews } from '@/lib/services/grading.service';
import { buildStudentActivityRows } from '@/lib/grade-feedback';
import { hasExactlyOneFeedbackTarget, normalizeSubmissionFeedback } from '@/lib/submission-feedback';
import { getGradebookDiagnosticError, type GradebookDiagnosticStage } from '@/lib/gradebook-diagnostics';

async function withGradebookDiagnostics<T>(
  context: {
    diagnosticId: string;
    action: 'bulkSavePeriodGrades' | 'postSectionGrades';
    stage: GradebookDiagnosticStage;
    sectionId: string;
    period: 'MIDTERM' | 'FINAL';
    entryCount?: number;
  },
  operation: () => Promise<T>
): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof ActionError) throw error;

    console.error(JSON.stringify({
      level: 'error',
      event: 'gradebook_submission_failed',
      ...context,
      ...getGradebookDiagnosticError(error),
    }));

    const operationName = {
      authorization: 'checking section access',
      enrollment: 'checking section enrollment',
      save: 'saving grades',
      post: 'posting grades',
    }[context.stage];
    throw new ActionError(
      `An error occurred while ${operationName}. Reference ID: ${context.diagnosticId}`
    );
  }
}

async function assertPeriodUnlocked(sectionId: string, period: 'MIDTERM' | 'FINAL') {
  const settings = await prisma.gradebookSettings.findUnique({
    where: { sectionId },
    select: { midtermPosted: true, finalPosted: true },
  });
  if (period === 'MIDTERM' && settings?.midtermPosted) {
    throw new ActionError('Midterm grades have already been posted and locked.');
  }
  if (period === 'FINAL' && settings?.finalPosted) {
    throw new ActionError('Final grades have already been posted and locked.');
  }
}

// ---------------------------------------------------------------------------
// 1. saveGradebookRecordAction (Overrides for defaults)
// ---------------------------------------------------------------------------
const saveGradebookRecordSchema = z.object({
  sectionId: z.string().uuid(),
  studentId: z.string().uuid(),
  midtermAttendanceScore: z.number().min(0).max(100).nullable().optional(),
  midtermQuizzesScore: z.number().min(0).max(100).nullable().optional(),
  finalAttendanceScore: z.number().min(0).max(100).nullable().optional(),
  finalQuizzesScore: z.number().min(0).max(100).nullable().optional(),
  finalGradeScore: z.number().min(0).max(100).nullable().optional(),
  finalGradeOverride: z.enum(ALLOWED_FINAL_GRADE_OVERRIDES).nullable().optional(),
});

async function saveGradebookRecord(input: z.infer<typeof saveGradebookRecordSchema>, _user: any) {
  const { sectionId, studentId, ...scores } = input;

  await requireSectionOwnership(sectionId, _user);
  await requireEnrolledStudentsInSection(sectionId, [studentId]);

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
  revalidatePath('/student');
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

  const column = await prisma.gradebookColumn.findFirst({
    where: { id: columnId, sectionId },
    select: { id: true },
  });
  if (!column) {
    throw new ActionError('Column not found in this section.');
  }

  await prisma.gradebookColumn.delete({
    where: { id: column.id },
  });

  revalidatePath(`/instructor/sections/${sectionId}`);
  revalidatePath('/student');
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
  sectionId: z.string().uuid(),
  columnId: z.string().uuid(),
  studentId: z.string().uuid(),
  score: z.number().min(0).nullable(),
});

async function saveGradebookScore(input: z.infer<typeof saveGradebookScoreSchema>, _user: any) {
  const { sectionId, columnId, studentId, score } = input;
  await requireSectionOwnership(sectionId, _user);
  await requireEnrolledStudentsInSection(sectionId, [studentId]);

  const column = await prisma.gradebookColumn.findFirst({
    where: { id: columnId, sectionId },
  });

  if (!column) throw new ActionError('Column not found in this section.');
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
  revalidatePath('/student');
  return { success: true, score: dbScore };
}

export const saveGradebookScoreAction = createSafeAction(
  saveGradebookScoreSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  saveGradebookScore
);

// ---------------------------------------------------------------------------
// 5b. savePeriodGradeAction (Single manual cell edit for Midterm / Final)
// ---------------------------------------------------------------------------
const savePeriodGradeSchema = z.object({
  sectionId: z.string().uuid(),
  studentId: z.string().uuid(),
  period: z.enum(['MIDTERM', 'FINAL']),
  grade: z.string().max(16).nullable(),
});

async function savePeriodGrade(input: z.infer<typeof savePeriodGradeSchema>, user: any) {
  const { sectionId, studentId, period, grade } = input;

  await requireSectionOwnership(sectionId, user);
  await assertPeriodUnlocked(sectionId, period);
  await requireEnrolledStudentsInSection(sectionId, [studentId]);

  let normalizedGrade: string | null = null;
  if (grade !== null) {
    const parsed = normalizeGradeEntry(grade);
    if (parsed.error) {
      throw new ActionError(parsed.error);
    }
    normalizedGrade = parsed.value;
  }

  const fieldData =
    period === 'MIDTERM'
      ? { midtermGrade: normalizedGrade }
      : { finalGrade: normalizedGrade };

  const record = await prisma.gradebookRecord.upsert({
    where: {
      sectionId_studentId: { sectionId, studentId },
    },
    update: fieldData,
    create: {
      sectionId,
      studentId,
      ...fieldData,
    },
  });

  revalidatePath(`/instructor/sections/${sectionId}`);
  return { success: true, record };
}

export const savePeriodGradeAction = createSafeAction(
  savePeriodGradeSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  savePeriodGrade
);

// ---------------------------------------------------------------------------
// 5c. bulkSavePeriodGradesAction (Spreadsheet Ctrl+V column fill-down)
// ---------------------------------------------------------------------------
const bulkPeriodGradeEntrySchema = z.object({
  studentId: z.string().uuid(),
  grade: z.string().max(16).nullable(),
  feedback: z.string().max(2000).nullable().optional(),
});

const bulkSavePeriodGradesSchema = z.object({
  sectionId: z.string().uuid(),
  period: z.enum(['MIDTERM', 'FINAL']),
  diagnosticId: z.string().uuid().optional(),
  entries: z.array(bulkPeriodGradeEntrySchema).min(1).max(300),
});

async function bulkSavePeriodGrades(input: z.infer<typeof bulkSavePeriodGradesSchema>, user: any) {
  const { sectionId, period, entries } = input;
  const diagnosticId = input.diagnosticId ?? randomUUID();
  const diagnosticContext = {
    diagnosticId,
    action: 'bulkSavePeriodGrades' as const,
    sectionId,
    period,
    entryCount: entries.length,
  };

  await withGradebookDiagnostics(
    { ...diagnosticContext, stage: 'authorization' },
    () => requireSectionOwnership(sectionId, user)
  );

  const dedupedMap = new Map<string, { grade: string | null; feedback?: string | null }>();
  for (const entry of entries) {
    let normalizedGrade: string | null = null;
    if (entry.grade !== null) {
      const parsed = normalizeGradeEntry(entry.grade);
      if (parsed.error) {
        throw new ActionError(parsed.error);
      }
      normalizedGrade = parsed.value;
    }
    dedupedMap.set(entry.studentId, {
      grade: normalizedGrade,
      ...(entry.feedback === undefined
        ? {}
        : { feedback: entry.feedback?.trim() || null }),
    });
  }

  const uniqueEntries = Array.from(dedupedMap.entries()).map(([studentId, values]) => ({
    studentId,
    ...values,
  }));

  await withGradebookDiagnostics(
    { ...diagnosticContext, stage: 'enrollment', entryCount: uniqueEntries.length },
    () => requireEnrolledStudentsInSection(sectionId, uniqueEntries.map((e) => e.studentId))
  );

  const records = await withGradebookDiagnostics(
    { ...diagnosticContext, stage: 'save', entryCount: uniqueEntries.length },
    () => prisma.$transaction(
      uniqueEntries.map(({ studentId, grade, feedback }) => {
        const fieldData: {
          midtermGrade?: string | null;
          finalGrade?: string | null;
          midtermFeedback?: string | null;
          finalFeedback?: string | null;
        } = period === 'MIDTERM'
          ? {
              midtermGrade: grade,
              ...(feedback === undefined ? {} : { midtermFeedback: feedback }),
            }
          : {
              finalGrade: grade,
              ...(feedback === undefined ? {} : { finalFeedback: feedback }),
            };
        return prisma.gradebookRecord.upsert({
          where: {
            sectionId_studentId: { sectionId, studentId },
          },
          update: fieldData,
          create: {
            sectionId,
            studentId,
            ...fieldData,
          },
        });
      })
    )
  );

  revalidatePath(`/instructor/sections/${sectionId}`);
  revalidatePath('/student');
  return { success: true, count: records.length, records };
}

export const bulkSavePeriodGradesAction = createSafeAction(
  bulkSavePeriodGradesSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  bulkSavePeriodGrades
);

const saveStudentPeriodFeedbackSchema = z.object({
  sectionId: z.string().uuid(),
  studentId: z.string().uuid(),
  period: z.enum(['MIDTERM', 'FINAL']),
  feedback: z.string().max(2000).nullable(),
});

async function saveStudentPeriodFeedback(
  input: z.infer<typeof saveStudentPeriodFeedbackSchema>,
  user: any
) {
  const { sectionId, studentId, period, feedback } = input;

  await requireSectionOwnership(sectionId, user);
  await requireEnrolledStudentsInSection(sectionId, [studentId]);

  const normalizedFeedback = feedback?.trim() || null;
  const feedbackField =
    period === 'MIDTERM'
      ? { midtermFeedback: normalizedFeedback }
      : { finalFeedback: normalizedFeedback };

  await prisma.gradebookRecord.upsert({
    where: { sectionId_studentId: { sectionId, studentId } },
    update: feedbackField,
    create: { sectionId, studentId, ...feedbackField },
  });

  revalidatePath(`/instructor/sections/${sectionId}`);
  revalidatePath('/student');
  return { success: true, feedback: normalizedFeedback };
}

export const saveStudentPeriodFeedbackAction = createSafeAction(
  saveStudentPeriodFeedbackSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  saveStudentPeriodFeedback
);

const getStudentSectionActivitySummarySchema = z.object({
  sectionId: z.string().uuid(),
  studentId: z.string().uuid(),
});

async function getStudentSectionActivitySummary(
  input: z.infer<typeof getStudentSectionActivitySummarySchema>,
  user: any
) {
  const { sectionId, studentId } = input;

  await requireSectionOwnership(sectionId, user);
  await requireEnrolledStudentsInSection(sectionId, [studentId]);

  const activities = await prisma.sectionActivity.findMany({
    where: { sectionId },
    select: {
      id: true,
      period: true,
      template: { select: { title: true } },
      submissions: {
        where: { userId: studentId },
        select: { score: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  const activityRows = buildStudentActivityRows(
    activities.map(({ id, period, template }) => ({
      id,
      title: template.title,
      period,
    })),
    activities.flatMap(({ id, submissions }) =>
      submissions.map(({ score }) => ({ activityId: id, score }))
    )
  );

  return { activities: activityRows };
}

export const getStudentSectionActivitySummaryAction = createSafeAction(
  getStudentSectionActivitySummarySchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  getStudentSectionActivitySummary
);

// ---------------------------------------------------------------------------
// 5d. postSectionGradesAction (Confirm, lock & publish Midterm/Final grades)
// ---------------------------------------------------------------------------
const postSectionGradesSchema = z.object({
  sectionId: z.string().uuid(),
  period: z.enum(['MIDTERM', 'FINAL']),
  diagnosticId: z.string().uuid().optional(),
});

async function postSectionGrades(input: z.infer<typeof postSectionGradesSchema>, user: any) {
  const { sectionId, period } = input;
  const diagnosticId = input.diagnosticId ?? randomUUID();
  const diagnosticContext = {
    diagnosticId,
    action: 'postSectionGrades' as const,
    sectionId,
    period,
  };

  await withGradebookDiagnostics(
    { ...diagnosticContext, stage: 'authorization' },
    async () => {
      await requireSectionOwnership(sectionId, user);
      await assertPeriodUnlocked(sectionId, period);
    }
  );

  const now = new Date();
  const lockData =
    period === 'MIDTERM'
      ? { midtermPosted: true, midtermPostedAt: now }
      : { finalPosted: true, finalPostedAt: now };

  const settings = await withGradebookDiagnostics(
    { ...diagnosticContext, stage: 'post' },
    () => prisma.gradebookSettings.upsert({
      where: { sectionId },
      update: lockData,
      create: {
        sectionId,
        ...lockData,
      },
    })
  );

  revalidatePath(`/instructor/sections/${sectionId}`);
  revalidatePath('/student');
  return { success: true, period, postedAt: now.toISOString(), settings };
}

export const postSectionGradesAction = createSafeAction(
  postSectionGradesSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  postSectionGrades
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

const saveSubmissionFeedbackSchema = z.object({
  submissionId: z.string().uuid().optional(),
  submissionGroupId: z.string().uuid().optional(),
  comment: z.string().max(2000),
}).refine(
  (input) => hasExactlyOneFeedbackTarget(input.submissionId, input.submissionGroupId),
  { message: 'Specify exactly one submission or submission group.' }
);

async function saveSubmissionFeedback(
  input: z.infer<typeof saveSubmissionFeedbackSchema>,
  user: any
) {
  const sectionId = input.submissionId
    ? (await prisma.submission.findUnique({
        where: { id: input.submissionId },
        select: { activity: { select: { sectionId: true } } },
      }))?.activity.sectionId
    : (await prisma.submissionGroup.findUnique({
        where: { id: input.submissionGroupId },
        select: { activity: { select: { sectionId: true } } },
      }))?.activity.sectionId;

  if (!sectionId) throw new ActionError('Submission not found.');

  await requireSectionOwnership(sectionId, user);
  const comment = normalizeSubmissionFeedback(input.comment);

  if (input.submissionId) {
    if (!comment) {
      await prisma.submissionFeedback.deleteMany({ where: { submissionId: input.submissionId } });
    } else {
      await prisma.submissionFeedback.upsert({
        where: { submissionId: input.submissionId },
        update: { comment },
        create: { submissionId: input.submissionId, comment },
      });
    }
  } else if (input.submissionGroupId) {
    if (!comment) {
      await prisma.submissionFeedback.deleteMany({ where: { submissionGroupId: input.submissionGroupId } });
    } else {
      await prisma.submissionFeedback.upsert({
        where: { submissionGroupId: input.submissionGroupId },
        update: { comment },
        create: { submissionGroupId: input.submissionGroupId, comment },
      });
    }
  }

  revalidatePath(`/instructor/sections/${sectionId}`);
  return { comment };
}

export const saveSubmissionFeedbackAction = createSafeAction(
  saveSubmissionFeedbackSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  saveSubmissionFeedback
);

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
          activityId: true,
          feedback: { select: { comment: true } },
          submissions: {
            select: {
              user: {
                select: { name: true, universityId: true }
              }
            }
          }
        }
      },
      feedback: { select: { comment: true } },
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
    individualFeedback: submission.feedback?.comment ?? null,
    groupFeedback: submission.submissionGroup?.activityId === submission.activityId
      ? submission.submissionGroup.feedback?.comment ?? null
      : null,
    detailedQuestions: buildDetailedQuestionReviews(questions, answers),
  };
}

export const getSubmissionDetailAction = createSafeAction(
  getSubmissionDetailSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  getSubmissionDetail
);

