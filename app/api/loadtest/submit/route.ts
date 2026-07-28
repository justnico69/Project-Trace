import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/lib/auth/jwt';
import { requireStudentAccessToActivity } from '@/lib/auth/ownership';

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

export async function POST(req: NextRequest) {
  if (!guardLoadtest(req)) {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 });
  }

  const user = await getUserFromBearer(req);
  if (!user || user.role !== 'STUDENT') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { activityId, answers, focusLost } = await req.json();

    if (!activityId || typeof answers !== 'object') {
      return NextResponse.json({ error: 'activityId and answers are required' }, { status: 400 });
    }

    // Check for existing submission
    const existing = await prisma.submission.findUnique({
      where: { userId_activityId: { userId: user.userId, activityId } },
    });

    if (existing) {
      return NextResponse.json({ error: 'Already submitted' }, { status: 409 });
    }

    // Verify student has access
    const activityAccess = await requireStudentAccessToActivity(activityId, user as any);

    const activity = await prisma.sectionActivity.findUnique({
      where: { id: activityAccess.id },
      include: { template: true },
    });

    if (!activity) {
      return NextResponse.json({ error: 'Activity not found' }, { status: 404 });
    }

    // Grade the submission
    const questions = activity.template.questions as any[];
    let earnedScore = 0;
    let totalMaxScore = 0;

    for (const q of questions) {
      const qMax = typeof q.maxScore === 'number' ? q.maxScore : 1;
      totalMaxScore += qMax;

      if (q.type === 'MCQ') {
        const studentAnswer = answers[q.id];
        if (studentAnswer !== undefined && studentAnswer === q.correctIndex) {
          earnedScore += qMax;
        }
      } else if (q.type === 'PARSON') {
        const studentAnswer = answers[q.id];
        if (Array.isArray(studentAnswer)) {
          const studentCode = studentAnswer.join('').replace(/\s+/g, '');
          const expectedCode = (q.correctCode || '').replace(/\s+/g, '');
          if (studentCode === expectedCode && expectedCode.length > 0) {
            earnedScore += qMax;
          }
        }
      } else if (q.type === 'DEBUG') {
        const studentAnswer = answers[q.id];
        if (typeof studentAnswer === 'string') {
          const studentClean = studentAnswer.replace(/\s+/g, '');
          const expectedClean = (q.correctedCode || '').replace(/\s+/g, '');
          if (studentClean === expectedClean && expectedClean.length > 0) {
            earnedScore += qMax;
          }
        }
      }
    }

    const score = totalMaxScore > 0 ? (earnedScore / totalMaxScore) * 100 : 0;

    const submission = await prisma.submission.create({
      data: {
        userId: user.userId,
        activityId,
        score,
        focusLost: focusLost ?? false,
        answers,
      },
    });

    return NextResponse.json({ success: true, score, submissionId: submission.id });
  } catch (error) {
    console.error('[loadtest/submit]', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
