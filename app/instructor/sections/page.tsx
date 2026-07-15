import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { verifyToken } from '../../../lib/auth/jwt'
import { prisma } from '../../../lib/prisma'
import { TraceSidebar } from '../../../components/trace-sidebar'
import { TraceHeader } from '../../../components/trace-header'
import { SectionsManager } from '../../../components/sections-manager'
import { SidebarInset, SidebarProvider } from '../../../components/ui/sidebar'

export default async function SectionsPage() {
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

  const [courses, sections] = await Promise.all([
    prisma.course.findMany({ select: { id: true, title: true }, orderBy: { title: 'asc' } }),
    prisma.section.findMany({
      where: dbUser.role === 'INSTRUCTOR' ? { instructorId: dbUser.id } : undefined,
      include: {
        course: { select: { title: true } },
        _count: { select: { rosters: true } },
      },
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
        <TraceHeader title="Sections & Rosters" role={dbUser.role} />
        <div className="flex flex-1 flex-col gap-6 py-6">
          <div className="px-4 lg:px-6">
            <h2 className="text-lg font-semibold">Sections & Rosters</h2>
            <p className="text-sm text-muted-foreground">
              Manage your class sections and upload CSV files with pre-approved student IDs.
            </p>
          </div>
          <SectionsManager courses={courses} sections={sections} />
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
