import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { verifyToken } from '../../../lib/auth/jwt'
import { prisma } from '../../../lib/prisma'
import { TraceSidebar } from '../../../components/trace-sidebar'
import { TraceHeader } from '../../../components/trace-header'
import { SidebarInset, SidebarProvider } from '../../../components/ui/sidebar'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../components/ui/table'
import { Badge } from '../../../components/ui/badge'
import { ShieldCheckIcon } from 'lucide-react'

export default async function AdminInstructorsPage() {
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

  const instructors = await prisma.user.findMany({
    where: { role: 'INSTRUCTOR' },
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
        <TraceHeader title="Manage Instructors" role={dbUser!.role} />
        <div className="flex flex-1 flex-col gap-6 py-6">
          <div className="px-4 lg:px-6">
            <h2 className="text-lg font-semibold">Manage Instructors</h2>
            <p className="text-sm text-muted-foreground">
              All registered instructors in the TRACE system.
            </p>
          </div>
          <div className="mx-4 lg:mx-6 rounded-lg border overflow-hidden">
            {instructors.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <ShieldCheckIcon className="size-10 text-muted-foreground mb-3" />
                <p className="font-medium">No instructors yet</p>
                <p className="text-sm text-muted-foreground">Registered instructors will appear here.</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>University ID</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Sections</TableHead>
                    <TableHead>Joined</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {instructors.map((inst) => (
                    <TableRow key={inst.id}>
                      <TableCell className="font-mono text-sm">{inst.universityId}</TableCell>
                      <TableCell className="font-medium">{inst.name}</TableCell>
                      <TableCell>
                        <Badge variant="secondary">{inst._count.sections} section{inst._count.sections !== 1 ? 's' : ''}</Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {new Date(inst.createdAt).toLocaleDateString()}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
