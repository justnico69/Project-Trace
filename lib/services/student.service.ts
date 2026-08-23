import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';
import type { TokenPayload } from '@/lib/auth/jwt';

export type UserContext = TokenPayload;

export interface ResolvedStudentInfo {
  universityId: string;
  userId: string;
  userEmail: string;
  userName: string;
  dbUser: {
    id: string;
    universityId: string | null;
    email: string | null;
    name: string | null;
  } | null;
}

export interface PendingSectionInfo {
  id: string;
  name: string;
  course: {
    title: string;
    code: string;
  };
  instructor: {
    name: string;
  } | null;
}

export interface StudentSectionContext {
  studentInfo: ResolvedStudentInfo;
  sectionIds: string[];
  pendingSection: PendingSectionInfo | null;
}

/**
 * Resolves full profile information for a student from both DB and JWT token.
 */
export async function resolveStudentInfo(user: UserContext): Promise<ResolvedStudentInfo> {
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

/**
 * Constructs search conditions for querying Roster by Student ID, User ID, Email, or Name.
 */
export function buildRosterSearchConditions(studentInfo: ResolvedStudentInfo): Prisma.RosterWhereInput[] {
  const { universityId, userId, userEmail, userName } = studentInfo;
  const rosterConditions: Prisma.RosterWhereInput[] = [];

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

  return rosterConditions;
}

/**
 * Finds all section IDs a student is enrolled in by matching ID, UUID, Email, or Name against Roster records.
 * If not enrolled in any sections, checks for any pending registration.
 */
export async function getStudentSectionContext(user: UserContext): Promise<StudentSectionContext> {
  const studentInfo = await resolveStudentInfo(user);
  const rosterConditions = buildRosterSearchConditions(studentInfo);

  const rosters = rosterConditions.length > 0
    ? await prisma.roster.findMany({
        where: { OR: rosterConditions },
        select: { sectionId: true },
      })
    : [];

  const sectionIds = Array.from(new Set(rosters.map((r) => r.sectionId)));

  let pendingSection: PendingSectionInfo | null = null;

  // If no active rosters found, check if student has a pending registration
  if (sectionIds.length === 0) {
    const { universityId, userEmail } = studentInfo;
    const pendingConditions: Prisma.PendingRegistrationWhereInput[] = [];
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
        select: { sectionId: true },
      });

      if (pending?.sectionId) {
        pendingSection = await prisma.section.findUnique({
          where: { id: pending.sectionId },
          select: {
            id: true,
            name: true,
            course: { select: { title: true, code: true } },
            instructor: { select: { name: true } },
          },
        });
      }
    }
  }

  return {
    studentInfo,
    sectionIds,
    pendingSection,
  };
}
