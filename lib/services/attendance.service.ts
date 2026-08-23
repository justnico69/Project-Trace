import { Prisma } from '@prisma/client';

/**
 * Checks for an active session in the given section and marks attendance for quiz submission.
 * Designed to be executed within a Prisma transaction or standalone.
 */
export async function markQuizAttendanceInTransaction(
  tx: Prisma.TransactionClient,
  sectionId: string,
  userId: string
): Promise<void> {
  try {
    const activeSession = await tx.classSession.findFirst({
      where: {
        sectionId,
        isActive: true,
      },
    });

    if (!activeSession) return;

    const isExpired = activeSession.expiresAt && new Date() > new Date(activeSession.expiresAt);
    if (isExpired) {
      await tx.classSession.update({
        where: { id: activeSession.id },
        data: { isActive: false },
      });
      return;
    }

    const attendance = await tx.attendance.findUnique({
      where: {
        sessionId_userId: {
          sessionId: activeSession.id,
          userId,
        },
      },
    });

    if (attendance) {
      const autoPresent = activeSession.attendanceMode === 'QUIZ_ONLY';
      await tx.attendance.update({
        where: { id: attendance.id },
        data: {
          quizSubmit: true,
          status: autoPresent ? 'PRESENT' : attendance.status,
        },
      });
    }
  } catch (err) {
    console.error('Error auto-marking quiz attendance:', err);
  }
}
