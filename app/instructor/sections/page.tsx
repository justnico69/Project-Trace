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
    <div className="flex flex-1 flex-col gap-6 py-6">
      <div className="px-4 lg:px-6">
        <h2 className="text-lg font-semibold">Class Sections</h2>
        <p className="text-sm text-muted-foreground">
          Manage your class sections and view their dashboards.
        </p>
      </div>
      <SectionsManager courses={courses} sections={sections} />
    </div>
  )
}
