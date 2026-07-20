import { prisma } from '../../../lib/prisma'
import { AdminUsersManager } from '../../../components/admin-users-manager'

export default async function AdminUsersPage() {
  const users = await prisma.user.findMany({
    where: {
      role: { in: ['STUDENT', 'INSTRUCTOR'] },
    },
    include: {
      _count: {
        select: {
          sections: true,
          submissions: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  })

  return (
    <div className="flex flex-1 flex-col gap-6 py-6">
      <div className="px-4 lg:px-6">
        <h2 className="text-lg font-semibold mb-1">Manage Users</h2>
        <AdminUsersManager users={users} />
      </div>
    </div>
  )
}
