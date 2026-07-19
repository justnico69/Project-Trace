import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { verifyToken } from '@/lib/auth/jwt'
import { prisma } from '@/lib/prisma'
import { TraceSidebar } from '@/components/trace-sidebar'
import { TraceHeader } from '@/components/trace-header'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import React from 'react'

export default async function InstructorLayout({ children }: { children: React.ReactNode }) {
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

  const sections = await prisma.section.findMany({
    where: { instructorId: user.userId },
    select: { id: true, name: true, course: { select: { title: true } } },
    orderBy: { name: 'asc' }
  })

  return (
    <SidebarProvider
      style={{
        '--sidebar-width': 'calc(var(--spacing) * 72)',
        '--header-height': 'calc(var(--spacing) * 12)',
      } as React.CSSProperties}
    >
      <TraceSidebar
        variant="sidebar"
        user={{ name: dbUser.name, universityId: dbUser.universityId, role: dbUser.role }}
        sections={sections}
      />
      <SidebarInset>
        <TraceHeader title="Instructor Portal" role={dbUser.role} />
        {children}
      </SidebarInset>
    </SidebarProvider>
  )
}
