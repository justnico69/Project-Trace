import { prisma } from '@/lib/prisma';
import { ActionError } from '@/lib/safe-action';
import type { TokenPayload } from './jwt';

type AuthUser = TokenPayload & {
  userId: string;
  role: 'STUDENT' | 'INSTRUCTOR' | 'SUPER_ADMIN';
  universityId?: string;
};

export async function requireSectionOwnership(sectionId: string, user: AuthUser) {
  const section = await prisma.section.findUnique({
    where: { id: sectionId },
    select: { id: true, instructorId: true },
  });

  if (!section) {
    throw new ActionError('Section not found.');
  }

  if (user.role !== 'SUPER_ADMIN' && section.instructorId !== user.userId) {
    throw new ActionError('Section not found or unauthorized.');
  }

  return section;
}

export async function requireTemplateOwnership(templateId: string, user: AuthUser) {
  const template = await prisma.quizTemplate.findUnique({
    where: { id: templateId },
    select: { id: true, instructorId: true },
  });

  if (!template) {
    throw new ActionError('Template not found.');
  }

  if (user.role !== 'SUPER_ADMIN' && template.instructorId !== user.userId) {
    throw new ActionError('Template not found or unauthorized.');
  }

  return template;
}

export async function requireActivityOwnership(activityId: string, user: AuthUser) {
  const activity = await prisma.sectionActivity.findUnique({
    where: { id: activityId },
    select: {
      id: true,
      sectionId: true,
      section: {
        select: {
          id: true,
          instructorId: true,
        },
      },
    },
  });

  if (!activity) {
    throw new ActionError('Activity not found.');
  }

  if (user.role !== 'SUPER_ADMIN' && activity.section.instructorId !== user.userId) {
    throw new ActionError('Activity not found or unauthorized.');
  }

  return activity;
}

export async function requireStudentEnrollmentInSection(sectionId: string, user: AuthUser) {
  const dbUser = await prisma.user.findUnique({
    where: { id: user.userId },
    select: { universityId: true, email: true, name: true },
  });

  const universityId = (dbUser?.universityId || user.universityId || '').trim();
  const userId = user.userId;
  const userEmail = (dbUser?.email || user.email || '').trim();
  const userName = (dbUser?.name || user.name || '').trim();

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

  const roster = rosterConditions.length > 0
    ? await prisma.roster.findFirst({
        where: {
          sectionId,
          OR: rosterConditions,
        },
        select: { id: true },
      })
    : null;

  if (!roster) {
    throw new ActionError('Activity not found.');
  }

  return roster;
}

export async function requireStudentAccessToActivity(activityId: string, user: AuthUser) {
  const activity = await prisma.sectionActivity.findUnique({
    where: { id: activityId },
    select: { id: true, sectionId: true },
  });

  if (!activity) {
    throw new ActionError('Activity not found.');
  }

  await requireStudentEnrollmentInSection(activity.sectionId, user);

  return activity;
}