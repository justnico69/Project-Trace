'use client'

import * as React from 'react'
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar'
import { StudentSidebar } from '@/components/student-sidebar'
import { TraceHeader } from '@/components/trace-header'
import { StudentActivitiesGrid } from '@/components/student-activities-grid'
import { StudentCalendar } from '@/components/student-calendar'
import { StudentGrades } from '@/components/student-grades'
import { StudentActiveSessions } from '@/components/student-active-sessions'

interface StudentDashboardClientProps {
  user: any
  activeSessions: any[]
  activities: any[]
  events: any[]
  gradebookSettings: any[]
  gradebookRecords: any[]
  sessions: any[]
  submissions: any[]
  sections: any[]
  gradebookColumns: any[]
  gradebookScores: any[]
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
}: StudentDashboardClientProps) {
  const [activeTab, setActiveTab] = React.useState('quizzes')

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
              {activeTab === 'quizzes' && "Quizzes"}
              {activeTab === 'calendar' && "Calendar"}
              {activeTab === 'grades' && "Grades"}
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
              Hello, {user.name.split(' ')[0]}
            </h1>
            <p className="text-sm text-muted-foreground">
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
