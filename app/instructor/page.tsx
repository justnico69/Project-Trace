import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { verifyToken } from '../../lib/auth/jwt'
import { prisma } from '../../lib/prisma'
import { InstructorOverview } from '../../components/overview-stats'
import { TeachingCalendar } from '../../components/teaching-calendar'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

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
    <div className="flex flex-1 flex-col gap-6 pb-6">
      {/* Bleeding Header Banner */}
      <div className="relative overflow-hidden border-b border-border/50 bg-gradient-to-r from-green-50/50 via-white to-transparent px-4 py-6 lg:px-6 dark:from-green-950/10 dark:via-zinc-900/50 dark:to-transparent">
        <div className="relative z-10 flex flex-col gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-green-700 dark:text-green-400">Overview</span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            Welcome back, {dbUser.name?.split(' ')[0] || 'Instructor'} 👋
          </h1>
          <p className="text-sm text-muted-foreground">Here&apos;s a snapshot of your teaching activity.</p>
        </div>
        {/* Subtle decorative background light/blur */}
        <div className="absolute top-0 right-0 -mt-6 size-32 rounded-full bg-green-200/20 blur-2xl dark:bg-green-800/10 -z-10 pointer-events-none" />
      </div>
      
      <div className="px-4 lg:px-6">
        <Tabs defaultValue="schedule" className="w-full">
          <TabsList className="mb-6 h-10 border border-border/40 shadow-sm bg-muted/60 p-1">
            <TabsTrigger value="schedule" className="px-4 py-1.5 text-sm">Schedule & Events</TabsTrigger>
            <TabsTrigger value="metrics" className="px-4 py-1.5 text-sm">Metrics & Goals</TabsTrigger>
          </TabsList>

          <TabsContent value="schedule" className="mt-0">
            <div className="flex flex-col gap-6">
              <TeachingCalendar events={events} sections={sections} />
            </div>
          </TabsContent>

          <TabsContent value="metrics" className="mt-0">
            <div className="flex flex-col gap-6">
              <InstructorOverview />
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
