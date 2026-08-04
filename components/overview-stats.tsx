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
import { getInstructorHourLogs } from '@/lib/services/instructor-hours.service'

export async function InstructorOverview() {
  const cookieStore = await cookies()
  const token = cookieStore.get('access_token')?.value!
  const user = await verifyToken(token)

  const [pendingCount, sections, submissionCount, dbUser, { allLogs, loggedHoursThisWeek }] = await Promise.all([
    prisma.pendingRegistration.count(),
    prisma.section.findMany({
      where: { instructorId: user!.userId },
      include: { _count: { select: { rosters: true } } },
    }),
    prisma.submission.count(),
    prisma.user.findUnique({ where: { id: user!.userId }, select: { weeklyHoursGoal: true } }),
    getInstructorHourLogs(user!.userId)
  ])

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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 items-stretch">
        <div className="bg-muted/30 rounded-xl p-4 border border-border/40 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-medium">
            <span className="flex items-center gap-1.5"><UsersIcon className="size-4 text-emerald-600 dark:text-emerald-400" /> Pending Approvals</span>
            {pendingCount > 0 ? (
              <Badge variant="destructive" className="text-[10px] px-2 py-0">Requires attention</Badge>
            ) : (
              <Badge variant="secondary" className="text-[10px] px-2 py-0">All clear</Badge>
            )}
          </div>
          <div className="text-2xl font-bold tracking-tight tabular-nums">
            {pendingCount}
          </div>
        </div>

        <div className="bg-muted/30 rounded-xl p-4 border border-border/40 flex flex-col justify-between space-y-3">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium">
            <ClipboardListIcon className="size-4 text-emerald-600 dark:text-emerald-400" /> Your Sections
          </div>
          <div>
            <div className="text-2xl font-bold tracking-tight tabular-nums">
              {sections.length}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">{rosterCount} rostered students</p>
          </div>
        </div>

        <div className="bg-muted/30 rounded-xl p-4 border border-border/40 flex flex-col justify-between space-y-3">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium">
            <BookOpenIcon className="size-4 text-emerald-600 dark:text-emerald-400" /> Total Submissions
          </div>
          <div>
            <div className="text-2xl font-bold tracking-tight tabular-nums">
              {submissionCount}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">All-time student submissions</p>
          </div>
        </div>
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
