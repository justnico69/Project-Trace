'use server';

import { createSafeAction } from '@/lib/safe-action';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';
import { ActionError } from '@/lib/safe-action';
import { requireStudentAccessToActivity } from '@/lib/auth/ownership';

async function resolveStudentUniversityId(user: any) {
  if (user.universityId) {
    return user.universityId;
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: user.userId },
    select: { universityId: true },
  });

  if (!dbUser) {
    throw new ActionError('Student not found.');
  }

  return dbUser.universityId;
}

const getStudentDashboardSchema = z.object({});

async function getStudentDashboard(_input: z.infer<typeof getStudentDashboardSchema>, user: any) {
  const universityId = await resolveStudentUniversityId(user);

  // Get sections the student is in
  const rosters = await prisma.roster.findMany({
    where: { studentId: universityId },
    select: { sectionId: true },
  });
  
  const sectionIds = rosters.map(r => r.sectionId);

  if (sectionIds.length === 0) {
    return {
      activities: [],
      events: [],
      gradebookSettings: [],
      gradebookRecords: [],
      sessions: [],
      submissions: [],
      sections: [],
      gradebookColumns: [],
      gradebookScores: [],
      resources: [],
    };
  }

  const [activities, events, gradebookSettings, gradebookRecords, sessions, submissions, sections, gradebookColumns, gradebookScores, resources] = await Promise.all([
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
        template: {
          select: {
            id: true,
            title: true,
            description: true,
            flashcard: true,
            week: true,
            questions: true,
          }
        },
        section: {
          select: {
            id: true,
            name: true,
          }
        },
        submissions: {
          where: { userId: user.userId },
          select: { score: true }
        }
      },
      orderBy: { createdAt: 'desc' }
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
            course: { select: { title: true } }
          }
        },
        instructor: { select: { name: true } }
      },
      orderBy: { date: 'asc' }
    }),
    prisma.gradebookSettings.findMany({
      where: { sectionId: { in: sectionIds } }
    }),
    prisma.gradebookRecord.findMany({
      where: { studentId: user.userId, sectionId: { in: sectionIds } }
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
          where: { userId: user.userId },
          select: { status: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    }),
    prisma.submission.findMany({
      where: { userId: user.userId, activity: { sectionId: { in: sectionIds } } },
      take: 50,
      select: { score: true, activityId: true, activity: { select: { sectionId: true } } }
    }),
    prisma.section.findMany({
      where: { id: { in: sectionIds } },
      select: {
        id: true,
        name: true,
        course: { select: { title: true, code: true } },
        instructor: { select: { name: true } }
      }
    }),
    prisma.gradebookColumn.findMany({
      where: { sectionId: { in: sectionIds } }
    }),
    prisma.gradebookScore.findMany({
      where: { studentId: user.userId, column: { sectionId: { in: sectionIds } } }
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
        section: { select: { name: true } }
      }
    })
  ]);

  // Strip question details from template objects on dashboard list payload to minimize network serialization size
  const optimizedActivities = activities.map((act) => {
    if (!act.template?.questions) return act;
    const questionsCount = Array.isArray(act.template.questions) ? act.template.questions.length : 0;
    return {
      ...act,
      template: {
        ...act.template,
        questions: new Array(questionsCount).fill(null),
      },
    };
  });

  return {
    activities: optimizedActivities,
    events,
    gradebookSettings,
    gradebookRecords,
    sessions,
    submissions,
    sections,
    gradebookColumns,
    gradebookScores,
    resources
  };
}

export const getStudentDashboardAction = createSafeAction(
  getStudentDashboardSchema,
  ['STUDENT'],
  getStudentDashboard,
);

const submitActivitySchema = z.object({
  activityId: z.string().min(1),
  answers: z.record(z.string(), z.any()), // key: questionId, value: student answer
  focusLost: z.boolean().default(false),
  violationCount: z.number().default(0),
});

async function submitActivity(input: z.infer<typeof submitActivitySchema>, user: any) {
  // Check if already submitted
  const existing = await prisma.submission.findUnique({
    where: {
      userId_activityId: {
        userId: user.userId,
        activityId: input.activityId
      }
    }
  });

  if (existing) {
    throw new ActionError('You have already submitted this activity.');
  }

  const activityAccess = await requireStudentAccessToActivity(input.activityId, user);

  // Fetch activity to grade after access is confirmed
  const activity = await prisma.sectionActivity.findUnique({
    where: { id: activityAccess.id },
    include: { template: true }
  });

  if (!activity) {
    throw new ActionError('Activity not found.');
  }

  const questions = activity.template.questions as any[];
  let earnedScore = 0;
  let totalMaxScore = 0;
  let hasManualGrading = false;

  for (const q of questions) {
    const qMax = typeof q.maxScore === 'number' ? q.maxScore : 1;
    totalMaxScore += qMax;

    if (q.type === 'MCQ') {
      const studentAnswer = input.answers[q.id];
      if (studentAnswer !== undefined && studentAnswer === q.correctIndex) {
        earnedScore += qMax;
      }
    } else if (q.type === 'PARSON') {
      const studentAnswer = input.answers[q.id]; 
      if (Array.isArray(studentAnswer)) {
        const studentCode = studentAnswer.join('').replace(/\s+/g, '');
        const expectedCode = (q.correctCode || '').replace(/\s+/g, '');
        if (studentCode === expectedCode && expectedCode.length > 0) {
          earnedScore += qMax;
        }
      }
    } else if (q.type === 'DEBUG') {
      const studentAnswer = input.answers[q.id];
      if (typeof studentAnswer === 'string') {
        const studentClean = studentAnswer.replace(/\s+/g, '');
        const expectedClean = (q.correctedCode || '').replace(/\s+/g, '');
        if (studentClean === expectedClean && expectedClean.length > 0) {
          earnedScore += qMax;
        }
      }
    } else if (q.type === 'ESSAY') {
      hasManualGrading = true;
      // Essay contributes to totalMaxScore, but yields 0 earnedScore initially until manually graded.
    }
  }

  let score = totalMaxScore > 0 ? (earnedScore / totalMaxScore) * 100 : 0;

  // Apply anti-cheat point deduction if enabled for this activity
  if (activity.enableAntiCheatDeduction && input.violationCount >= activity.violationThreshold) {
    const threshold = activity.violationThreshold;
    const excessViolations = input.violationCount - (threshold - 1);
    let penalty = excessViolations * activity.deductionPerViolation;
    if (activity.maxAntiCheatDeduction !== null && activity.maxAntiCheatDeduction !== undefined) {
      penalty = Math.min(penalty, activity.maxAntiCheatDeduction);
    }
    score = Math.max(0, score - penalty);
  }

  const submission = await prisma.$transaction(async (tx) => {
    const newSubmission = await tx.submission.create({
      data: {
        userId: user.userId,
        activityId: input.activityId,
        score,
        focusLost: input.focusLost,
        violationCount: input.violationCount,
        answers: input.answers,
      }
    });

    // Check for active session and mark quiz attendance
    try {
      const activeSession = await tx.classSession.findFirst({
        where: {
          sectionId: activity.sectionId,
          isActive: true
        }
      });

      if (activeSession) {
        const isExpired = activeSession.expiresAt && new Date() > new Date(activeSession.expiresAt);
        if (isExpired) {
          await tx.classSession.update({
            where: { id: activeSession.id },
            data: { isActive: false }
          });
        } else {
          const attendance = await tx.attendance.findUnique({
            where: {
              sessionId_userId: {
                sessionId: activeSession.id,
                userId: user.userId
              }
            }
          });

          if (attendance) {
            const autoPresent = activeSession.attendanceMode === 'QUIZ_ONLY';
            await tx.attendance.update({
              where: { id: attendance.id },
              data: {
                quizSubmit: true,
                status: autoPresent ? 'PRESENT' : attendance.status
              }
            });
          }
        }
      }
    } catch (err) {
      console.error('Error auto-marking quiz attendance:', err);
    }

    return newSubmission;
  });

  return { 
    score: hasManualGrading ? null : score, 
    submissionId: submission.id 
  };
}

export const submitActivityAction = createSafeAction(
  submitActivitySchema,
  ['STUDENT'],
  submitActivity,
);

// ---------------------------------------------------------------------------
// getActiveStudentSessionsAction
// ---------------------------------------------------------------------------
const getActiveStudentSessionsSchema = z.object({});

async function getActiveStudentSessions(
  _input: z.infer<typeof getActiveStudentSessionsSchema>,
  user: any
) {
  const universityId = await resolveStudentUniversityId(user);

  const rosters = await prisma.roster.findMany({
    where: { studentId: universityId },
    select: { sectionId: true }
  });

  const sectionIds = rosters.map(r => r.sectionId);

  if (sectionIds.length === 0) {
    return [];
  }

  const activeSessions = await prisma.classSession.findMany({
    where: {
      sectionId: { in: sectionIds },
      isActive: true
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
              title: true
            }
          }
        }
      }
    }
  });

  const now = new Date();
  const expiredIds = activeSessions
    .filter(s => s.expiresAt && now > new Date(s.expiresAt))
    .map(s => s.id);

  if (expiredIds.length > 0) {
    await prisma.classSession.updateMany({
      where: { id: { in: expiredIds } },
      data: { isActive: false }
    });
  }

  return activeSessions.filter(s => !s.expiresAt || now <= new Date(s.expiresAt));
}

export const getActiveStudentSessionsAction = createSafeAction(
  getActiveStudentSessionsSchema,
  ['STUDENT'],
  getActiveStudentSessions,
);
