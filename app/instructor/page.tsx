import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { verifyToken } from '../../lib/auth/jwt'
import { prisma } from '../../lib/prisma'
import { InstructorOverview } from '../../components/overview-stats'
import { WeeklyHoursCard } from '../../components/weekly-hours-card'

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

  return (
    <div className="flex flex-1 flex-col gap-6 py-6">
      <div className="px-4 lg:px-6">
        <h2 className="text-lg font-semibold">
          Welcome back, {dbUser.name.split(' ')[0]} 👋
        </h2>
        <p className="text-sm text-muted-foreground">
          Here&apos;s a snapshot of your teaching activity.
        </p>
      </div>
      
      <div className="px-4 lg:px-6">
        <WeeklyHoursCard />
      </div>
      
      <InstructorOverview />
    </div>
  )
}
