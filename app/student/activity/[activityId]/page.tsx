import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import { ActivityViewer } from '@/components/activity-viewer'

export default async function ActivityPage({ params }: { params: Promise<{ activityId: string }> }) {
  const { activityId } = await params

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
    <div className="p-6 md:p-12">
      <ActivityViewer activity={activity as any} />
    </div>
  )
}
