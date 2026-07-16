import { getStudentDashboardAction, getActiveStudentSessionsAction } from '@/app/actions/student'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { CheckCircleIcon, ClockIcon } from 'lucide-react'
import { StudentActiveSessions } from '@/components/student-active-sessions'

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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {activities.map(activity => {
            const hasSubmitted = activity.submissions && activity.submissions.length > 0;
            const score = hasSubmitted ? activity.submissions[0].score : null;

            return (
              <div key={activity.id} className="border rounded-xl p-5 shadow-sm bg-card flex flex-col">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-semibold text-lg">{activity.template.title}</h3>
                  {hasSubmitted && <CheckCircleIcon className="size-5 text-green-500" />}
                </div>
                <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                  {activity.template.description || 'No description.'}
                </p>
                <div className="text-xs text-muted-foreground mb-6 bg-muted/30 p-2 rounded-md inline-block self-start">
                  {activity.section.name}
                </div>
                
                <div className="mt-auto pt-4 border-t flex justify-between items-center">
                  {hasSubmitted ? (
                    <div className="font-medium text-green-600">
                      Score: {score}%
                    </div>
                  ) : (
                    <div className="flex items-center text-amber-600 text-sm font-medium">
                      <ClockIcon className="size-4 mr-1" /> Pending
                    </div>
                  )}
                  
                  {!hasSubmitted && (
                    <Button 
                      render={<Link href={`/student/activity/${activity.id}`} />} 
                      size="sm"
                      nativeButton={false}
                    >
                        Start
                    </Button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
