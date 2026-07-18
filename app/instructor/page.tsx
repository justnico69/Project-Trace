import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { verifyToken } from '../../lib/auth/jwt'
import { prisma } from '../../lib/prisma'
import { InstructorOverview } from '../../components/overview-stats'
import { TeachingCalendar } from '../../components/teaching-calendar'
export default async function InstructorDashboardPage() {
  const cookieStore = await cookies()
  const token = cookieStore.get('access_token')?.value

  if (!token) redirect('/login')

  const user = await verifyToken(token)
  if (!user || user.role !== 'INSTRUCTOR') {
    redirect(user?.role === 'SUPER_ADMIN' ? '/admin' : '/login')
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: user.userId }
  })
  if (!dbUser) redirect('/login')

  const [events, sections] = await Promise.all([
    prisma.calendarEvent.findMany({
      where: { instructorId: user.userId },
      include: { section: { include: { course: true } } },
      orderBy: { date: 'asc' }
    }),
    prisma.section.findMany({
      where: { instructorId: user.userId },
      include: { course: true },
      orderBy: { name: 'asc' }
    })
  ])

  return (
    <div className="flex flex-1 flex-col gap-6 py-6">
      <div className="px-4 lg:px-6">
        <h2 className="text-2xl font-bold tracking-tight">
          Welcome back, {dbUser.name.split(' ')[0]} 👋
        </h2>
        <p className="text-muted-foreground">
          Here&apos;s a snapshot of your teaching activity.
        </p>
      </div>
      
      <div className="grid grid-cols-1 gap-6 px-4 lg:grid-cols-12 lg:px-6">
        <div className="flex flex-col gap-6 lg:col-span-4 xl:col-span-3 lg:border-r lg:border-border/60 lg:pr-6">
          <InstructorOverview />
        </div>

        <div className="flex flex-col gap-6 lg:col-span-8 xl:col-span-9">
          <TeachingCalendar events={events} sections={sections} />
        </div>
      </div>
    </div>
  )
}
