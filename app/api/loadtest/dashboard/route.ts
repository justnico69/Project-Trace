import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/lib/auth/jwt';

function guardLoadtest(req: NextRequest) {
  const secret = process.env.LOADTEST_SECRET;
  if (!secret) return false;
  return req.headers.get('x-loadtest-secret') === secret;
}

async function getUserFromBearer(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7);
  return verifyToken(token, 'access');
}

export async function GET(req: NextRequest) {
  if (!guardLoadtest(req)) {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 });
  }

  const user = await getUserFromBearer(req);
  if (!user || user.role !== 'STUDENT') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    // Resolve universityId from token or DB
    let universityId = user.universityId as string | undefined;
    if (!universityId) {
      const dbUser = await prisma.user.findUnique({
        where: { id: user.userId },
        select: { universityId: true },
      });
      universityId = dbUser?.universityId;
    }

    if (!universityId) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 });
    }

    // Find sections the student is enrolled in
    const rosters = await prisma.roster.findMany({
      where: { studentId: universityId },
      select: { sectionId: true },
    });

    const sectionIds = rosters.map((r) => r.sectionId);
    if (sectionIds.length === 0) {
      return NextResponse.json({ activities: [], sectionIds: [] });
    }

    // Fetch available active activities (quizzes) with template details
    const activities = await prisma.sectionActivity.findMany({
      where: {
        sectionId: { in: sectionIds },
        isActive: true,
      },
      select: {
        id: true,
        sectionId: true,
        template: {
          select: {
            id: true,
            title: true,
            questions: true,
          },
        },
        submissions: {
          where: { userId: user.userId },
          select: { id: true },
        },
      },
    });

    // Filter out already-submitted activities
    const available = activities.filter((a) => a.submissions.length === 0);

    return NextResponse.json({ activities: available, sectionIds });
  } catch (error) {
    console.error('[loadtest/dashboard]', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
