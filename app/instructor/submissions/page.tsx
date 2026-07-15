import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { verifyToken } from '../../../lib/auth/jwt'
import { prisma } from '../../../lib/prisma'
import { TraceSidebar } from '../../../components/trace-sidebar'
import { TraceHeader } from '../../../components/trace-header'
import { SubmissionsTable } from '../../../components/submissions-table'
import { SidebarInset, SidebarProvider } from '../../../components/ui/sidebar'

export default async function SubmissionsPage() {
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

  const submissions = await prisma.submission.findMany({
    include: {
      user: { select: { universityId: true, name: true } },
      quiz: { select: { title: true } },
    },
    orderBy: { createdAt: 'desc' },
  })

  const flaggedCount = submissions.filter((s) => s.focusLost).length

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
        <TraceHeader title="Submissions Audit" role={dbUser.role} />
        <div className="flex flex-1 flex-col gap-6 py-6">
          <div className="px-4 lg:px-6 flex flex-col gap-1">
            <h2 className="text-lg font-semibold">Submissions Audit</h2>
            <p className="text-sm text-muted-foreground">
              Review all student quiz submissions. Focus Lost flags indicate potential tab-switching behavior.
              {flaggedCount > 0 && (
                <span className="ml-2 text-destructive font-medium">
                  ⚠ {flaggedCount} submission{flaggedCount > 1 ? 's' : ''} flagged.
                </span>
              )}
            </p>
          </div>
          <div className="mx-4 lg:mx-6 rounded-lg border overflow-hidden">
            <SubmissionsTable
              submissions={submissions.map((s) => ({
                ...s,
                submittedAt: s.createdAt.toISOString(),
              }))}
            />
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
