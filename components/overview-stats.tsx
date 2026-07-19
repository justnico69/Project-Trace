import { Card, CardContent, CardHeader, CardDescription, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  UsersIcon,
  ClipboardListIcon,
  BookOpenIcon,
  GraduationCapIcon,
  ShieldCheckIcon,
  FileTextIcon,
} from 'lucide-react'
import { prisma } from '@/lib/prisma'
import { cookies } from 'next/headers'
import { verifyToken } from '@/lib/auth/jwt'
import { WeeklyHourGoal } from '@/components/weekly-hour-goal'
import { startOfWeek, endOfWeek } from 'date-fns'

export async function InstructorOverview() {
  const cookieStore = await cookies()
  const token = cookieStore.get('access_token')?.value!
  const user = await verifyToken(token)

  const now = new Date()
  const weekStart = startOfWeek(now, { weekStartsOn: 1 }) // Monday
  const weekEnd = endOfWeek(now, { weekStartsOn: 1 })

  const [pendingCount, sections, submissionCount, dbUser, allLogs] = await Promise.all([
    prisma.pendingRegistration.count(),
    prisma.section.findMany({
      where: { instructorId: user!.userId },
      include: { _count: { select: { rosters: true } } },
    }),
    prisma.submission.count(),
    prisma.user.findUnique({ where: { id: user!.userId }, select: { weeklyHoursGoal: true } }),
    prisma.hourLog.findMany({
      where: {
        instructorId: user!.userId
      },
      orderBy: { date: 'desc' }
    })
  ])

  const loggedHoursThisWeek = allLogs
    .filter(log => log.date >= weekStart && log.date <= weekEnd)
    .reduce((acc, log) => acc + log.hours, 0)

  const rosterCount = sections.reduce((acc, s) => acc + s._count.rosters, 0)

  return (
    <div className="flex flex-col gap-6">
      <div className="w-full">
        <WeeklyHourGoal 
          currentGoal={dbUser?.weeklyHoursGoal || 20} 
          loggedHoursThisWeek={loggedHoursThisWeek} 
          allLogs={allLogs}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-3 items-start">
        <Card>
        <CardHeader>
          <CardDescription className="flex items-center gap-2">
            <UsersIcon className="size-4" />
            Pending Approvals
          </CardDescription>
          <CardTitle className="text-3xl font-semibold tabular-nums">
            {pendingCount}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {pendingCount > 0 ? (
            <Badge variant="destructive">Requires attention</Badge>
          ) : (
            <Badge variant="secondary">All clear</Badge>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardDescription className="flex items-center gap-2">
            <ClipboardListIcon className="size-4" />
            Your Sections
          </CardDescription>
          <CardTitle className="text-3xl font-semibold tabular-nums">
            {sections.length}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">{rosterCount} rostered students</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardDescription className="flex items-center gap-2">
            <BookOpenIcon className="size-4" />
            Total Submissions
          </CardDescription>
          <CardTitle className="text-3xl font-semibold tabular-nums">
            {submissionCount}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">All-time student submissions</p>
        </CardContent>
      </Card>

      </div>
    </div>
  )
}

export async function AdminOverview() {
  const [courseCount, instructorCount, submissionCount] = await Promise.all([
    prisma.course.count(),
    prisma.user.count({ where: { role: 'INSTRUCTOR' } }),
    prisma.submission.count(),
  ])

  return (
    <div className="grid grid-cols-1 gap-4 px-4 lg:px-6 @xl/main:grid-cols-3">
      <Card>
        <CardHeader>
          <CardDescription className="flex items-center gap-2">
            <GraduationCapIcon className="size-4" />
            Total Courses
          </CardDescription>
          <CardTitle className="text-3xl font-semibold tabular-nums">
            {courseCount}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Active courses in the system</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardDescription className="flex items-center gap-2">
            <ShieldCheckIcon className="size-4" />
            Instructors
          </CardDescription>
          <CardTitle className="text-3xl font-semibold tabular-nums">
            {instructorCount}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Registered instructors</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardDescription className="flex items-center gap-2">
            <FileTextIcon className="size-4" />
            Total Submissions
          </CardDescription>
          <CardTitle className="text-3xl font-semibold tabular-nums">
            {submissionCount}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Platform-wide submissions</p>
        </CardContent>
      </Card>
    </div>
  )
}
