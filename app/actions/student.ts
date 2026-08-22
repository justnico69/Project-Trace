'use server';

import { createSafeAction } from '@/lib/safe-action';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { ActionError } from '@/lib/safe-action';
import { requireStudentAccessToActivity } from '@/lib/auth/ownership';

async function resolveStudentInfo(user: any) {
  const dbUser = await prisma.user.findUnique({
    where: { id: user.userId },
    select: { id: true, universityId: true, email: true, name: true },
  });

  const universityId = (dbUser?.universityId || user.universityId || '').trim();
  const userId = user.userId;
  const userEmail = (dbUser?.email || user.email || '').trim();
  const userName = (dbUser?.name || user.name || '').trim();

  return { universityId, userId, userEmail, userName, dbUser };
}

const getStudentDashboardSchema = z.object({});

async function getStudentDashboard(_input: z.infer<typeof getStudentDashboardSchema>, user: any) {
  const { universityId, userId, userEmail, userName } = await resolveStudentInfo(user);

  // 1. Build search conditions for Roster matching (matching ID, UUID, Email, Name)
  const rosterConditions: any[] = [];

  if (universityId) {
    rosterConditions.push({ studentId: universityId });
    rosterConditions.push({ studentId: { equals: universityId, mode: 'insensitive' } });
  }

  if (userId) {
    rosterConditions.push({ studentId: userId });
  }

  if (userEmail) {
    rosterConditions.push({ studentId: userEmail });
    rosterConditions.push({ studentId: { equals: userEmail, mode: 'insensitive' } });
  }

  if (userName) {
    rosterConditions.push({ studentId: userName });
    rosterConditions.push({ studentId: { equals: userName, mode: 'insensitive' } });
  }

  // 2. Fetch rosters
  const rosters = rosterConditions.length > 0
    ? await prisma.roster.findMany({
        where: { OR: rosterConditions },
        select: { sectionId: true },
      })
    : [];
  
  let sectionIds = Array.from(new Set(rosters.map(r => r.sectionId)));

  // 3. If no active rosters found, check if student has a pending registration
  let pendingSection: any = null;
  if (sectionIds.length === 0) {
    const pendingConditions: any[] = [];
    if (universityId) {
      pendingConditions.push({ universityId });
      pendingConditions.push({ universityId: { equals: universityId, mode: 'insensitive' } });
    }
    if (userEmail) {
      pendingConditions.push({ email: userEmail });
      pendingConditions.push({ email: { equals: userEmail, mode: 'insensitive' } });
    }

    if (pendingConditions.length > 0) {
      const pending = await prisma.pendingRegistration.findFirst({
        where: { OR: pendingConditions, status: 'PENDING' },
        select: { sectionId: true }
      });

      if (pending?.sectionId) {
        pendingSection = await prisma.section.findUnique({
          where: { id: pending.sectionId },
          select: {
            id: true,
            name: true,
            course: { select: { title: true, code: true } },
            instructor: { select: { name: true } }
          }
        });
      }
    }
  }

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
      pendingSection,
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
          select: { score: true, focusLost: true, violationCount: true }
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
      select: { score: true, activityId: true, focusLost: true, violationCount: true, activity: { select: { sectionId: true } } }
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
  violationCount: z.number().min(0).max(100).default(0),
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
      if (studentAnswer !== undefined && studentAnswer !== null && Number(studentAnswer) === Number(q.correctIndex)) {
        earnedScore += qMax;
      }
    } else if (q.type === 'PARSON') {
      const studentAnswer = input.answers[q.id]; 
      const studentCode = Array.isArray(studentAnswer)
        ? studentAnswer.join('').replace(/\s+/g, '')
        : typeof studentAnswer === 'string'
        ? studentAnswer.replace(/\s+/g, '')
        : '';
      const expectedCode = (q.correctCode || '').replace(/\s+/g, '');
      if (studentCode.length > 0 && studentCode === expectedCode) {
        earnedScore += qMax;
      }
    } else if (q.type === 'DEBUG') {
      const studentAnswer = input.answers[q.id];
      const studentClean = typeof studentAnswer === 'string' ? studentAnswer.replace(/\s+/g, '') : '';
      const expectedClean = (q.correctedCode || '').replace(/\s+/g, '');
      if (studentClean.length > 0 && studentClean === expectedClean) {
        earnedScore += qMax;
      }
    } else if (q.type === 'ESSAY' || q.type === 'EXTERNAL_LINK') {
      hasManualGrading = true;
      // Contributes to totalMaxScore, but yields 0 earnedScore initially until manually graded.
    }
  }

  const score = totalMaxScore > 0 ? (earnedScore / totalMaxScore) * 100 : 0;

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

    // Clean up any in-progress draft for this activity
    await tx.submissionDraft.deleteMany({
      where: {
        userId: user.userId,
        activityId: input.activityId,
      },
    });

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
// saveActivityDraftAction (Auto-save in-progress answers & violations)
// ---------------------------------------------------------------------------
const saveActivityDraftSchema = z.object({
  activityId: z.string().min(1),
  answers: z.record(z.string(), z.any()),
  parsonLines: z.record(z.string(), z.any()).optional(),
  violationCount: z.number().min(0).max(100).default(0),
});

async function saveActivityDraft(input: z.infer<typeof saveActivityDraftSchema>, user: any) {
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
      parsonLines: input.parsonLines ? input.parsonLines : Prisma.DbNull,
      violationCount: input.violationCount,
    },
    update: {
      answers: input.answers,
      parsonLines: input.parsonLines ? input.parsonLines : Prisma.DbNull,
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
  user: any
) {
  const { universityId, userId, userEmail, userName } = await resolveStudentInfo(user);

  const rosterConditions: any[] = [];
  if (universityId) {
    rosterConditions.push({ studentId: universityId });
    rosterConditions.push({ studentId: { equals: universityId, mode: 'insensitive' } });
  }
  if (userId) rosterConditions.push({ studentId: userId });
  if (userEmail) {
    rosterConditions.push({ studentId: userEmail });
    rosterConditions.push({ studentId: { equals: userEmail, mode: 'insensitive' } });
  }
  if (userName) {
    rosterConditions.push({ studentId: userName });
    rosterConditions.push({ studentId: { equals: userName, mode: 'insensitive' } });
  }

  const rosters = rosterConditions.length > 0
    ? await prisma.roster.findMany({
        where: { OR: rosterConditions },
        select: { sectionId: true }
      })
    : [];

  const sectionIds = Array.from(new Set(rosters.map(r => r.sectionId)));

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
