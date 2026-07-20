import { prisma } from '../../../lib/prisma'
import { AdminCoursesManager } from '../../../components/admin-courses-manager'

export default async function AdminCoursesPage() {
  const courses = await prisma.course.findMany({
    include: {
      _count: { select: { sections: true } },
    },
    orderBy: { createdAt: 'desc' },
  })

  return (
    <div className="flex flex-1 flex-col gap-6 py-6">
      <div className="px-4 lg:px-6">
        <h2 className="text-lg font-semibold mb-1">Manage Courses</h2>
        <AdminCoursesManager courses={courses} />
      </div>
    </div>
  )
}
