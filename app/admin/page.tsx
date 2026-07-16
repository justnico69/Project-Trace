import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { verifyToken } from '../../lib/auth/jwt'
import { prisma } from '../../lib/prisma'
import { AdminOverview } from '../../components/overview-stats'

export default async function AdminDashboardPage() {
  const cookieStore = await cookies()
  const token = cookieStore.get('access_token')?.value

  if (!token) redirect('/login')

  const user = await verifyToken(token)
  if (!user || user.role !== 'SUPER_ADMIN') {
    redirect(user?.role === 'INSTRUCTOR' ? '/instructor' : '/login')
  }

  const dbUser = await prisma.user.findUnique({ where: { id: user.userId } })
  if (!dbUser) redirect('/login')

  return (
    <div className="flex flex-1 flex-col gap-6 py-6">
      <div className="px-4 lg:px-6">
        <h2 className="text-lg font-semibold">
          Welcome back, {dbUser.name.split(' ')[0]} 👋
        </h2>
        <p className="text-sm text-muted-foreground">
          Manage courses, instructors, and platform-wide settings.
        </p>
      </div>
      <AdminOverview />
    </div>
  )
}
