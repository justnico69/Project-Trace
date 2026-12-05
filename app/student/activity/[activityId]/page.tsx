import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { ActivityViewer } from '@/components/activity-viewer'
import { verifyToken } from '@/lib/auth/jwt'
import { prisma } from '@/lib/prisma'
import { requireStudentAccessToActivity } from '@/lib/auth/ownership'

export const dynamic = 'force-dynamic'

export default async function ActivityPage({ params }: { params: Promise<{ activityId: string }> }) {
  const { activityId } = await params

  const cookieStore = await cookies()
  const token = cookieStore.get('access_token')?.value

  if (!token) redirect('/login')

  const user = await verifyToken(token)
  if (!user || user.role !== 'STUDENT' || !user.universityId) {
    redirect('/login')
  }

  await requireStudentAccessToActivity(activityId, user)

  // 1. If already submitted, prevent re-entry unless reset by instructor
  const existingSubmission = await prisma.submission.findUnique({
    where: {
      userId_activityId: {
        userId: user.userId,
        activityId,
      },
    },
    select: { id: true },
  })

  if (existingSubmission) {
    redirect('/student')
  }

  // 2. Fetch activity
  const activity = await prisma.sectionActivity.findUnique({
    where: { id: activityId },
    include: {
      template: true,
      section: true
    }
  })

  if (!activity || !activity.isActive) {
    redirect('/student')
  }

  // 3. Fetch any in-progress draft (e.g. cross-device resume or page reload)
  const draft = await prisma.submissionDraft.findUnique({
    where: {
      userId_activityId: {
        userId: user.userId,
        activityId,
      },
    },
    select: {
      answers: true,
      parsonLines: true,
      violationCount: true,
    },
  })

  const initialDraft = draft
    ? {
        answers: (draft.answers as Record<string, any>) || {},
        parsonLines: (draft.parsonLines as Record<string, any>) || null,
        violationCount: draft.violationCount || 0,
      }
    : null

  return (
    <div className="p-3 sm:p-6 md:p-12">
      <ActivityViewer activity={activity as any} initialDraft={initialDraft} />
    </div>
  )
}
