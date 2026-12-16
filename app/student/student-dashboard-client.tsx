'use client'

import * as React from 'react'
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar'
import { StudentSidebar } from '@/components/student-sidebar'
import { TraceHeader } from '@/components/trace-header'
import { StudentActivitiesGrid } from '@/components/student-activities-grid'
import { StudentCalendar } from '@/components/student-calendar'
import { StudentGrades } from '@/components/student-grades'
import type { GradeFeedbackActivity } from '@/lib/grade-feedback'
import { StudentActiveSessions } from '@/components/student-active-sessions'
import { FileTextIcon, ActivityIcon, FileCheckIcon, ClockIcon, RefreshCwIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'

import { getStudentDashboardAction, getActiveStudentSessionsAction } from '@/app/actions/student'
import { toast } from 'sonner'

interface StudentDashboardClientProps {
  user: { id?: string; name: string; universityId: string; role: string; email?: string | null };
  activeSessions: any[];
  activities: any[];
  gradeFeedbackActivities: GradeFeedbackActivity[];
  events: any[];
  gradebookSettings: any[];
  gradebookRecords: any[];
  sessions: any[];
  submissions: any[];
  sections: any[];
  gradebookColumns: any[];
  gradebookScores: any[];
  resources: any[];
  submissionDrafts?: any[];
  pendingSection?: any;
}

export function StudentDashboardClient({
  user,
  activeSessions: initialActiveSessions,
  activities: initialActivities,
  gradeFeedbackActivities: initialGradeFeedbackActivities,
  events: initialEvents,
  gradebookSettings: initialGradebookSettings,
  gradebookRecords: initialGradebookRecords,
  sessions: initialSessions,
  submissions: initialSubmissions,
  sections: initialSections,
  gradebookColumns: initialGradebookColumns,
  gradebookScores: initialScores,
  resources: initialResources,
  submissionDrafts: initialSubmissionDrafts,
  pendingSection: initialPendingSection,
}: StudentDashboardClientProps) {
  const [activeTab, setActiveTab] = React.useState('overview')

  const [activeSessions, setActiveSessions] = React.useState<any[]>(initialActiveSessions)
  const [activities, setActivities] = React.useState<any[]>(initialActivities)
  const [gradeFeedbackActivities, setGradeFeedbackActivities] = React.useState<GradeFeedbackActivity[]>(initialGradeFeedbackActivities)
  const [events, setEvents] = React.useState<any[]>(initialEvents)
  const [gradebookSettings, setGradebookSettings] = React.useState<any[]>(initialGradebookSettings)
  const [gradebookRecords, setGradebookRecords] = React.useState<any[]>(initialGradebookRecords)
  const [sessions, setSessions] = React.useState<any[]>(initialSessions)
  const [submissions, setSubmissions] = React.useState<any[]>(initialSubmissions)
  const [sections, setSections] = React.useState<any[]>(initialSections)
  const [gradebookColumns, setGradebookColumns] = React.useState<any[]>(initialGradebookColumns)
  const [gradebookScores, setGradebookScores] = React.useState<any[]>(initialScores)
  const [resources, setResources] = React.useState<any[]>(initialResources)
  const [submissionDrafts, setSubmissionDrafts] = React.useState<any[]>(initialSubmissionDrafts || [])
  const [pendingSection, setPendingSection] = React.useState<any>(initialPendingSection)

  const [isRefreshing, setIsRefreshing] = React.useState(false)

  const handleRefresh = React.useCallback(async () => {
    setIsRefreshing(true)
    try {
      const [sessionsRes, dashboardRes] = await Promise.all([
        getActiveStudentSessionsAction({}),
        getStudentDashboardAction({}),
      ])
      if (sessionsRes.success && Array.isArray(sessionsRes.data)) {
        setActiveSessions(sessionsRes.data)
      }
      if (dashboardRes.success && dashboardRes.data) {
        const data = dashboardRes.data as any
        
        if (Array.isArray(data.activities) && data.activities.length > activities.length) {
          toast.info('New activity deployed by your instructor!')
        }

        if (Array.isArray(data.activities)) setActivities(data.activities)
        if (Array.isArray(data.gradeFeedbackActivities)) setGradeFeedbackActivities(data.gradeFeedbackActivities)
        if (Array.isArray(data.events)) setEvents(data.events)
        if (Array.isArray(data.gradebookSettings)) setGradebookSettings(data.gradebookSettings)
        if (Array.isArray(data.gradebookRecords)) setGradebookRecords(data.gradebookRecords)
        if (Array.isArray(data.sessions)) setSessions(data.sessions)
        if (Array.isArray(data.submissions)) setSubmissions(data.submissions)
        if (Array.isArray(data.sections)) setSections(data.sections)
        if (Array.isArray(data.gradebookColumns)) setGradebookColumns(data.gradebookColumns)
        if (Array.isArray(data.gradebookScores)) setGradebookScores(data.gradebookScores)
        if (Array.isArray(data.resources)) setResources(data.resources)
        if (Array.isArray(data.submissionDrafts)) setSubmissionDrafts(data.submissionDrafts)
        if ('pendingSection' in data) setPendingSection(data.pendingSection)
        toast.success('Dashboard refreshed')
      }
    } catch {
      toast.error('Failed to refresh data')
    } finally {
      setIsRefreshing(false)
    }
  }, [activities.length])

  const draftMap = React.useMemo(() => {
    const map: Record<string, { updatedAt: string }> = {}
    submissionDrafts.forEach((d: any) => {
      if (d.activityId) {
        map[d.activityId] = { updatedAt: d.updatedAt }
      }
    })
    return map
  }, [submissionDrafts])

  const totalSessions = sessions.length
  const attendedSessions = sessions.filter((s: any) => s.attendances.some((a: any) => a.status === 'PRESENT' || a.status === 'LATE')).length
  const attendancePercentage = totalSessions === 0 ? 0 : Math.round((attendedSessions / totalSessions) * 100)
  
  const totalSubmissions = submissions.length

  const pendingClassworkCount = React.useMemo(() => {
    const now = new Date()
    return activities.filter((a) => {
      const hasSubmitted = a.submissions && a.submissions.length > 0
      if (hasSubmitted) return false
      if (!a.isActive) return false
      
      const openAt = a.scheduledOpenAt ? new Date(a.scheduledOpenAt) : null
      const closeAt = a.scheduledCloseAt ? new Date(a.scheduledCloseAt) : null
      
      if (openAt && now < openAt) return false
      if (closeAt && now > closeAt) return false
      
      return true
    }).length
  }, [activities])

  return (
    <SidebarProvider
      style={{
        '--sidebar-width': 'calc(var(--spacing) * 72)',
        '--header-height': 'calc(var(--spacing) * 12)',
      } as React.CSSProperties}
    >
      <StudentSidebar 
        user={user} 
        activeTab={activeTab} 
        setActiveTab={setActiveTab}
        badges={{
          classworkCount: pendingClassworkCount,
          liveSession: activeSessions.length > 0
        }}
      />
      <SidebarInset>
        {/* We use TraceHeader to match Instructor layout */}
        <TraceHeader title="Student Portal" role={user.role} hideProfile={true} />
        
        {/* Dynamic Header Banner */}
        <div className="relative overflow-hidden border-b border-border/50 bg-gradient-to-r from-green-50/50 via-white to-transparent px-4 py-6 lg:px-6 dark:from-green-950/10 dark:via-zinc-900/50 dark:to-transparent flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="relative z-10 flex flex-col gap-1.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-green-700 dark:text-green-400">
              {activeTab === 'overview' && "Overview"}
              {activeTab === 'classwork' && "Classwork"}
              {activeTab === 'calendar' && "Calendar"}
              {activeTab === 'grades' && "Grades"}
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
              Hello, {user.name.split(' ')[0]}
            </h1>
            <p className="text-sm text-muted-foreground">
              {activeTab === 'overview' && "Check your latest class resources and overall progress."}
              {activeTab === 'classwork' && "View and complete your assigned classwork."}
              {activeTab === 'calendar' && "Keep track of upcoming events and deadlines."}
              {activeTab === 'grades' && "Review your overall academic performance."}
            </p>
          </div>


          <div className="absolute top-0 right-0 -mt-6 size-32 rounded-full bg-green-200/20 blur-2xl dark:bg-green-800/10 -z-10 pointer-events-none" />
        </div>

        <div className="flex flex-1 flex-col gap-6 p-4 lg:p-6">
          {pendingSection && (
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 flex items-center justify-between gap-4 text-amber-800 dark:text-amber-300">
              <div className="flex items-center gap-3">
                <ClockIcon className="size-5 text-amber-600 dark:text-amber-400 shrink-0" />
                <div>
                  <span className="font-semibold text-sm block">Registration Pending Instructor Approval</span>
                  <span className="text-xs text-muted-foreground">
                    You registered for <strong>{pendingSection.name}</strong> ({pendingSection.course?.title}). Your instructor ({pendingSection.instructor?.name}) will approve your registration soon.
                  </span>
                </div>
              </div>
            </div>
          )}

          {activeSessions.length > 0 && (
            <StudentActiveSessions 
              initialSessions={activeSessions} 
              key={activeSessions.map(s => s.id).join(',')} 
            />
          )}

          {activeTab === 'overview' && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                
                {/* Stats Stacked */}
                <div className="flex flex-col gap-3 col-span-1">
                  <div className="bg-muted/30 rounded-xl p-4 flex items-center gap-4 border border-border/40">
                    <ActivityIcon className="size-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <div>
                      <div className="text-xl font-bold tracking-tight">{attendancePercentage}%</div>
                      <div className="text-xs text-muted-foreground">Overall Attendance ({attendedSessions}/{totalSessions})</div>
                    </div>
                  </div>
                  
                  <div className="bg-muted/30 rounded-xl p-4 flex items-center gap-4 border border-border/40">
                    <FileCheckIcon className="size-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <div>
                      <div className="text-xl font-bold tracking-tight">{totalSubmissions}</div>
                      <div className="text-xs text-muted-foreground">Classwork Submitted</div>
                    </div>
                  </div>
                </div>

                {/* Class Information */}
                {sections.length > 0 && (
                  <div className="col-span-1 md:col-span-2 bg-muted/30 rounded-xl p-5 border border-border/40 flex flex-col justify-center">
                    <div className="flex items-center gap-2 mb-3">
                      <FileTextIcon className="size-4 text-emerald-600 dark:text-emerald-400" />
                      <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">Class Information</h3>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-left">
                      <div>
                        <span className="text-[10px] uppercase font-bold text-muted-foreground/80 tracking-wider block mb-0.5">Subject Course</span>
                        <span className="font-semibold text-foreground text-sm truncate block">{sections[0]?.course?.title}</span>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase font-bold text-muted-foreground/80 tracking-wider block mb-0.5">Subject Code</span>
                        <span className="font-medium text-foreground/90 text-sm">{sections[0]?.course?.code || 'N/A'}</span>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase font-bold text-muted-foreground/80 tracking-wider block mb-0.5">Class Section</span>
                        <span className="font-medium text-foreground/90 text-sm">{sections[0]?.name}</span>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase font-bold text-muted-foreground/80 tracking-wider block mb-0.5">Instructor</span>
                        <span className="font-medium text-foreground/90 text-sm">{sections[0]?.instructor?.name}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <h3 className="text-base font-semibold tracking-tight mb-3">Class Resources</h3>
                {resources.length === 0 ? (
                  <div className="rounded-xl p-8 text-center text-sm text-muted-foreground bg-muted/20">
                    Your instructors haven't posted any resources yet.
                  </div>
                ) : (
                  <div className="divide-y divide-border/50">
                    {resources.map((resource: any) => (
                      <div key={resource.id} className="py-3.5 flex items-start gap-3.5 group">
                        <FileTextIcon className="size-5 text-indigo-500 mt-0.5 shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-muted text-muted-foreground">
                              {resource.section.name}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              • {new Date(resource.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          <h4 className="font-medium text-sm text-foreground group-hover:text-primary transition-colors">
                            <a href={resource.url} target="_blank" rel="noreferrer" className="hover:underline">
                              {resource.title}
                            </a>
                          </h4>
                          {resource.description && (
                            <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{resource.description}</p>
                          )}
                          <a href={resource.url} target="_blank" rel="noreferrer" className="text-xs text-blue-600 dark:text-blue-400 hover:underline mt-1 inline-block truncate max-w-[300px] sm:max-w-[400px]">
                            {resource.url}
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'classwork' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold tracking-tight">Assigned Activities</h2>
                  <p className="text-xs text-muted-foreground">Complete quizzes and assignments before their deadlines.</p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRefresh}
                  disabled={isRefreshing}
                  className="gap-2 h-8 text-xs"
                >
                  <RefreshCwIcon className={`size-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                  Refresh
                </Button>
              </div>
              {activities.length === 0 ? (
                <div className="border rounded-lg p-12 text-center text-muted-foreground bg-muted/10">
                  <p>No active assignments found for your enrolled classes.</p>
                  <Button
                    variant="link"
                    size="sm"
                    onClick={handleRefresh}
                    disabled={isRefreshing}
                    className="mt-2 text-xs"
                  >
                    Click to check again
                  </Button>
                </div>
              ) : (
                <StudentActivitiesGrid activities={activities} draftMap={draftMap} />
              )}
            </div>
          )}

          {activeTab === 'calendar' && (
            <StudentCalendar events={events} activities={activities} />
          )}

          {activeTab === 'grades' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-xl font-bold tracking-tight">My Grades</h2>
                  <p className="text-xs text-muted-foreground">Only your own course grades are visible here.</p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRefresh}
                  disabled={isRefreshing}
                  className="gap-2 h-9 text-xs self-start sm:self-auto"
                >
                  <RefreshCwIcon className={`size-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                  Refresh Grades
                </Button>
              </div>
              <StudentGrades 
                user={user}
                sections={sections}
                activities={gradeFeedbackActivities}
                gradebookSettings={gradebookSettings}
                gradebookRecords={gradebookRecords}
                sessions={sessions}
                submissions={submissions}
                gradebookColumns={gradebookColumns}
                gradebookScores={gradebookScores}
              />
            </div>
          )}
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
