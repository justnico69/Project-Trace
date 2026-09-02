'use server';

import { createSafeAction, ActionError } from '@/lib/safe-action';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { requireStudentAccessToActivity } from '@/lib/auth/ownership';
import { getStudentSectionContext, UserContext } from '@/lib/services/student.service';
import { 
  gradeActivitySubmission, 
  buildDetailedQuestionReviews 
} from '@/lib/services/grading.service';
import { markQuizAttendanceInTransaction } from '@/lib/services/attendance.service';

// ---------------------------------------------------------------------------
// Helpers & Data Aggregators
// ---------------------------------------------------------------------------

async function fetchStudentDashboardData(sectionIds: string[], userId: string) {
  const [
    activities,
    events,
    gradebookSettings,
    gradebookRecords,
    sessions,
    submissions,
    sections,
    gradebookColumns,
    gradebookScores,
    resources,
    submissionDrafts,
  ] = await Promise.all([
    prisma.sectionActivity.findMany({
      where: { sectionId: { in: sectionIds } },
      take: 50,
      select: {
        id: true,
        openMode: true,
        scheduledOpenAt: true,
        scheduledCloseAt: true,
        createdAt: true,
        isActive: true,
        dueDate: true,
        latePenalty: true,
        isFeedbackPublished: true,
        template: {
          select: {
            id: true,
            title: true,
            description: true,
            flashcard: true,
            week: true,
            questions: true,
          },
        },
        section: {
          select: {
            id: true,
            name: true,
          },
        },
        submissions: {
          where: { userId },
          select: { score: true, focusLost: true, violationCount: true, timeTaken: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.calendarEvent.findMany({
      where: { sectionId: { in: sectionIds } },
      take: 30,
      select: {
        id: true,
        title: true,
        date: true,
        startTime: true,
        endTime: true,
        section: {
          select: {
            name: true,
            course: { select: { title: true } },
          },
        },
        instructor: { select: { name: true } },
      },
      orderBy: { date: 'asc' },
    }),
    prisma.gradebookSettings.findMany({
      where: { sectionId: { in: sectionIds } },
    }),
    prisma.gradebookRecord.findMany({
      where: { studentId: userId, sectionId: { in: sectionIds } },
    }),
    prisma.classSession.findMany({
      where: { sectionId: { in: sectionIds } },
      take: 50,
      select: {
        id: true,
        createdAt: true,
        isActive: true,
        duration: true,
        updatedAt: true,
        attendances: {
          where: { userId },
          select: { status: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.submission.findMany({
      where: { userId, activity: { sectionId: { in: sectionIds } } },
      take: 50,
      select: {
        score: true,
        activityId: true,
        focusLost: true,
        violationCount: true,
        timeTaken: true,
        activity: { select: { sectionId: true } },
      },
    }),
    prisma.section.findMany({
      where: { id: { in: sectionIds } },
      select: {
        id: true,
        name: true,
        course: { select: { title: true, code: true } },
        instructor: { select: { name: true } },
      },
    }),
    prisma.gradebookColumn.findMany({
      where: { sectionId: { in: sectionIds } },
    }),
    prisma.gradebookScore.findMany({
      where: { studentId: userId, column: { sectionId: { in: sectionIds } } },
    }),
    prisma.sectionResource.findMany({
      where: { sectionId: { in: sectionIds } },
      take: 50,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        description: true,
        url: true,
        createdAt: true,
        section: { select: { name: true } },
      },
    }),
    prisma.submissionDraft.findMany({
      where: { userId, activity: { sectionId: { in: sectionIds } } },
      select: {
        activityId: true,
        updatedAt: true,
      },
    }),
  ]);

  return {
    activities,
    events,
    gradebookSettings,
    gradebookRecords,
    sessions,
    submissions,
    sections,
    gradebookColumns,
    gradebookScores,
    resources,
    submissionDrafts,
  };
}

// ---------------------------------------------------------------------------
// getStudentDashboardAction
// ---------------------------------------------------------------------------

const getStudentDashboardSchema = z.object({});

async function getStudentDashboard(_input: z.infer<typeof getStudentDashboardSchema>, user: UserContext) {
  const { sectionIds, pendingSection } = await getStudentSectionContext(user);

  if (sectionIds.length === 0) {
    return {
      activities: [],
      events: [],
      gradebookSettings: [],
      gradebookRecords: [],
      sessions: [],
      submissions: [],
      sections: pendingSection ? [pendingSection] : [],
      gradebookColumns: [],
      gradebookScores: [],
      resources: [],
      submissionDrafts: [],
      pendingSection,
    };
  }

  const dashboardData = await fetchStudentDashboardData(sectionIds, user.userId);

  return {
    ...dashboardData,
    pendingSection,
  };
}

export const getStudentDashboardAction = createSafeAction(
  getStudentDashboardSchema,
  ['STUDENT'],
  getStudentDashboard,
);

// ---------------------------------------------------------------------------
// submitActivityAction
// ---------------------------------------------------------------------------

const studentAnswerValueSchema = z.union([
  z.string(),
  z.number(),
  z.boolean(),
  z.array(z.string()),
  z.null(),
]);

const submitActivitySchema = z.object({
  activityId: z.string().min(1),
  answers: z.record(z.string(), studentAnswerValueSchema),
  focusLost: z.boolean().default(false),
  violationCount: z.number().min(0).max(100).default(0),
  timeTaken: z.number().int().nonnegative().optional(),
});

async function submitActivity(input: z.infer<typeof submitActivitySchema>, user: UserContext) {
  // Check if already submitted
  const existing = await prisma.submission.findUnique({
    where: {
      userId_activityId: {
        userId: user.userId,
        activityId: input.activityId,
      },
    },
  });

  if (existing) {
    throw new ActionError('You have already submitted this activity.');
  }

  const activityAccess = await requireStudentAccessToActivity(input.activityId, user);

  const activity = await prisma.sectionActivity.findUnique({
    where: { id: activityAccess.id },
    include: { template: true },
  });

  if (!activity) {
    throw new ActionError('Activity not found.');
  }

  // Calculate scores using dedicated grading service
  const { score, rawCalculatedScore, earnedScore, totalMaxScore, hasManualGrading } = gradeActivitySubmission(
    activity.template.questions,
    input.answers
  );

  let finalPercentage = rawCalculatedScore;
  let penaltyPoints = 0;
  let finalEarnedScore = earnedScore;

  if (!hasManualGrading && activity.latePenalty && activity.latePenalty > 0) {
    penaltyPoints = Math.round(earnedScore * (activity.latePenalty / 100));
    finalEarnedScore = Math.max(0, earnedScore - penaltyPoints);
    finalPercentage = totalMaxScore > 0 ? (finalEarnedScore / totalMaxScore) * 100 : 0;
  }

  let submission;
  try {
    submission = await prisma.$transaction(async (tx) => {
      // Re-verify inside transaction to catch concurrent race conditions
      const existingInTx = await tx.submission.findUnique({
        where: {
          userId_activityId: {
            userId: user.userId,
            activityId: input.activityId,
          },
        },
      });

      if (existingInTx) {
        throw new ActionError('You have already submitted this activity.');
      }

      const newSubmission = await tx.submission.create({
        data: {
          userId: user.userId,
          activityId: input.activityId,
          score: finalPercentage,
          focusLost: input.focusLost,
          violationCount: input.violationCount,
          timeTaken: input.timeTaken,
          answers: input.answers,
        },
      });

      // Auto-mark session attendance if an active quiz-only session exists
      await markQuizAttendanceInTransaction(tx, activity.sectionId, user.userId);

      // Clean up any in-progress draft for this activity
      await tx.submissionDraft.deleteMany({
        where: {
          userId: user.userId,
          activityId: input.activityId,
        },
      });

      return newSubmission;
    });
  } catch (error: any) {
    if (error instanceof ActionError) throw error;
    // Prisma P2002 is unique constraint violation
    if (error?.code === 'P2002') {
      throw new ActionError('You have already submitted this activity.');
    }
    throw error;
  }

  return {
    score: hasManualGrading ? null : finalPercentage,
    rawScore: hasManualGrading ? null : rawCalculatedScore,
    rawEarnedScore: earnedScore,
    finalEarnedScore,
    totalMaxScore,
    penaltyPoints,
    latePenalty: activity.latePenalty || 0,
    timeTaken: input.timeTaken ?? null,
    submissionId: submission.id,
  };
}

export const submitActivityAction = createSafeAction(
  submitActivitySchema,
  ['STUDENT'],
  submitActivity,
);

// ---------------------------------------------------------------------------
// saveActivityDraftAction (Auto-save in-progress answers & violations)
// ---------------------------------------------------------------------------

const parsonLineItemSchema = z.object({
  id: z.string(),
  content: z.string(),
});

const saveActivityDraftSchema = z.object({
  activityId: z.string().min(1),
  answers: z.record(z.string(), studentAnswerValueSchema),
  parsonLines: z.record(z.string(), z.array(parsonLineItemSchema)).optional(),
  violationCount: z.number().min(0).max(100).default(0),
});

async function saveActivityDraft(input: z.infer<typeof saveActivityDraftSchema>, user: UserContext) {
  // 1. Guard against payload abuse
  const rawSize = JSON.stringify(input.answers).length + (input.parsonLines ? JSON.stringify(input.parsonLines).length : 0);
  if (rawSize > 100_000) {
    throw new ActionError('Draft payload size exceeds allowable limit.');
  }

  // 2. Verify student access
  await requireStudentAccessToActivity(input.activityId, user);

  // 3. Reject if already submitted
  const existingSubmission = await prisma.submission.findUnique({
    where: {
      userId_activityId: {
        userId: user.userId,
        activityId: input.activityId,
      },
    },
    select: { id: true },
  });

  if (existingSubmission) {
    throw new ActionError('Activity has already been submitted.');
  }

  // 4. Upsert draft atomically
  const draft = await prisma.submissionDraft.upsert({
    where: {
      userId_activityId: {
        userId: user.userId,
        activityId: input.activityId,
      },
    },
    create: {
      userId: user.userId,
      activityId: input.activityId,
      answers: input.answers,
      parsonLines: input.parsonLines ? (input.parsonLines as unknown as Prisma.InputJsonValue) : Prisma.DbNull,
      violationCount: input.violationCount,
    },
    update: {
      answers: input.answers,
      parsonLines: input.parsonLines ? (input.parsonLines as unknown as Prisma.InputJsonValue) : Prisma.DbNull,
      violationCount: input.violationCount,
    },
    select: {
      updatedAt: true,
    },
  });

  return { success: true, savedAt: draft.updatedAt };
}

export const saveActivityDraftAction = createSafeAction(
  saveActivityDraftSchema,
  ['STUDENT'],
  saveActivityDraft,
);

// ---------------------------------------------------------------------------
// getActiveStudentSessionsAction
// ---------------------------------------------------------------------------

const getActiveStudentSessionsSchema = z.object({});

async function getActiveStudentSessions(
  _input: z.infer<typeof getActiveStudentSessionsSchema>,
  user: UserContext
) {
  const { sectionIds } = await getStudentSectionContext(user);

  if (sectionIds.length === 0) {
    return [];
  }

  const activeSessions = await prisma.classSession.findMany({
    where: {
      sectionId: { in: sectionIds },
      isActive: true,
    },
    select: {
      id: true,
      sectionId: true,
      code: true,
      attendanceMode: true,
      period: true,
      isActive: true,
      duration: true,
      expiresAt: true,
      endedAt: true,
      createdAt: true,
      section: {
        select: {
          id: true,
          name: true,
          course: {
            select: {
              title: true,
            },
          },
        },
      },
    },
  });

  // Filter out expired sessions in-memory without side-effect DB mutations (CQS compliance)
  const now = new Date();
  return activeSessions.filter((s) => !s.expiresAt || now <= new Date(s.expiresAt));
}

export const getActiveStudentSessionsAction = createSafeAction(
  getActiveStudentSessionsSchema,
  ['STUDENT'],
  getActiveStudentSessions,
);

// ---------------------------------------------------------------------------
// getStudentSubmissionReviewAction (Secure deadline-driven answer feedback)
// ---------------------------------------------------------------------------

const getStudentSubmissionReviewSchema = z.object({
  activityId: z.string().min(1),
});

async function getStudentSubmissionReview(
  input: z.infer<typeof getStudentSubmissionReviewSchema>,
  user: UserContext
) {
  // 1. Verify student access
  await requireStudentAccessToActivity(input.activityId, user);

  // 2. Fetch SectionActivity and the student's submission
  const activity = await prisma.sectionActivity.findUnique({
    where: { id: input.activityId },
    include: {
      template: true,
      section: {
        select: {
          id: true,
          name: true,
          course: { select: { title: true, code: true } },
        },
      },
    },
  });

  if (!activity) {
    throw new ActionError('Activity not found.');
  }

  const submission = await prisma.submission.findUnique({
    where: {
      userId_activityId: {
        userId: user.userId,
        activityId: input.activityId,
      },
    },
  });

  if (!submission) {
    throw new ActionError('No submission found for this activity.');
  }

  // 3. Determine if detailed feedback is unlocked (past close deadline OR manual instructor override)
  const now = new Date();
  const isPastCloseAt = activity.scheduledCloseAt ? now > new Date(activity.scheduledCloseAt) : false;
  const isUnlocked = isPastCloseAt || activity.isFeedbackPublished;

  // 4. Calculate scores & question review using grading service
  const { detailedQuestions, totalMaxScore, rawScore, unpenalizedScore } = buildDetailedQuestionReviews(
    activity.template.questions,
    submission.answers,
    submission.score
  );

  const latePenalty = activity.latePenalty || 0;
  const penaltyPoints = latePenalty > 0 ? Math.round(unpenalizedScore * (latePenalty / 100)) : 0;

  // 5. SECURITY GUARD: If NOT unlocked, return ONLY score metadata, ZERO question/answer details
  if (!isUnlocked) {
    return {
      isUnlocked: false,
      scheduledCloseAt: activity.scheduledCloseAt ? activity.scheduledCloseAt.toISOString() : null,
      dueDate: activity.dueDate ? activity.dueDate.toISOString() : null,
      score: submission.score,
      rawScore,
      unpenalizedScore,
      penaltyPoints,
      latePenalty,
      totalMaxScore,
      title: activity.template.title,
      description: activity.template.description,
      sectionName: activity.section.name,
      courseTitle: activity.section.course.title,
      submittedAt: submission.createdAt.toISOString(),
      timeTaken: submission.timeTaken ?? null,
      violationCount: submission.violationCount,
      focusLost: submission.focusLost,
      questions: null, // Strictly null to prevent devtools inspection
    };
  }

  // 6. If UNLOCKED: return full detailed question breakdown
  return {
    isUnlocked: true,
    scheduledCloseAt: activity.scheduledCloseAt ? activity.scheduledCloseAt.toISOString() : null,
    dueDate: activity.dueDate ? activity.dueDate.toISOString() : null,
    score: submission.score,
    rawScore,
    unpenalizedScore,
    penaltyPoints,
    latePenalty,
    totalMaxScore,
    title: activity.template.title,
    description: activity.template.description,
    sectionName: activity.section.name,
    courseTitle: activity.section.course.title,
    submittedAt: submission.createdAt.toISOString(),
    timeTaken: submission.timeTaken ?? null,
    violationCount: submission.violationCount,
    focusLost: submission.focusLost,
    questions: detailedQuestions,
  };
}

export const getStudentSubmissionReviewAction = createSafeAction(
  getStudentSubmissionReviewSchema,
  ['STUDENT'],
  getStudentSubmissionReview,
);
