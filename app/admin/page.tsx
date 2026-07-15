import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { verifyToken } from '../../lib/auth/jwt'
import { prisma } from '../../lib/prisma'
import { TraceSidebar } from '../../components/trace-sidebar'
import { TraceHeader } from '../../components/trace-header'
import { AdminOverview } from '../../components/overview-stats'
import { SidebarInset, SidebarProvider } from '../../components/ui/sidebar'

export default async function AdminDashboardPage() {
  const cookieStore = await cookies()
  const token = cookieStore.get('access_token')?.value

  if (!token) redirect('/login')

  const user = await verifyToken(token)
  if (!user || user.role !== 'SUPER_ADMIN') {
    redirect(user?.role === 'INSTRUCTOR' ? '/instructor' : '/login')
  }

  if (!user.userId) redirect('/login')

  const dbUser = await prisma.user.findUnique({ where: { id: user.userId } })
  if (!dbUser) redirect('/login')

  return (
    <SidebarProvider
      style={
        {
          '--sidebar-width': 'calc(var(--spacing) * 72)',
          '--header-height': 'calc(var(--spacing) * 12)',
        } as React.CSSProperties
      }
    >
      <TraceSidebar
        variant="inset"
        user={{ name: dbUser!.name, universityId: dbUser!.universityId, role: dbUser!.role }}
      />
      <SidebarInset>
        <TraceHeader title="Overview" role={dbUser!.role} />
        <div className="flex flex-1 flex-col gap-6 py-6">
          <div className="px-4 lg:px-6">
            <h2 className="text-lg font-semibold">
              Welcome back, {dbUser!.name.split(' ')[0]} 👋
            </h2>
            <p className="text-sm text-muted-foreground">
              Manage courses, instructors, and platform-wide settings.
            </p>
          </div>
          <AdminOverview />
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
