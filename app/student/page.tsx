import { getStudentDashboardAction, getActiveStudentSessionsAction } from '@/app/actions/student'
import { redirect } from 'next/navigation'
import { StudentActiveSessions } from '@/components/student-active-sessions'
import { StudentActivitiesGrid } from '@/components/student-activities-grid'
import { StudentCalendar } from '@/components/student-calendar'
import { StudentGrades } from '@/components/student-grades'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { verifyToken } from '@/lib/auth/jwt'
import { cookies } from 'next/headers'
import { prisma } from '@/lib/prisma'

import { StudentDashboardClient } from './student-dashboard-client'

export const dynamic = 'force-dynamic'

export default async function StudentDashboardPage() {
  const cookieStore = await cookies()
  const token = cookieStore.get('access_token')?.value

  if (!token) redirect('/login')
  const userToken = await verifyToken(token, 'access')
  if (!userToken || userToken.role !== 'STUDENT') {
    redirect(userToken?.role === 'SUPER_ADMIN' ? '/admin' : (userToken?.role === 'INSTRUCTOR' ? '/instructor' : '/login'))
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: userToken.userId },
    select: { id: true, universityId: true, name: true, role: true, email: true }
  })

  if (!dbUser) redirect('/login')

  const res = await getStudentDashboardAction({})
  
  if (!res.success) {
    redirect('/login')
  }

  const sessionsRes = await getActiveStudentSessionsAction({})
  const activeSessions = sessionsRes.success ? (sessionsRes.data as any[]) : []
  
  const { activities, gradeFeedbackActivities, events, gradebookSettings, gradebookRecords, sessions, submissions, sections, gradebookColumns, gradebookScores, resources, submissionDrafts, pendingSection } = res.data as any

  return (
    <StudentDashboardClient 
      user={dbUser}
      activeSessions={activeSessions}
      activities={activities}
      gradeFeedbackActivities={gradeFeedbackActivities}
      events={events}
      gradebookSettings={gradebookSettings}
      gradebookRecords={gradebookRecords}
      sessions={sessions}
      submissions={submissions}
      sections={sections}
      gradebookColumns={gradebookColumns}
      gradebookScores={gradebookScores}
      resources={resources}
      submissionDrafts={submissionDrafts || []}
      pendingSection={pendingSection}
    />
  )
}
