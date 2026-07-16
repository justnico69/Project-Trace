import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { verifyToken } from '@/lib/auth/jwt'
import { prisma } from '@/lib/prisma'
import { StudentNavUser } from '@/components/student-nav-user'
import React from 'react'

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies()
  const token = cookieStore.get('access_token')?.value

  if (!token) redirect('/login')

  const user = await verifyToken(token)
  if (!user || user.role !== 'STUDENT') {
    redirect(user?.role === 'SUPER_ADMIN' ? '/admin' : (user?.role === 'INSTRUCTOR' ? '/instructor' : '/login'))
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: user.userId },
    select: { id: true, name: true, universityId: true, email: true }
  })

  if (!dbUser) {
    redirect('/login')
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b h-14 flex items-center px-6 sticky top-0 bg-background/95 backdrop-blur z-50 justify-between">
        <h1 className="font-bold text-lg">TRACE Portal</h1>
        <StudentNavUser user={dbUser} />
      </header>
      <main>
        {children}
      </main>
    </div>
  )
}
