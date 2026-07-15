import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { verifyToken } from '../../../lib/auth/jwt'
import { prisma } from '../../../lib/prisma'
import { TraceSidebar } from '../../../components/trace-sidebar'
import { TraceHeader } from '../../../components/trace-header'
import { SidebarInset, SidebarProvider } from '../../../components/ui/sidebar'
import { AdminCoursesManager } from '../../../components/admin-courses-manager'

export default async function AdminCoursesPage() {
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

  const courses = await prisma.course.findMany({
    include: {
      _count: { select: { sections: true } },
    },
    orderBy: { createdAt: 'desc' },
  })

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
        <TraceHeader title="Manage Courses" role={dbUser!.role} />
        <div className="flex flex-1 flex-col gap-6 py-6">
          <div className="px-4 lg:px-6">
            <h2 className="text-lg font-semibold mb-1">Manage Courses</h2>
            <AdminCoursesManager courses={courses} />
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
