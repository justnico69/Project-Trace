import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { ActivityViewer } from '@/components/activity-viewer'
import { verifyToken } from '@/lib/auth/jwt'
import { prisma } from '@/lib/prisma'
import { requireStudentAccessToActivity } from '@/lib/auth/ownership'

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

  return (
    <div className="p-3 sm:p-6 md:p-12">
      <ActivityViewer activity={activity as any} />
    </div>
  )
}
