'use server';

import { revalidatePath } from 'next/cache';
import { createSafeAction, ActionError } from '@/lib/safe-action';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';
import { TokenPayload } from '@/lib/auth/jwt';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { requireSectionOwnership } from '@/lib/auth/ownership';
import { extractSubmittedLinks } from '@/lib/submission-links';

async function getAccessibleSectionIds(user: TokenPayload) {
  if (user.role === 'SUPER_ADMIN') {
    return null;
  }

  const sections = await prisma.section.findMany({
    where: { instructorId: user.userId },
    select: { id: true },
  });

  return sections.map((section) => section.id);
}

// ---------------------------------------------------------------------------
// 1. getPendingRegistrationsAction
// ---------------------------------------------------------------------------
const getPendingRegistrationsSchema = z.object({
  page: z.number().int().min(1).optional().default(1),
  pageSize: z.number().int().min(1).max(100).optional().default(20),
});

async function getPendingRegistrations(_input: z.infer<typeof getPendingRegistrationsSchema>, _user: any) {
  const { page, pageSize } = getPendingRegistrationsSchema.parse(_input);
  const sectionIds = await getAccessibleSectionIds(_user);
  const skip = (page - 1) * pageSize;

  const pendingRegistrations = sectionIds
    ? await prisma.pendingRegistration.findMany({
        where: {
          status: 'PENDING',
          sectionId: { in: sectionIds },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
      })
    : await prisma.pendingRegistration.findMany({
        where: { status: 'PENDING' },
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
      });

  const total = sectionIds
    ? await prisma.pendingRegistration.count({
        where: {
          status: 'PENDING',
          sectionId: { in: sectionIds },
        },
      })
    : await prisma.pendingRegistration.count({
        where: { status: 'PENDING' },
      });

  return {
    data: pendingRegistrations,
    page,
    pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export const getPendingRegistrationsAction = createSafeAction(
  getPendingRegistrationsSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  getPendingRegistrations,
);

// ---------------------------------------------------------------------------
// 2. approveStudentAction
// ---------------------------------------------------------------------------
const approveStudentSchema = z.object({
  pendingId: z.string().uuid(),
  sectionId: z.string().uuid(),
});

async function approveStudent(
  input: z.infer<typeof approveStudentSchema>,
  _user: any,
) {
  const pending = await prisma.pendingRegistration.findUnique({
    where: { id: input.pendingId },
  });

  if (!pending) {
    throw new ActionError('Pending registration not found.');
  }

  if (pending.sectionId && pending.sectionId !== input.sectionId) {
    throw new ActionError('Pending registration is assigned to a different section.');
  }

  await requireSectionOwnership(input.sectionId, _user);

  const existingUser = await prisma.user.findUnique({
    where: { universityId: pending.universityId },
  });

  if (existingUser) {
    throw new ActionError('User already exists.');
  }

  const cleanUnivId = pending.universityId.trim();

  const newUser = await prisma.$transaction(async (tx) => {
    const createdUser = await tx.user.create({
      data: {
        universityId: cleanUnivId,
        name: pending.name,
        email: pending.email,
        pin: pending.pin,
        role: 'STUDENT',
      },
    });

    await tx.roster.upsert({
      where: {
        sectionId_studentId: {
          sectionId: input.sectionId,
          studentId: cleanUnivId,
        },
      },
      update: {},
      create: {
        sectionId: input.sectionId,
        studentId: cleanUnivId,
      },
    });

    await tx.pendingRegistration.delete({
      where: { id: input.pendingId },
    });

    return createdUser;
  });

  return { id: newUser.id };
}

export const approveStudentAction = createSafeAction(
  approveStudentSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  approveStudent,
);

// ---------------------------------------------------------------------------
// 3. rejectStudentAction
// ---------------------------------------------------------------------------
const rejectStudentSchema = z.object({
  pendingId: z.string().uuid(),
});

async function rejectStudent(
  input: z.infer<typeof rejectStudentSchema>,
  _user: any,
) {
  const pending = await prisma.pendingRegistration.findUnique({
    where: { id: input.pendingId },
  });

  if (!pending) {
    throw new ActionError('Pending registration not found.');
  }

  if (pending.sectionId) {
    await requireSectionOwnership(pending.sectionId, _user);
  }

  await prisma.pendingRegistration.delete({
    where: { id: input.pendingId },
  });

  return { success: true };
}

export const rejectStudentAction = createSafeAction(
  rejectStudentSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  rejectStudent,
);

// ---------------------------------------------------------------------------
// 4. getInstructorStatsAction
// ---------------------------------------------------------------------------
const getInstructorStatsSchema = z.object({});

async function getInstructorStats(
  _input: z.infer<typeof getInstructorStatsSchema>,
  user: any,
) {
  const sectionIds = await getAccessibleSectionIds(user);

  const pendingCount = sectionIds
    ? await prisma.pendingRegistration.count({
        where: {
          status: 'PENDING',
          sectionId: { in: sectionIds },
        },
      })
    : await prisma.pendingRegistration.count({
        where: { status: 'PENDING' },
      });

  const sectionCount = sectionIds
    ? await prisma.section.count({
        where: { id: { in: sectionIds } },
      })
    : await prisma.section.count();

  const submissionCount = sectionIds
    ? await prisma.submission.count({
        where: { activity: { sectionId: { in: sectionIds } } },
      })
    : await prisma.submission.count();

  return { pendingCount, sectionCount, submissionCount };
}

export const getInstructorStatsAction = createSafeAction(
  getInstructorStatsSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  getInstructorStats,
);

// ---------------------------------------------------------------------------
// 5. createSectionAction
// ---------------------------------------------------------------------------
const createSectionSchema = z.object({
  name: z.string().min(1),
  courseId: z.string().uuid(),
});

async function createSection(
  input: z.infer<typeof createSectionSchema>,
  user: any,
) {
  const existing = await prisma.section.findFirst({
    where: {
      name: input.name,
      courseId: input.courseId,
      instructorId: user.userId,
    },
  });

  if (existing) {
    throw new ActionError('A section with this name already exists for this course.');
  }

  const section = await prisma.section.create({
    data: {
      name: input.name,
      courseId: input.courseId,
      instructorId: user.userId,
    },
  });

  return section;
}

export const createSectionAction = createSafeAction(
  createSectionSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  createSection,
);

// ---------------------------------------------------------------------------
// 5.1. updateSectionAction
// ---------------------------------------------------------------------------
const updateSectionSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  courseId: z.string().uuid(),
  colorCode: z.string().optional().nullable(),
});

async function updateSection(
  input: z.infer<typeof updateSectionSchema>,
  user: any,
) {
  const existingSection = await prisma.section.findUnique({
    where: { id: input.id },
  });

  if (!existingSection || existingSection.instructorId !== user.userId) {
    throw new ActionError('Section not found or unauthorized.');
  }

  // Check for duplicate name in the same course, excluding this section
  const duplicate = await prisma.section.findFirst({
    where: {
      name: input.name,
      courseId: input.courseId,
      instructorId: user.userId,
      id: { not: input.id },
    },
  });

  if (duplicate) {
    throw new ActionError('Another section with this name already exists for this course.');
  }

  const updated = await prisma.section.update({
    where: { id: input.id },
    data: {
      name: input.name,
      courseId: input.courseId,
      colorCode: input.colorCode,
    },
  });

  return updated;
}

export const updateSectionAction = createSafeAction(
  updateSectionSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  updateSection,
);

// ---------------------------------------------------------------------------
// 5.2. deleteSectionAction
// ---------------------------------------------------------------------------
const deleteSectionSchema = z.object({
  id: z.string().uuid(),
});

async function deleteSection(
  input: z.infer<typeof deleteSectionSchema>,
  user: any,
) {
  const existingSection = await prisma.section.findUnique({
    where: { id: input.id },
  });

  if (!existingSection || existingSection.instructorId !== user.userId) {
    throw new ActionError('Section not found or unauthorized.');
  }

  await prisma.section.delete({
    where: { id: input.id },
  });

  return { success: true };
}

export const deleteSectionAction = createSafeAction(
  deleteSectionSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  deleteSection,
);




// ---------------------------------------------------------------------------
// 6. getCoursesAction
// ---------------------------------------------------------------------------
const getCoursesSchema = z.object({});

async function getCourses(
  _input: z.infer<typeof getCoursesSchema>,
  _user: any,
) {
  const courses = await prisma.course.findMany({
    select: {
      id: true,
      code: true,
      title: true,
    },
  });

  return courses;
}

export const getCoursesAction = createSafeAction(
  getCoursesSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  getCourses,
);

// ---------------------------------------------------------------------------
// 7. getInstructorSectionsAction
// ---------------------------------------------------------------------------
const getInstructorSectionsSchema = z.object({});

async function getInstructorSections(
  _input: z.infer<typeof getInstructorSectionsSchema>,
  user: any,
) {
  const sections = await prisma.section.findMany({
    where: { instructorId: user.userId },
    select: {
      id: true,
      name: true,
      courseId: true,
      course: {
        select: {
          title: true,
        },
      },
    },
  });

  return sections;
}

export const getInstructorSectionsAction = createSafeAction(
  getInstructorSectionsSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  getInstructorSections,
);

// ---------------------------------------------------------------------------
// 8. uploadRosterAction
// ---------------------------------------------------------------------------
const studentRosterEntrySchema = z.object({
  studentId: z.string().min(1),
  name: z.string().optional().nullable(),
  email: z.string().optional().nullable(),
  program: z.string().optional().nullable(),
  level: z.string().optional().nullable(),
  contact: z.string().optional().nullable(),
  gender: z.string().optional().nullable(),
});

const uploadRosterSchema = z.object({
  sectionId: z.string().uuid(),
  students: z.array(studentRosterEntrySchema).optional(),
  studentIds: z.array(z.string()).optional(),
}).refine(data => (data.students && data.students.length > 0) || (data.studentIds && data.studentIds.length > 0), {
  message: 'At least one student must be provided',
});

async function uploadRoster(
  input: z.infer<typeof uploadRosterSchema>,
  _user: any,
) {
  await requireSectionOwnership(input.sectionId, _user);

  // Normalize input list
  const rawList: Array<{
    studentId: string;
    name?: string | null;
    email?: string | null;
    program?: string | null;
    level?: string | null;
    contact?: string | null;
    gender?: string | null;
  }> = input.students && input.students.length > 0
    ? input.students
    : (input.studentIds || []).map(id => ({ studentId: id }));

  // Deduplicate and clean student IDs in batch
  const uniqueMap = new Map<string, typeof rawList[0]>();
  for (const s of rawList) {
    const cleanId = s.studentId.trim();
    if (cleanId && !uniqueMap.has(cleanId)) {
      uniqueMap.set(cleanId, {
        ...s,
        studentId: cleanId,
        name: s.name?.trim() || null,
        email: s.email?.trim() || null,
        program: s.program?.trim() || null,
        level: s.level?.trim() || null,
        contact: s.contact?.trim() || null,
        gender: s.gender?.trim() || null,
      });
    }
  }

  const cleanStudents = Array.from(uniqueMap.values());
  if (cleanStudents.length === 0) {
    throw new ActionError('No valid student IDs found in upload.');
  }

  // 1. Prepare Roster Upserts
  const rosterUpsertOps = cleanStudents.map((student) => {
    return prisma.roster.upsert({
      where: {
        sectionId_studentId: {
          sectionId: input.sectionId,
          studentId: student.studentId,
        },
      },
      update: {
        name: student.name,
        email: student.email,
        program: student.program,
        level: student.level,
        contact: student.contact,
        gender: student.gender,
      },
      create: {
        sectionId: input.sectionId,
        studentId: student.studentId,
        name: student.name,
        email: student.email,
        program: student.program,
        level: student.level,
        contact: student.contact,
        gender: student.gender,
      },
    });
  });

  // 2. Check for existing User accounts
  const studentIds = cleanStudents.map(s => s.studentId);
  const existingUsers = await prisma.user.findMany({
    where: {
      OR: [
        { universityId: { in: studentIds } },
        { universityId: { in: studentIds.map(id => id.toLowerCase()) } },
      ],
    },
    select: { universityId: true },
  });

  const existingUnivIds = new Set(
    existingUsers.map(u => u.universityId.toLowerCase())
  );

  // 3. Auto-provision User accounts for students who don't have one yet
  const newStudents = cleanStudents.filter(
    s => !existingUnivIds.has(s.studentId.toLowerCase())
  );

  // Process password hashing sequentially with microtask yields between iterations.
  // Using work factor 10 (OWASP baseline) prevents CPU starvation and prevents blocking
  // the Node.js event loop during bulk roster imports.
  const userCreateData = [];
  for (const s of newStudents) {
    const defaultPin = s.studentId.slice(0, 6).padEnd(6, '0');
    const hashedPin = await bcrypt.hash(defaultPin, 10);
    userCreateData.push({
      universityId: s.studentId,
      name: s.name || `Student ${s.studentId}`,
      email: s.email || null,
      pin: hashedPin,
      role: 'STUDENT' as const,
      pinChanged: false,
    });
    // Yield to event loop to service concurrent HTTP traffic
    await new Promise(resolve => setImmediate(resolve));
  }

  const userCreateOps = userCreateData.map(data => prisma.user.create({ data }));

  // Execute all in a single transaction
  await prisma.$transaction([
    ...rosterUpsertOps,
    ...userCreateOps,
  ]);

  return {
    inserted: rosterUpsertOps.length,
    accountsCreated: newStudents.length,
    accountsExisting: cleanStudents.length - newStudents.length,
  };
}

export const uploadRosterAction = createSafeAction(
  uploadRosterSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  uploadRoster,
);

// ---------------------------------------------------------------------------
// 8.5. removeStudentFromSectionAction
// ---------------------------------------------------------------------------
const removeStudentFromSectionSchema = z.object({
  sectionId: z.string().uuid(),
  studentId: z.string().min(1),
});

async function removeStudentFromSection(
  input: z.infer<typeof removeStudentFromSectionSchema>,
  _user: any,
) {
  await requireSectionOwnership(input.sectionId, _user);

  await prisma.roster.deleteMany({
    where: {
      sectionId: input.sectionId,
      studentId: input.studentId,
    },
  });

  return { success: true };
}

export const removeStudentFromSectionAction = createSafeAction(
  removeStudentFromSectionSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  removeStudentFromSection,
);

// ---------------------------------------------------------------------------
// 9. getAdminStatsAction (SUPER_ADMIN only)
// ---------------------------------------------------------------------------
const getAdminStatsSchema = z.object({});

async function getAdminStats(
  _input: z.infer<typeof getAdminStatsSchema>,
  _user: any,
) {
  const [courseCount, instructorCount, submissionCount] = await Promise.all([
    prisma.course.count(),
    prisma.user.count({
      where: { role: 'INSTRUCTOR' },
    }),
    prisma.submission.count(),
  ]);

  return { courseCount, instructorCount, submissionCount };
}

export const getAdminStatsAction = createSafeAction(
  getAdminStatsSchema,
  ['SUPER_ADMIN'],
  getAdminStats,
);

// ---------------------------------------------------------------------------
// 10. getSubmissionsAction
// ---------------------------------------------------------------------------
const getSubmissionsSchema = z.object({
  page: z.number().int().min(1).optional().default(1),
  pageSize: z.number().int().min(1).max(100).optional().default(25),
  activityId: z.string().uuid().optional(),
});

async function getSubmissions(
  _input: z.infer<typeof getSubmissionsSchema>,
  _user: any,
) {
  const { page, pageSize, activityId } = getSubmissionsSchema.parse(_input);
  const sectionIds = await getAccessibleSectionIds(_user);
  const skip = (page - 1) * pageSize;

  const selectFields = {
    id: true,
    score: true,
    createdAt: true,
    focusLost: true,
    violationCount: true,
    groupId: true,
    answers: true,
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
    user: {
      select: {
        universityId: true,
        name: true,
      },
    },
    activity: {
      select: {
        template: {
          select: {
            title: true,
            questions: true,
          },
        },
      },
    },
  };

  const baseWhere: Prisma.SubmissionWhereInput = {};
  if (activityId) {
    baseWhere.activityId = activityId;
  }

  const submissions = sectionIds
    ? await prisma.submission.findMany({
        where: { ...baseWhere, activity: { sectionId: { in: sectionIds } } },
        orderBy: [{ user: { name: 'asc' } }, { createdAt: 'desc' }],
        skip,
        take: pageSize,
        select: selectFields,
      })
    : await prisma.submission.findMany({
        where: baseWhere,
        orderBy: [{ user: { name: 'asc' } }, { createdAt: 'desc' }],
        skip,
        take: pageSize,
        select: selectFields,
      });

  const total = sectionIds
    ? await prisma.submission.count({
        where: { ...baseWhere, activity: { sectionId: { in: sectionIds } } },
      })
    : await prisma.submission.count({ where: baseWhere });

  return {
    data: submissions.map((s) => {
      const { answers, ...submission } = s;
      let questions: any[] = [];
      let templateError = false;
      try {
        const rawQ = s.activity.template.questions;
        if (typeof rawQ === 'string') {
          const parsed = JSON.parse(rawQ);
          if (Array.isArray(parsed)) {
            questions = parsed;
          } else {
            templateError = true;
          }
        } else if (Array.isArray(rawQ)) {
          questions = rawQ;
        } else if (rawQ !== null && rawQ !== undefined) {
          templateError = true;
        }
      } catch (e) {
        templateError = true;
        questions = [];
      }

      const totalMaxScore = (!templateError && Array.isArray(questions) && questions.length > 0)
        ? questions.reduce((acc: number, q: any) => acc + (typeof q?.maxScore === 'number' ? q.maxScore : 1), 0)
        : 10; // Default to 10 points max if uncalculated or malformed

      const pointsEarned = Math.max(0, Math.round((s.score / 100) * totalMaxScore));
      const hasExternalLinkQuestion = questions.some((question: any) => question?.type === 'EXTERNAL_LINK');

      return {
        ...submission,
        quizTitle: s.activity.template.title,
        totalMaxScore,
        pointsEarned,
        templateError,
        hasExternalLinkQuestion,
        submittedLinks: extractSubmittedLinks(questions, answers),
      };
    }),
    page,
    pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export const getSubmissionsAction = createSafeAction(
  getSubmissionsSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  getSubmissions,
);

// ---------------------------------------------------------------------------
// 10b. getActivityScoresForCopyAction
// Returns ALL roster students (alphabetical) with their raw earned points
// for a specific activity. Students who didn't submit get score = 0.
// Designed for one-click copy-paste into external class record spreadsheets.
// ---------------------------------------------------------------------------
const getActivityScoresForCopySchema = z.object({
  activityId: z.string().uuid(),
  sectionId: z.string().uuid(),
});

async function getActivityScoresForCopy(
  input: z.infer<typeof getActivityScoresForCopySchema>,
  _user: any,
) {
  const { activityId, sectionId } = input;
  await requireSectionOwnership(sectionId, _user);

  // 1. Get all roster students for the section
  const rosterEntries = await prisma.roster.findMany({
    where: { sectionId },
    select: { studentId: true, name: true },
  });

  // 2. Resolve roster → User accounts (to match submissions by userId)
  const rosterStudentIds = rosterEntries.map(r => r.studentId.trim());
  const users = await prisma.user.findMany({
    where: {
      OR: [
        { universityId: { in: rosterStudentIds } },
        { id: { in: rosterStudentIds } },
      ],
      role: 'STUDENT',
    },
    select: { id: true, universityId: true, name: true },
  });

  // 3. Get the activity's template to calculate maxScore
  const activity = await prisma.sectionActivity.findFirst({
    where: { id: activityId, sectionId },
    select: {
      template: {
        select: { questions: true, title: true },
      },
    },
  });

  if (!activity) {
    throw new ActionError('Activity not found.');
  }

  let questions: any[] = [];
  try {
    const rawQ = activity.template.questions;
    if (typeof rawQ === 'string') {
      const parsed = JSON.parse(rawQ);
      if (Array.isArray(parsed)) questions = parsed;
    } else if (Array.isArray(rawQ)) {
      questions = rawQ;
    }
  } catch { questions = []; }

  const totalMaxScore = Array.isArray(questions) && questions.length > 0
    ? questions.reduce((acc: number, q: any) => acc + (typeof q?.maxScore === 'number' ? q.maxScore : 1), 0)
    : 10;

  // 4. Get all submissions for this activity
  const submissions = await prisma.submission.findMany({
    where: { activityId, activity: { sectionId } },
    select: { userId: true, score: true },
  });

  const submissionMap = new Map(submissions.map(s => [s.userId, s.score]));

  // 5. Build complete student list: roster name → user match → submission score
  //    Create a lookup from universityId → User
  const userByUnivId = new Map(users.map(u => [u.universityId, u]));

  const studentScores = rosterEntries.map(roster => {
    const rId = roster.studentId.trim();
    const user = userByUnivId.get(rId);
    const name = user?.name || roster.name || rId;
    const universityId = user?.universityId || rId;

    let earnedPoints = 0;
    let hasSubmitted = false;
    if (user && submissionMap.has(user.id)) {
      hasSubmitted = true;
      const percentScore = submissionMap.get(user.id)!;
      earnedPoints = Math.max(0, Math.round((percentScore / 100) * totalMaxScore));
    }

    return { universityId, name, earnedPoints, hasSubmitted };
  });

  // 6. Sort alphabetically by name
  studentScores.sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
  );

  return {
    quizTitle: activity.template.title,
    totalMaxScore,
    totalStudents: studentScores.length,
    submittedCount: studentScores.filter((student) => student.hasSubmitted).length,
    students: studentScores,
  };
}

export const getActivityScoresForCopyAction = createSafeAction(
  getActivityScoresForCopySchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  getActivityScoresForCopy,
);

// ---------------------------------------------------------------------------
// 11. startClassSessionAction
// ---------------------------------------------------------------------------
const startClassSessionSchema = z.object({
  sectionId: z.string().uuid(),
  title: z.string().min(1, 'Session title is required'),
  description: z.string().optional(),
  duration: z.number().max(300).nullable(), // minutes, max 5 hours
  attendanceMode: z.enum(['ROLL_CALL_AND_QUIZ', 'ROLL_CALL_ONLY', 'QUIZ_ONLY']),
  period: z.enum(['MIDTERM', 'FINAL']).default('MIDTERM'),
  agenda: z.array(z.object({
    id: z.string(),
    title: z.string(),
    duration: z.number(),
    notes: z.string()
  })).optional(),
});

async function startClassSession(
  input: z.infer<typeof startClassSessionSchema>,
  _user: any,
) {
  await requireSectionOwnership(input.sectionId, _user);

  if (input.attendanceMode === 'ROLL_CALL_AND_QUIZ' || input.attendanceMode === 'QUIZ_ONLY') {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const deployedQuizToday = await prisma.sectionActivity.findFirst({
      where: {
        sectionId: input.sectionId,
        OR: [
          {
            createdAt: {
              gte: todayStart,
              lte: todayEnd,
            }
          },
          {
            scheduledOpenAt: {
              gte: todayStart,
              lte: todayEnd,
            }
          }
        ]
      }
    });

    if (!deployedQuizToday) {
      throw new ActionError('You must deploy an active quiz for today before starting a session with this attendance mode.');
    }
  }

  // Fetch all rostered students for this section
  const sectionWithRosters = await prisma.section.findUnique({
    where: { id: input.sectionId },
    include: { rosters: true },
  });

  if (!sectionWithRosters) {
    throw new ActionError('Section not found.');
  }

  const rosterStudentIds = sectionWithRosters.rosters.map((r) => r.studentId);
  const users = await prisma.user.findMany({
    where: { universityId: { in: rosterStudentIds }, role: 'STUDENT' },
    select: { id: true }
  });

  const code = Math.floor(1000 + Math.random() * 9000).toString();
  const expiresAt = input.duration
    ? new Date(Date.now() + input.duration * 60 * 1000)
    : null;

  // Execute active session deactivation, session creation, and attendance seeding atomically
  const session = await prisma.$transaction(async (tx) => {
    await tx.classSession.updateMany({
      where: { sectionId: input.sectionId, isActive: true },
      data: { isActive: false },
    });

    const newSession = await tx.classSession.create({
      data: {
        sectionId: input.sectionId,
        code,
        title: input.title,
        description: input.description,
        attendanceMode: input.attendanceMode,
        period: input.period,
        duration: input.duration,
        expiresAt,
        agenda: input.agenda ? (input.agenda as any) : undefined,
        isActive: true,
      },
    });

    if (users.length > 0) {
      await tx.attendance.createMany({
        data: users.map((u) => ({
          sessionId: newSession.id,
          userId: u.id,
          rollCall: false,
          quizSubmit: false,
          status: 'ABSENT',
        })),
      });
    }

    return newSession;
  });

  return session;
}

export const startClassSessionAction = createSafeAction(
  startClassSessionSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  startClassSession,
);

// ---------------------------------------------------------------------------
// 12. endClassSessionAction
// ---------------------------------------------------------------------------
const endClassSessionSchema = z.object({
  sessionId: z.string().uuid(),
});

async function endClassSession(
  input: z.infer<typeof endClassSessionSchema>,
  _user: any,
) {
  const sessionToUpdate = await prisma.classSession.findUnique({ where: { id: input.sessionId } });
  if (!sessionToUpdate) {
    throw new ActionError('Session not found.');
  }

  await requireSectionOwnership(sessionToUpdate.sectionId, _user);

  const now = new Date();
  const elapsed = Math.round((now.getTime() - new Date(sessionToUpdate.createdAt).getTime()) / 60000);
  const finalDuration = sessionToUpdate.duration ? Math.min(sessionToUpdate.duration, elapsed) : elapsed;

  const session = await prisma.classSession.update({
    where: { id: input.sessionId },
    data: { 
      isActive: false,
      duration: finalDuration,
      endedAt: now,
    },
  });

  return session;
}

export const endClassSessionAction = createSafeAction(
  endClassSessionSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  endClassSession,
);

// ---------------------------------------------------------------------------
// 13. updateRollCallAction
// ---------------------------------------------------------------------------
const updateRollCallSchema = z.object({
  sessionId: z.string().uuid(),
  studentId: z.string().uuid(), // user.id
  present: z.boolean(),
});

async function updateRollCall(
  input: z.infer<typeof updateRollCallSchema>,
  _user: any,
) {
  const attendance = await prisma.attendance.findUnique({
    where: {
      sessionId_userId: {
        sessionId: input.sessionId,
        userId: input.studentId,
      },
    },
  });

  if (!attendance) {
    throw new ActionError('Attendance record not found.');
  }

  const session = await prisma.classSession.findUnique({
    where: { id: input.sessionId },
    select: { sectionId: true },
  });

  if (!session) {
    throw new ActionError('Session not found.');
  }

  await requireSectionOwnership(session.sectionId, _user);

  const updated = await prisma.attendance.update({
    where: { id: attendance.id },
    data: {
      rollCall: input.present,
      // If we mark them present at roll call, set status to PRESENT. If we uncheck, set to ABSENT.
      status: input.present ? 'PRESENT' : 'ABSENT',
    },
  });

  return updated;
}

export const updateRollCallAction = createSafeAction(
  updateRollCallSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  updateRollCall,
);

// ---------------------------------------------------------------------------
// 14. updateAttendanceStatusAction
// ---------------------------------------------------------------------------
const updateAttendanceStatusSchema = z.object({
  sessionId: z.string().uuid(),
  studentId: z.string().uuid(), // user.id
  status: z.enum(['PRESENT', 'LATE', 'ABSENT']),
});

async function updateAttendanceStatus(
  input: z.infer<typeof updateAttendanceStatusSchema>,
  _user: any,
) {
  const attendance = await prisma.attendance.findUnique({
    where: {
      sessionId_userId: {
        sessionId: input.sessionId,
        userId: input.studentId,
      },
    },
  });

  if (!attendance) {
    throw new ActionError('Attendance record not found.');
  }

  const session = await prisma.classSession.findUnique({
    where: { id: input.sessionId },
    select: { sectionId: true },
  });

  if (!session) {
    throw new ActionError('Session not found.');
  }

  await requireSectionOwnership(session.sectionId, _user);

  const updated = await prisma.attendance.update({
    where: { id: attendance.id },
    data: {
      status: input.status,
    },
  });

  return updated;
}

export const updateAttendanceStatusAction = createSafeAction(
  updateAttendanceStatusSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  updateAttendanceStatus,
);

// ---------------------------------------------------------------------------
// 15. getSessionDataAction (supports optional sessionId for drill-down)
// ---------------------------------------------------------------------------
const getSessionDataSchema = z.object({
  sectionId: z.string().uuid(),
  sessionId: z.string().uuid().optional(),
});

async function getSessionData(
  input: z.infer<typeof getSessionDataSchema>,
  _user: any,
) {
  // If a specific sessionId was requested (drill-down), fetch that directly
  if (input.sessionId) {
    const sessionAccess = await prisma.classSession.findUnique({
      where: { id: input.sessionId },
      select: { id: true, sectionId: true, isActive: true },
    });

    if (sessionAccess) {
      await requireSectionOwnership(sessionAccess.sectionId, _user);

      const session = await prisma.classSession.findUnique({
        where: { id: input.sessionId },
      });

      if (!session) {
        return { session: null, attendances: [], isHistory: false };
      }

      const attendances = await prisma.attendance.findMany({
        where: { sessionId: session.id },
        include: {
          user: {
            select: {
              id: true,
              universityId: true,
              name: true,
            },
          },
        },
        orderBy: {
          user: {
            name: 'asc',
          },
        },
      });
      return { session, attendances, isHistory: !session.isActive };
    }
    return { session: null, attendances: [], isHistory: false };
  }

  // Default behavior: find active session or latest closed
  await requireSectionOwnership(input.sectionId, _user);

  let session = await prisma.classSession.findFirst({
    where: { sectionId: input.sectionId, isActive: true },
    orderBy: { createdAt: 'desc' },
  });

  let isHistory = false;

  if (session) {
    if (session.expiresAt && new Date() > new Date(session.expiresAt)) {
      session = await prisma.classSession.update({
        where: { id: session.id },
        data: { 
          isActive: false,
          endedAt: session.expiresAt,
        },
      });
      isHistory = true;
    }
  } else {
    // No active session — don't fetch latest closed anymore,
    // let the history view handle that
    return { session: null, attendances: [], isHistory: false };
  }

  if (session) {
    const attendances = await prisma.attendance.findMany({
      where: { sessionId: session.id },
      include: {
        user: {
          select: {
            id: true,
            universityId: true,
            name: true,
          },
        },
      },
      orderBy: {
        user: {
          name: 'asc',
        },
      },
    });

    return { session, attendances, isHistory };
  }

  return { session: null, attendances: [], isHistory: false };
}

export const getSessionDataAction = createSafeAction(
  getSessionDataSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  getSessionData,
);

// ---------------------------------------------------------------------------
// 16. getSessionHistoryAction
// ---------------------------------------------------------------------------
const getSessionHistorySchema = z.object({
  sectionId: z.string().uuid(),
  page: z.number().int().min(1).optional().default(1),
  pageSize: z.number().int().min(1).max(100).optional().default(20),
});

async function getSessionHistory(
  input: z.infer<typeof getSessionHistorySchema>,
  _user: any,
) {
  await requireSectionOwnership(input.sectionId, _user);
  const { page, pageSize } = getSessionHistorySchema.parse(input);
  const skip = (page - 1) * pageSize;
  const sessions = await prisma.classSession.findMany({
    where: { sectionId: input.sectionId },
    orderBy: { createdAt: 'desc' },
    skip,
    take: pageSize,
    include: {
      _count: {
        select: { attendances: true },
      },
    },
  });

  const total = await prisma.classSession.count({
    where: { sectionId: input.sectionId },
  });

  const sessionIds = sessions.map((s) => s.id);

  const attendanceGroups = await prisma.attendance.groupBy({
    by: ['sessionId', 'status'],
    where: { sessionId: { in: sessionIds } },
    _count: { _all: true },
  });

  // Map to a cleaner format with status counts
  const history = sessions.map((s) => {
    const presentCount = attendanceGroups.find((g) => g.sessionId === s.id && g.status === 'PRESENT')?._count._all || 0;
    const lateCount = attendanceGroups.find((g) => g.sessionId === s.id && g.status === 'LATE')?._count._all || 0;
    const absentCount = attendanceGroups.find((g) => g.sessionId === s.id && g.status === 'ABSENT')?._count._all || 0;

    const endedAt = s.endedAt || (s.isActive ? null : s.updatedAt);

    // Compute actual duration in minutes
    let durationMins = 0;
    if (s.isActive) {
      const elapsed = Math.round((Date.now() - new Date(s.createdAt).getTime()) / 60000);
      durationMins = s.duration ? Math.min(s.duration, elapsed) : elapsed;
    } else {
      durationMins = s.duration ?? Math.round((new Date(endedAt || s.updatedAt).getTime() - new Date(s.createdAt).getTime()) / 60000);
    }
    durationMins = Math.max(0, durationMins);

    return {
      id: s.id,
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
      endedAt,
      attendanceMode: s.attendanceMode,
      isActive: s.isActive,
      duration: s.duration,
      expiresAt: s.expiresAt,
      durationMins,
      totalStudents: s._count.attendances,
      presentCount,
      lateCount,
      absentCount,
    };
  });

  return {
    data: history,
    page,
    pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export const getSessionHistoryAction = createSafeAction(
  getSessionHistorySchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  getSessionHistory,
);

// ---------------------------------------------------------------------------
// 17. getWeeklyHoursAction
// ---------------------------------------------------------------------------
const getWeeklyHoursSchema = z.object({});

async function getWeeklyHours(
  _input: z.infer<typeof getWeeklyHoursSchema>,
  user: TokenPayload,
) {
  try {
    // Get the current week's Monday and Sunday
    const now = new Date();
    const dayOfWeek = now.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
    const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(now);
    monday.setDate(now.getDate() + mondayOffset);
    monday.setHours(0, 0, 0, 0);

    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    sunday.setHours(23, 59, 59, 999);

    // Get all instructor's sections
    const sections = await prisma.section.findMany({
      where: { instructorId: user.userId },
      select: { id: true },
    });

    const sectionIds = sections.map((s) => s.id);

    // Get all sessions this week across all sections
    const sessions = await prisma.classSession.findMany({
      where: {
        sectionId: { in: sectionIds },
        createdAt: { gte: monday, lte: sunday },
      },
    });

    // Compute total hours
    let totalMinutes = 0;
    for (const s of sessions) {
      let durationMins = 0;
      if (s.isActive) {
        const elapsed = Math.round((Date.now() - new Date(s.createdAt).getTime()) / 60000);
        durationMins = s.duration ? Math.min(s.duration, elapsed) : elapsed;
      } else {
        durationMins = s.duration ?? Math.round((new Date(s.updatedAt).getTime() - new Date(s.createdAt).getTime()) / 60000);
      }
      totalMinutes += Math.max(0, durationMins);
    }

    const totalHours = Math.round((totalMinutes / 60) * 10) / 10; // 1 decimal

    // Get the instructor's goal
    const instructor = await prisma.user.findUnique({
      where: { id: user.userId },
      select: { weeklyHoursGoal: true },
    });

    return {
      totalHours,
      goal: instructor?.weeklyHoursGoal ?? 20,
      weekStart: monday.toISOString(),
      weekEnd: sunday.toISOString(),
    };
  } catch (err) {
    console.error('Error in getWeeklyHours server action:', err);
    throw err;
  }
}

export const getWeeklyHoursAction = createSafeAction(
  getWeeklyHoursSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  getWeeklyHours,
);

// ---------------------------------------------------------------------------
// 18. updateWeeklyGoalAction
// ---------------------------------------------------------------------------
const updateWeeklyGoalSchema = z.object({
  goal: z.number().min(1).max(168), // Max 168 hours in a week
});

async function updateWeeklyGoal(
  input: z.infer<typeof updateWeeklyGoalSchema>,
  user: any,
) {
  await prisma.user.update({
    where: { id: user.userId },
    data: { weeklyHoursGoal: input.goal },
  });
  return { success: true };
}

export const updateWeeklyGoalAction = createSafeAction(
  updateWeeklyGoalSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  updateWeeklyGoal,
);

// ---------------------------------------------------------------------------
// 19. createResourceAction
// ---------------------------------------------------------------------------
const createResourceSchema = z.object({
  sectionId: z.string().uuid(),
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  url: z.string().url('Must be a valid URL'),
});

async function createResource(input: z.infer<typeof createResourceSchema>, _user: any) {
  await requireSectionOwnership(input.sectionId, _user);
  const resource = await prisma.sectionResource.create({
    data: {
      sectionId: input.sectionId,
      title: input.title,
      description: input.description,
      url: input.url,
    },
  });
  return resource;
}

export const createResourceAction = createSafeAction(
  createResourceSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  createResource,
);

// ---------------------------------------------------------------------------
// 20. deleteResourceAction
// ---------------------------------------------------------------------------
const deleteResourceSchema = z.object({
  resourceId: z.string().uuid(),
});

async function deleteResource(input: z.infer<typeof deleteResourceSchema>, _user: any) {
  const resource = await prisma.sectionResource.findUnique({
    where: { id: input.resourceId },
    select: { sectionId: true },
  });

  if (!resource) {
    throw new ActionError('Resource not found');
  }

  await requireSectionOwnership(resource.sectionId, _user);

  await prisma.sectionResource.delete({
    where: { id: input.resourceId },
  });

  return { success: true };
}

export const deleteResourceAction = createSafeAction(
  deleteResourceSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  deleteResource,
);

// ---------------------------------------------------------------------------
// 21. resetSubmissionAction (Reset student quiz attempt)
// ---------------------------------------------------------------------------
const resetSubmissionSchema = z.object({
  submissionId: z.string().uuid(),
});

async function resetSubmission(input: z.infer<typeof resetSubmissionSchema>, user: any) {
  const submission = await prisma.submission.findUnique({
    where: { id: input.submissionId },
    include: {
      activity: {
        select: {
          id: true,
          sectionId: true,
        },
      },
      user: {
        select: {
          id: true,
          name: true,
          universityId: true,
        },
      },
    },
  });

  if (!submission) {
    throw new ActionError('Submission not found.');
  }

  await requireSectionOwnership(submission.activity.sectionId, user);

  await prisma.$transaction(async (tx) => {
    if (submission.groupId) {
      const groupSubmissions = await tx.submission.findMany({
        where: { groupId: submission.groupId },
        select: { userId: true },
      });
      const userIds = groupSubmissions.map((s) => s.userId);

      // 1. Delete all submissions for this group
      await tx.submission.deleteMany({
        where: { groupId: submission.groupId },
      });

      // 2. Delete drafts for all members of this group
      await tx.submissionDraft.deleteMany({
        where: {
          userId: { in: userIds },
          activityId: submission.activityId,
        },
      });

      // 3. Clean up the submissionGroup record
      await tx.submissionGroup.delete({
        where: { id: submission.groupId },
      }).catch(() => {});
    } else {
      // 1. Delete single submission
      await tx.submission.delete({
        where: { id: input.submissionId },
      });

      // 2. Delete any lingering draft for this user & activity
      await tx.submissionDraft.deleteMany({
        where: {
          userId: submission.userId,
          activityId: submission.activityId,
        },
      });
    }
  });

  revalidatePath(`/instructor/sections/${submission.activity.sectionId}`);
  return {
    success: true,
    studentName: submission.user.name,
    universityId: submission.user.universityId,
  };
}

export const resetSubmissionAction = createSafeAction(
  resetSubmissionSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  resetSubmission,
);

