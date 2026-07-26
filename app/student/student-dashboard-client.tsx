'use client'

import * as React from 'react'
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar'
import { StudentSidebar } from '@/components/student-sidebar'
import { TraceHeader } from '@/components/trace-header'
import { StudentActivitiesGrid } from '@/components/student-activities-grid'
import { StudentCalendar } from '@/components/student-calendar'
import { StudentGrades } from '@/components/student-grades'
import { StudentActiveSessions } from '@/components/student-active-sessions'
import { FileTextIcon, ActivityIcon, FileCheckIcon } from 'lucide-react'

interface StudentDashboardClientProps {
  user: { id?: string; name: string; universityId: string; role: string; email?: string | null };
  // TODO: Replace generic array types with explicit Prisma return payload interfaces
  activeSessions: any[];
  activities: any[];
  events: any[];
  gradebookSettings: any[];
  gradebookRecords: any[];
  sessions: any[];
  submissions: any[];
  sections: any[];
  gradebookColumns: any[];
  gradebookScores: any[];
  resources: any[];
}

export function StudentDashboardClient({
  user,
  activeSessions,
  activities,
  events,
  gradebookSettings,
  gradebookRecords,
  sessions,
  submissions,
  sections,
  gradebookColumns,
  gradebookScores,
  resources,
}: StudentDashboardClientProps) {
  const [activeTab, setActiveTab] = React.useState('overview')

  const totalSessions = sessions.length
  const attendedSessions = sessions.filter((s: any) => s.attendances.some((a: any) => a.status === 'PRESENT' || a.status === 'LATE')).length
  const attendancePercentage = totalSessions === 0 ? 0 : Math.round((attendedSessions / totalSessions) * 100)
  
  const totalSubmissions = submissions.length

  return (
    <SidebarProvider
      style={{
        '--sidebar-width': 'calc(var(--spacing) * 72)',
        '--header-height': 'calc(var(--spacing) * 12)',
      } as React.CSSProperties}
    >
      <StudentSidebar user={user} activeTab={activeTab} setActiveTab={setActiveTab} />
      <SidebarInset>
        {/* We use TraceHeader to match Instructor layout */}
        <TraceHeader title="Student Portal" role={user.role} hideProfile={true} />
        
        {/* Dynamic Header Banner */}
        <div className="relative overflow-hidden border-b border-border/50 bg-gradient-to-r from-blue-50/50 via-white to-transparent px-4 py-6 lg:px-6 dark:from-blue-950/10 dark:via-zinc-900/50 dark:to-transparent">
          <div className="relative z-10 flex flex-col gap-1.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400">
              {activeTab === 'overview' && "Overview"}
              {activeTab === 'quizzes' && "Quizzes"}
              {activeTab === 'calendar' && "Calendar"}
              {activeTab === 'grades' && "Grades"}
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
              Hello, {user.name.split(' ')[0]}
            </h1>
            <p className="text-sm text-muted-foreground">
              {activeTab === 'overview' && "Check your latest class resources and overall progress."}
              {activeTab === 'quizzes' && "View and complete your assigned classwork."}
              {activeTab === 'calendar' && "Keep track of upcoming events and deadlines."}
              {activeTab === 'grades' && "Review your overall academic performance."}
            </p>
          </div>
          <div className="absolute top-0 right-0 -mt-6 size-32 rounded-full bg-blue-200/20 blur-2xl dark:bg-blue-800/10 -z-10 pointer-events-none" />
        </div>

        <div className="flex flex-1 flex-col gap-6 p-4 lg:p-6">
          {activeSessions.length > 0 && (
            <StudentActiveSessions 
              initialSessions={activeSessions} 
              key={activeSessions.map(s => s.id).join(',')} 
            />
          )}

          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="border bg-card rounded-xl p-6 flex flex-col items-center text-center justify-center space-y-2">
                  <div className="bg-blue-100 dark:bg-blue-900/30 text-blue-600 p-3 rounded-full">
                    <ActivityIcon className="size-6" />
                  </div>
                  <div className="text-2xl font-bold">{attendancePercentage}%</div>
                  <div className="text-sm text-muted-foreground">Overall Attendance</div>
                  <div className="text-xs text-muted-foreground">({attendedSessions} of {totalSessions} sessions)</div>
                </div>
                <div className="border bg-card rounded-xl p-6 flex flex-col items-center text-center justify-center space-y-2">
                  <div className="bg-green-100 dark:bg-green-900/30 text-green-600 p-3 rounded-full">
                    <FileCheckIcon className="size-6" />
                  </div>
                  <div className="text-2xl font-bold">{totalSubmissions}</div>
                  <div className="text-sm text-muted-foreground">Quizzes Submitted</div>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold tracking-tight mb-4">Class Resources</h3>
                {resources.length === 0 ? (
                  <div className="border border-dashed rounded-xl p-12 text-center text-muted-foreground bg-muted/20">
                    Your instructors haven't posted any resources yet.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {resources.map((resource: any) => (
                      <div key={resource.id} className="border bg-card rounded-xl p-4 flex gap-4 hover:shadow-sm transition-all">
                        <div className="mt-1 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 p-2 rounded-lg h-fit">
                          <FileTextIcon className="size-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-start gap-4">
                            <div>
                              <div className="flex items-center gap-2 mb-1">
                                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                                  {resource.section.name}
                                </span>
                              </div>
                              <h4 className="font-semibold text-base break-words">
                                <a href={resource.url} target="_blank" rel="noreferrer" className="hover:underline">
                                  {resource.title}
                                </a>
                              </h4>
                              {resource.description && (
                                <p className="text-sm text-muted-foreground mt-1 whitespace-pre-wrap">{resource.description}</p>
                              )}
                              <a href={resource.url} target="_blank" rel="noreferrer" className="text-sm text-blue-600 dark:text-blue-400 hover:underline mt-2 inline-block truncate max-w-[300px] sm:max-w-[400px]">
                                {resource.url}
                              </a>
                            </div>
                          </div>
                          <div className="text-xs text-muted-foreground mt-3 pt-3 border-t">
                            Posted on {new Date(resource.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'quizzes' && (
            <div>
              {activities.length === 0 ? (
                <div className="border rounded-lg p-12 text-center text-muted-foreground bg-muted/10">
                  No active assignments found for your enrolled classes.
                </div>
              ) : (
                <StudentActivitiesGrid activities={activities} />
              )}
            </div>
          )}

          {activeTab === 'calendar' && (
            <StudentCalendar events={events} activities={activities} />
          )}

          {activeTab === 'grades' && (
            <StudentGrades 
              user={user}
              sections={sections}
              gradebookSettings={gradebookSettings}
              gradebookRecords={gradebookRecords}
              sessions={sessions}
              submissions={submissions}
              gradebookColumns={gradebookColumns}
              gradebookScores={gradebookScores}
            />
          )}
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
