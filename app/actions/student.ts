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
import { getVisiblePeriodFeedback } from '@/lib/grade-feedback';
import {
  getStudentSubmissionFeedback,
  hasStudentSubmissionFeedback,
} from '@/lib/submission-feedback';

// ---------------------------------------------------------------------------
// Helpers & Data Aggregators
// ---------------------------------------------------------------------------

async function fetchStudentDashboardData(sectionIds: string[], userId: string) {
  const [
    activities,
    gradeFeedbackActivities,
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
        period: true,
        gradebookColumnId: true,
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
          select: {
            score: true,
            focusLost: true,
            violationCount: true,
            timeTaken: true,
            feedback: { select: { id: true } },
            submissionGroup: {
              select: {
                activityId: true,
                feedback: { select: { id: true } },
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.sectionActivity.findMany({
      where: { sectionId: { in: sectionIds } },
      select: {
        id: true,
        sectionId: true,
        period: true,
        template: { select: { title: true } },
        submissions: {
          where: { userId },
          select: { score: true },
        },
      },
      orderBy: { createdAt: 'asc' },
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
      select: {
        sectionId: true,
        midtermPosted: true,
        midtermPostedAt: true,
        finalPosted: true,
        finalPostedAt: true,
      },
    }),
    prisma.gradebookRecord.findMany({
      where: { studentId: userId, sectionId: { in: sectionIds } },
      select: {
        id: true,
        sectionId: true,
        midtermGrade: true,
        finalGrade: true,
        midtermFeedback: true,
        finalFeedback: true,
      },
    }),
    prisma.classSession.findMany({
      where: { sectionId: { in: sectionIds } },
      take: 50,
      select: {
        id: true,
        sectionId: true,
        period: true,
        createdAt: true,
        isActive: true,
        duration: true,
        updatedAt: true,
        attendances: {
          where: { userId },
          select: { userId: true, status: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.submission.findMany({
      where: { userId, activity: { sectionId: { in: sectionIds } } },
      take: 50,
      select: {
        userId: true,
        score: true,
        activityId: true,
        focusLost: true,
        violationCount: true,
        timeTaken: true,
        activity: {
          select: {
            id: true,
            sectionId: true,
            period: true,
            gradebookColumnId: true,
            template: { select: { questions: true } },
          },
        },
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
      select: {
        id: true,
        sectionId: true,
        name: true,
        maxScore: true,
        weight: true,
        period: true,
      },
    }),
    prisma.gradebookScore.findMany({
      where: { studentId: userId, column: { sectionId: { in: sectionIds } } },
      select: {
        id: true,
        columnId: true,
        studentId: true,
        score: true,
        column: { select: { sectionId: true } },
      },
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

  const safeActivities = activities.map((activity) => ({
    ...activity,
    submissions: activity.submissions.map((submission) => {
      const { feedback, submissionGroup, ...safeSubmission } = submission;
      return {
        ...safeSubmission,
        hasFeedback: hasStudentSubmissionFeedback({
          submissionActivityId: activity.id,
          hasIndividualFeedback: Boolean(feedback),
          groupActivityId: submissionGroup?.activityId,
          hasGroupFeedback: Boolean(submissionGroup?.feedback),
        }),
      };
    }),
  }));

  const postedSettingsMap = new Map(
    gradebookSettings.map((s) => [
      s.sectionId,
      { midtermPosted: Boolean(s.midtermPosted), finalPosted: Boolean(s.finalPosted) },
    ])
  );

  // Security guard: mask unposted draft grades so students cannot see them before confirmation
  const safeGradebookRecords = gradebookRecords.map((rec) => {
    const flags = postedSettingsMap.get(rec.sectionId);
    return {
      id: rec.id,
      sectionId: rec.sectionId,
      midtermGrade: flags?.midtermPosted ? rec.midtermGrade : null,
      finalGrade: flags?.finalPosted ? rec.finalGrade : null,
      midtermFeedback: getVisiblePeriodFeedback(rec.midtermFeedback, Boolean(flags?.midtermPosted)),
      finalFeedback: getVisiblePeriodFeedback(rec.finalFeedback, Boolean(flags?.finalPosted)),
    };
  });

  const postedGradeFeedbackActivities = gradeFeedbackActivities
    .filter((activity) => {
      const flags = postedSettingsMap.get(activity.sectionId)
      const activityPeriod = activity.period.toUpperCase()
      return activityPeriod === 'MIDTERM'
        ? Boolean(flags?.midtermPosted)
        : activityPeriod === 'FINAL' && Boolean(flags?.finalPosted)
    })
    .map((activity) => ({
      id: activity.id,
      sectionId: activity.sectionId,
      period: activity.period,
      title: activity.template.title,
      submissions: activity.submissions,
    }));

  return {
    activities: safeActivities,
    gradeFeedbackActivities: postedGradeFeedbackActivities,
    events,
    gradebookSettings,
    gradebookRecords: safeGradebookRecords,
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
  partnerIds: z.array(z.string().uuid()).max(9).optional(), // max 10 members including leader
});

async function submitActivity(input: z.infer<typeof submitActivitySchema>, user: UserContext) {
  const allUserIds = [user.userId];
  if (input.partnerIds && input.partnerIds.length > 0) {
    // ensure unique
    input.partnerIds.forEach((id) => {
      if (!allUserIds.includes(id)) allUserIds.push(id);
    });
  }

  // Check if any user has already submitted
  const existingSubmissions = await prisma.submission.findMany({
    where: {
      activityId: input.activityId,
      userId: { in: allUserIds },
    },
    select: { userId: true, user: { select: { name: true } } },
  });

  if (existingSubmissions.length > 0) {
    const names = existingSubmissions.map(s => s.user.name).join(', ');
    throw new ActionError(`Submission rejected: ${names} already submitted this activity.`);
  }

  const activityAccess = await requireStudentAccessToActivity(input.activityId, user);

  const activity = await prisma.sectionActivity.findUnique({
    where: { id: activityAccess.id },
    include: { template: true },
  });

  if (!activity) {
    throw new ActionError('Activity not found.');
  }

  if (input.partnerIds && input.partnerIds.length > 0) {
    if (!activity.template.allowGroupSubmission) {
      throw new ActionError('Group submission is not enabled for this activity.');
    }
    if (allUserIds.length > activity.template.maxGroupSize) {
      throw new ActionError(`Maximum group size is ${activity.template.maxGroupSize}. You selected ${allUserIds.length}.`);
    }

    // Verify all partners are enrolled in the same section
    const sectionRoster = await prisma.roster.findMany({
      where: { sectionId: activity.sectionId },
      select: { studentId: true },
    });
    const sectionUnivIds = new Set(sectionRoster.map(r => r.studentId));

    const partners = await prisma.user.findMany({
      where: { id: { in: input.partnerIds } },
      select: { id: true, universityId: true, name: true },
    });

    if (partners.length !== input.partnerIds.length) {
      throw new ActionError('One or more selected partners were not found.');
    }

    for (const p of partners) {
      if (!sectionUnivIds.has(p.universityId)) {
        throw new ActionError(`Partner ${p.name} is not enrolled in this section.`);
      }
    }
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
      const existingInTx = await tx.submission.findMany({
        where: {
          activityId: input.activityId,
          userId: { in: allUserIds },
        },
        select: { userId: true },
      });

      if (existingInTx.length > 0) {
        throw new ActionError('One or more users have already submitted this activity.');
      }

      let groupId = null;
      if (input.partnerIds && input.partnerIds.length > 0) {
        const group = await tx.submissionGroup.create({
          data: { activityId: input.activityId },
        });
        groupId = group.id;
      }

      // Create submissions for all users
      const newSubmissions = await Promise.all(
        allUserIds.map((uid) =>
          tx.submission.create({
            data: {
              userId: uid,
              activityId: input.activityId,
              groupId,
              score: finalPercentage,
              focusLost: input.focusLost,
              violationCount: input.violationCount,
              timeTaken: input.timeTaken,
              answers: input.answers,
            },
          })
        )
      );

      // Auto-mark session attendance for all users if active quiz-only session exists
      await Promise.all(
        allUserIds.map((uid) =>
          markQuizAttendanceInTransaction(tx, activity.sectionId, uid).catch(() => {})
        )
      );

      // Clean up any in-progress drafts for these users
      await tx.submissionDraft.deleteMany({
        where: {
          activityId: input.activityId,
          userId: { in: allUserIds },
        },
      });

      return newSubmissions[0]; // Return leader's submission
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
    include: {
      feedback: { select: { comment: true } },
      submissionGroup: {
        select: {
          activityId: true,
          feedback: { select: { comment: true } },
        },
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
  const submissionFeedback = getStudentSubmissionFeedback({
    submissionActivityId: input.activityId,
    groupActivityId: submission.submissionGroup?.activityId,
    individualFeedback: submission.feedback?.comment,
    groupFeedback: submission.submissionGroup?.feedback?.comment,
  });

  // 5. SECURITY GUARD: If NOT unlocked, return ONLY score metadata, ZERO question/answer details
  if (!isUnlocked) {
    return {
      isUnlocked: false,
      ...submissionFeedback,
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
    ...submissionFeedback,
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

// ---------------------------------------------------------------------------
// getSectionRosterAction (for partner selection)
// ---------------------------------------------------------------------------

const getSectionRosterSchema = z.object({
  activityId: z.string().uuid(),
});

async function getSectionRoster(input: z.infer<typeof getSectionRosterSchema>, user: UserContext) {
  await requireStudentAccessToActivity(input.activityId, user);

  const activity = await prisma.sectionActivity.findUnique({
    where: { id: input.activityId },
    select: { 
      sectionId: true, 
      template: { 
        select: { 
          allowGroupSubmission: true, 
          maxGroupSize: true 
        } 
      } 
    },
  });

  if (!activity) throw new ActionError('Activity not found.');
  if (!activity.template.allowGroupSubmission) throw new ActionError('Group submission is not enabled for this activity.');

  const roster = await prisma.roster.findMany({
    where: { sectionId: activity.sectionId },
    include: {
      section: {
        select: {
          id: true,
          course: {
            select: { title: true }
          }
        }
      }
    }
  });

  // Fetch users matching the roster
  const studentIds = roster.map((r) => r.studentId);
  const users = await prisma.user.findMany({
    where: {
      universityId: { in: studentIds },
      id: { not: user.userId }, // Exclude current user
    },
    select: {
      id: true,
      universityId: true,
      name: true,
    },
    orderBy: { name: 'asc' },
  });

  // Find users who have already submitted this activity
  const existingSubmissions = await prisma.submission.findMany({
    where: {
      activityId: input.activityId,
      userId: { in: users.map(u => u.id) },
    },
    select: { userId: true },
  });

  const submittedUserIds = new Set(existingSubmissions.map(s => s.userId));

  return users.map(u => ({
    ...u,
    hasSubmitted: submittedUserIds.has(u.id),
  }));
}

export const getSectionRosterAction = createSafeAction(
  getSectionRosterSchema,
  ['STUDENT'],
  getSectionRoster,
);
