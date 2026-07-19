'use server';

import { createSafeAction } from '@/lib/safe-action';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';
import { ActionError } from '@/lib/safe-action';

const getStudentDashboardSchema = z.object({});

async function getStudentDashboard(_input: z.infer<typeof getStudentDashboardSchema>, user: any) {
  // Get sections the student is in
  const rosters = await prisma.roster.findMany({
    where: { studentId: user.universityId }
  });
  
  const sectionIds = rosters.map(r => r.sectionId);

  const [activities, events, gradebookSettings, gradebookRecords, sessions, submissions, sections] = await Promise.all([
    prisma.sectionActivity.findMany({
      where: {
        sectionId: { in: sectionIds }
      },
      include: {
        template: true,
        section: true,
        submissions: {
          where: { userId: user.userId }
        }
      },
      orderBy: { createdAt: 'desc' }
    }),
    prisma.calendarEvent.findMany({
      where: { sectionId: { in: sectionIds } },
      include: { section: { include: { course: true } }, instructor: true },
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
      include: { attendances: true }
    }),
    prisma.submission.findMany({
      where: { userId: user.userId, activity: { sectionId: { in: sectionIds } } },
      select: { score: true, activityId: true, activity: { select: { sectionId: true } } }
    }),
    prisma.section.findMany({
      where: { id: { in: sectionIds } },
      include: { course: true, instructor: true }
    })
  ]);

  return {
    activities,
    events,
    gradebookSettings,
    gradebookRecords,
    sessions,
    submissions,
    sections
  };
}

export const getStudentDashboardAction = createSafeAction(
  getStudentDashboardSchema,
  ['STUDENT'],
  getStudentDashboard,
);

const submitActivitySchema = z.object({
  activityId: z.string().uuid(),
  answers: z.record(z.string(), z.any()), // key: questionId, value: student answer
  focusLost: z.boolean().default(false),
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

  // Fetch activity to grade
  const activity = await prisma.sectionActivity.findUnique({
    where: { id: input.activityId },
    include: { template: true }
  });

  if (!activity) {
    throw new ActionError('Activity not found.');
  }

  const questions = activity.template.questions as any[];
  let correctCount = 0;
  let totalAutoGraded = 0;

  for (const q of questions) {
    if (q.type === 'MCQ') {
      totalAutoGraded++;
      const studentAnswer = input.answers[q.id];
      if (studentAnswer !== undefined && studentAnswer === q.correctIndex) {
        correctCount++;
      }
    } else if (q.type === 'PARSON') {
      totalAutoGraded++;
      const studentAnswer = input.answers[q.id]; // Expected array of lines
      if (Array.isArray(studentAnswer)) {
        const studentCode = studentAnswer.join('').replace(/\s+/g, '');
        const expectedCode = (q.correctCode || '').replace(/\s+/g, '');
        if (studentCode === expectedCode && expectedCode.length > 0) {
          correctCount++;
        }
      }
    } else if (q.type === 'DEBUG') {
      totalAutoGraded++;
      const studentAnswer = input.answers[q.id]; // Expected string code
      if (typeof studentAnswer === 'string') {
        const studentClean = studentAnswer.replace(/\\s+/g, '');
        const expectedClean = (q.correctedCode || '').replace(/\\s+/g, '');
        if (studentClean === expectedClean && expectedClean.length > 0) {
          correctCount++;
        }
      }
    }
    // ESSAY questions are manually graded, they do not contribute to auto-grade total
  }

  const score = totalAutoGraded > 0 ? (correctCount / totalAutoGraded) * 100 : 0;

  const submission = await prisma.submission.create({
    data: {
      userId: user.userId,
      activityId: input.activityId,
      score,
      focusLost: input.focusLost,
      answers: input.answers,
    }
  });

  // Check for active session and mark quiz attendance
  try {
    const activeSession = await prisma.classSession.findFirst({
      where: {
        sectionId: activity.sectionId,
        isActive: true
      }
    });

    if (activeSession) {
      const isExpired = activeSession.expiresAt && new Date() > new Date(activeSession.expiresAt);
      if (isExpired) {
        await prisma.classSession.update({
          where: { id: activeSession.id },
          data: { isActive: false }
        });
      } else {
        const attendance = await prisma.attendance.findUnique({
          where: {
            sessionId_userId: {
              sessionId: activeSession.id,
              userId: user.userId
            }
          }
        });

        if (attendance) {
          const autoPresent = activeSession.attendanceMode === 'QUIZ_ONLY';
          await prisma.attendance.update({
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

  return { score, submissionId: submission.id };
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
  const rosters = await prisma.roster.findMany({
    where: { studentId: user.universityId }
  });

  const sectionIds = rosters.map(r => r.sectionId);

  const activeSessions = await prisma.classSession.findMany({
    where: {
      sectionId: { in: sectionIds },
      isActive: true
    },
    include: {
      section: {
        include: {
          course: true
        }
      }
    }
  });

  const validSessions = [];
  for (const s of activeSessions) {
    if (s.expiresAt && new Date() > new Date(s.expiresAt)) {
      await prisma.classSession.update({
        where: { id: s.id },
        data: { isActive: false }
      });
    } else {
      validSessions.push(s);
    }
  }

  return validSessions;
}

export const getActiveStudentSessionsAction = createSafeAction(
  getActiveStudentSessionsSchema,
  ['STUDENT'],
  getActiveStudentSessions,
);
