import { prisma } from '@/lib/prisma';
import { ActionError } from '@/lib/safe-action';
import type { TokenPayload } from './jwt';
import { resolveStudentInfo, buildRosterSearchConditions } from '@/lib/services/student.service';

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
  const studentInfo = await resolveStudentInfo(user);
  const rosterConditions = buildRosterSearchConditions(studentInfo);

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