import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { verifyToken } from '../../../lib/auth/jwt'
import { prisma } from '../../../lib/prisma'
import { TraceSidebar } from '../../../components/trace-sidebar'
import { TraceHeader } from '../../../components/trace-header'
import { PendingApprovalsTable } from '../../../components/pending-approvals-table'
import { SidebarInset, SidebarProvider } from '../../../components/ui/sidebar'
import { Badge } from '../../../components/ui/badge'

export default async function PendingPage() {
  const cookieStore = await cookies()
  const token = cookieStore.get('access_token')?.value

  if (!token) redirect('/login')

  const user = await verifyToken(token)
  if (!user || user.role !== 'INSTRUCTOR') {
    redirect(user?.role === 'SUPER_ADMIN' ? '/admin' : '/login')
  }

  if (!user.userId) redirect('/login')

  const dbUser = await prisma.user.findUnique({
    where: { id: user.userId }
  })
  if (!dbUser) {
    redirect('/login')
  }

  const [pending, sections] = await Promise.all([
    prisma.pendingRegistration.findMany({
      orderBy: { createdAt: 'desc' },
    }),
    prisma.section.findMany({
      where: dbUser.role === 'INSTRUCTOR' ? { instructorId: dbUser.id } : undefined,
      include: { course: { select: { title: true } } },
      orderBy: { name: 'asc' },
    }),
  ])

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
        user={{ name: dbUser.name, universityId: dbUser.universityId, role: dbUser.role }}
      />
      <SidebarInset>
        <TraceHeader title="Pending Approvals" role={dbUser.role} />
        <div className="flex flex-1 flex-col gap-6 py-6">
          <div className="px-4 lg:px-6 flex items-center gap-3">
            <div>
              <h2 className="text-lg font-semibold">Student Registrations</h2>
              <p className="text-sm text-muted-foreground">
                Review and approve students whose IDs were not found in any roster.
              </p>
            </div>
            {pending.length > 0 && (
              <Badge variant="destructive" className="ml-auto">
                {pending.length} pending
              </Badge>
            )}
          </div>
          <div className="px-4 lg:px-6 rounded-lg border overflow-hidden mx-4 lg:mx-6">
            <PendingApprovalsTable
              pending={pending.map((p) => ({ ...p, createdAt: p.createdAt.toISOString() }))}
              sections={sections}
            />
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
