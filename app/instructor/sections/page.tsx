import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { verifyToken } from '../../../lib/auth/jwt'
import { prisma } from '../../../lib/prisma'
import { SectionsManager } from '../../../components/sections-manager'

export default async function SectionsPage() {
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

  const courses = await prisma.course.findMany({ select: { id: true, title: true }, orderBy: { title: 'asc' } })
  const sectionsData = await prisma.section.findMany({
    where: dbUser.role === 'INSTRUCTOR' ? { instructorId: dbUser.id } : undefined,
    include: {
      course: { select: { title: true } },
      rosters: { select: { studentId: true } },
    },
    orderBy: { name: 'asc' },
  })

  const allStudentIds = Array.from(new Set(sectionsData.flatMap(s => s.rosters.map(r => r.studentId))))
  const registeredUsers = await prisma.user.findMany({
    where: { role: 'STUDENT', universityId: { in: allStudentIds } },
    select: { universityId: true, name: true, email: true }
  })

  const sections = sectionsData.map(sec => {
    const secIds = new Set(sec.rosters.map(r => r.studentId))
    const regStudents = registeredUsers.filter(u => secIds.has(u.universityId))
    return {
      id: sec.id,
      name: sec.name,
      courseId: sec.courseId,
      course: sec.course,
      colorCode: sec.colorCode,
      _count: { rosters: sec.rosters.length },
      rosteredIds: Array.from(secIds),
      registeredStudents: regStudents,
    }
  })

  return (
    <div className="flex flex-1 flex-col gap-6 pb-6">
      {/* Bleeding Header Banner */}
      <div className="relative overflow-hidden border-b border-border/50 bg-gradient-to-r from-green-50/50 via-white to-transparent px-4 py-6 lg:px-6 dark:from-green-950/10 dark:via-zinc-900/50 dark:to-transparent">
        <div className="relative z-10 flex flex-col gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-green-700 dark:text-green-400">Management</span>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground">Class Sections</h1>
          <p className="text-sm text-muted-foreground">Manage your class sections and view their dashboards.</p>
        </div>
        {/* Subtle decorative background light/blur */}
        <div className="absolute top-0 right-0 -mt-6 size-32 rounded-full bg-green-200/20 blur-2xl dark:bg-green-800/10" />
      </div>

      <SectionsManager courses={courses} sections={sections} />
    </div>
  )
}
