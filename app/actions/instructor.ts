'use server';

import { createSafeAction, ActionError } from '@/lib/safe-action';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

// ---------------------------------------------------------------------------
// 1. getPendingRegistrationsAction
// ---------------------------------------------------------------------------
const getPendingRegistrationsSchema = z.object({});

async function getPendingRegistrations(_input: z.infer<typeof getPendingRegistrationsSchema>, _user: any) {
  const pendingRegistrations = await prisma.pendingRegistration.findMany({
    where: { status: 'PENDING' },
  });
  return pendingRegistrations;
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

  const newUser = await prisma.user.create({
    data: {
      universityId: pending.universityId,
      name: pending.name,
      email: pending.email,
      pin: pending.pin,
      role: 'STUDENT',
    },
  });

  await prisma.pendingRegistration.delete({
    where: { id: input.pendingId },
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
  await prisma.pendingRegistration.update({
    where: { id: input.pendingId },
    data: { status: 'REJECTED' },
  });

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
  const [pendingCount, sectionCount, submissionCount] = await Promise.all([
    prisma.pendingRegistration.count({
      where: { status: 'PENDING' },
    }),
    prisma.section.count({
      where: { instructorId: user.userId },
    }),
    prisma.submission.count(),
  ]);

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
// 5.5. createCourseAction
// ---------------------------------------------------------------------------
const createCourseSchema = z.object({
  code: z.string().min(1, 'Course ID/Code is required'),
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
});

async function createCourse(
  input: z.infer<typeof createCourseSchema>,
  _user: any,
) {
  const course = await prisma.course.create({
    data: {
      code: input.code,
      title: input.title,
      description: input.description,
    },
  });

  return course;
}

export const createCourseAction = createSafeAction(
  createCourseSchema,
  ['SUPER_ADMIN'],
  createCourse,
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
const uploadRosterSchema = z.object({
  sectionId: z.string().uuid(),
  studentIds: z.array(z.string()).min(1),
});

async function uploadRoster(
  input: z.infer<typeof uploadRosterSchema>,
  _user: any,
) {
  const upsertOps = input.studentIds.map((studentId) =>
    prisma.roster.upsert({
      where: {
        sectionId_studentId: {
          sectionId: input.sectionId,
          studentId,
        },
      },
      update: {},
      create: {
        sectionId: input.sectionId,
        studentId,
      },
    }),
  );

  const results = await Promise.all(upsertOps);

  return { inserted: results.length };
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
const getSubmissionsSchema = z.object({});

async function getSubmissions(
  _input: z.infer<typeof getSubmissionsSchema>,
  _user: any,
) {
  const submissions = await prisma.submission.findMany({
    include: {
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
            },
          },
        },
      },
    },
  });

  return submissions.map((s) => ({
    ...s,
    quizTitle: s.activity.template.title,
    focusLost: s.focusLost,
  }));
}

export const getSubmissionsAction = createSafeAction(
  getSubmissionsSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  getSubmissions,
);
