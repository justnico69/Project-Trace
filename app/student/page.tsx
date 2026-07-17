import { getStudentDashboardAction, getActiveStudentSessionsAction } from '@/app/actions/student'
import { redirect } from 'next/navigation'
import { StudentActiveSessions } from '@/components/student-active-sessions'
import { StudentActivitiesGrid } from '@/components/student-activities-grid'

export default async function StudentDashboardPage() {
  const res = await getStudentDashboardAction({})
  
  if (!res.success) {
    redirect('/login')
  }

  const sessionsRes = await getActiveStudentSessionsAction({})
  const activeSessions = sessionsRes.success ? (sessionsRes.data as any[]) : []
  const activities = res.data as any[]

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <StudentActiveSessions 
        initialSessions={activeSessions} 
        key={activeSessions.map(s => s.id).join(',')} 
      />

      <div>
        <h1 className="text-3xl font-bold tracking-tight">Student Dashboard</h1>
        <p className="text-muted-foreground">View and complete your assigned classwork.</p>
      </div>

      {activities.length === 0 ? (
        <div className="border rounded-lg p-12 text-center text-muted-foreground bg-muted/10">
          No active assignments found for your enrolled classes.
        </div>
      ) : (
        <StudentActivitiesGrid activities={activities} />
      )}
    </div>
  )
}
