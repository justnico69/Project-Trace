'use client'

import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  ClockIcon,
  PlayIcon,
  StopCircleIcon,
  FileDownIcon,
  CheckIcon,
  FlagIcon,
  AlertTriangleIcon,
  CalendarIcon,
  LayersIcon,
  ArrowLeftIcon,
  HistoryIcon,
  PencilIcon,
  TrendingUpIcon,
} from 'lucide-react'
import {
  startClassSessionAction,
  endClassSessionAction,
  updateRollCallAction,
  updateAttendanceStatusAction,
  getSessionDataAction,
  getSessionHistoryAction,
  getWeeklyHoursAction,
  updateWeeklyGoalAction,
} from '@/app/actions/instructor'

export interface User {
  id: string
  universityId: string
  name: string
}

export interface ClassSession {
  id: string
  sectionId: string
  code: string
  attendanceMode: 'ROLL_CALL_AND_QUIZ' | 'ROLL_CALL_ONLY' | 'QUIZ_ONLY'
  isActive: boolean
  duration: number | null
  expiresAt: string | null
  createdAt: string
  updatedAt: string
}

export interface Attendance {
  id: string
  sessionId: string
  userId: string
  rollCall: boolean
  quizSubmit: boolean
  status: 'PRESENT' | 'LATE' | 'ABSENT'
  createdAt: string
  updatedAt: string
  user: User
}

interface HistoryEntry {
  id: string
  createdAt: Date | string
  updatedAt: Date | string
  attendanceMode: string
  isActive: boolean
  duration: number | null
  expiresAt: Date | string | null
  durationMins: number
  totalStudents: number
  presentCount: number
  lateCount: number
  absentCount: number
}

interface AttendanceManagerProps {
  sectionId: string
  sectionName: string
  courseTitle: string
}

type AttendanceMode = 'ROLL_CALL_AND_QUIZ' | 'ROLL_CALL_ONLY' | 'QUIZ_ONLY'
type ViewMode = 'history' | 'live' | 'detail'

export function AttendanceManager({ sectionId, sectionName, courseTitle }: AttendanceManagerProps) {
  // View mode
  const [viewMode, setViewMode] = React.useState<ViewMode>('history')
  
  // Session states (for live & detail views)
  const [session, setSession] = React.useState<ClassSession | null>(null)
  const [attendances, setAttendances] = React.useState<Attendance[]>([])
  const [isHistory, setIsHistory] = React.useState<boolean>(false)
  const [loading, setLoading] = React.useState<boolean>(true)
  
  // History states
  const [historyList, setHistoryList] = React.useState<HistoryEntry[]>([])
  const [weeklyData, setWeeklyData] = React.useState<{ totalHours: number; goal: number; weekStart: string; weekEnd: string } | null>(null)
  const [editingGoal, setEditingGoal] = React.useState(false)
  const [goalInput, setGoalInput] = React.useState('')
  
  // Form states
  const [showStartForm, setShowStartForm] = React.useState(false)
  const [mode, setMode] = React.useState<AttendanceMode>('ROLL_CALL_AND_QUIZ')
  const [duration, setDuration] = React.useState<string>('30')
  const [customHours, setCustomHours] = React.useState<string>('0')
  const [customMinutes, setCustomMinutes] = React.useState<string>('45')
  
  // Action pending states
  const [isStarting, setIsStarting] = React.useState(false)
  const [isEnding, setIsEnding] = React.useState(false)
  const [confirmEndOpen, setConfirmEndOpen] = React.useState(false)
  const [updatingId, setUpdatingId] = React.useState<string | null>(null)
  
  // Timer state
  const [timeLeft, setTimeLeft] = React.useState<number | null>(null)
  
  // Search state
  const [searchQuery, setSearchQuery] = React.useState('')

  // Initial fetch: check for active session + load history
  const fetchInitialData = React.useCallback(async () => {
    setLoading(true)
    
    // Check for active session
    const sessionRes = await getSessionDataAction({ sectionId })
    if (sessionRes.success && sessionRes.data) {
      const data = sessionRes.data as { session: ClassSession | null; attendances: Attendance[]; isHistory: boolean }
      if (data.session && data.session.isActive) {
        setSession(data.session)
        setAttendances(data.attendances)
        setIsHistory(false)
        setViewMode('live')
        
        if (data.session.expiresAt) {
          const diff = Math.floor((new Date(data.session.expiresAt).getTime() - Date.now()) / 1000)
          setTimeLeft(diff > 0 ? diff : 0)
        }
        setLoading(false)
        return
      }
    }
    
    // No active session — load history view
    await fetchHistoryData()
    setViewMode('history')
    setLoading(false)
  }, [sectionId])

  // Fetch history list + weekly hours
  const fetchHistoryData = React.useCallback(async () => {
    const [historyRes, weeklyRes] = await Promise.all([
      getSessionHistoryAction({ sectionId }),
      getWeeklyHoursAction({}),
    ])
    
    if (historyRes.success && historyRes.data) {
      setHistoryList(historyRes.data as HistoryEntry[])
    } else if (!historyRes.success) {
      toast.error(historyRes.error || 'Failed to load session history')
      console.error('Session history error:', historyRes.error)
    }
    
    if (weeklyRes.success && weeklyRes.data) {
      setWeeklyData(weeklyRes.data as any)
    } else if (!weeklyRes.success) {
      toast.error(weeklyRes.error || 'Failed to load weekly teaching hours')
      console.error('Weekly hours error:', weeklyRes.error)
    }
  }, [sectionId])

  // Fetch a specific session for detail view
  const fetchSessionDetail = React.useCallback(async (sessionId: string) => {
    setLoading(true)
    const res = await getSessionDataAction({ sectionId, sessionId })
    if (res.success && res.data) {
      const data = res.data as { session: ClassSession | null; attendances: Attendance[]; isHistory: boolean }
      setSession(data.session)
      setAttendances(data.attendances)
      setIsHistory(data.isHistory)
      setViewMode('detail')
    }
    setLoading(false)
  }, [sectionId])

  // Fetch active session data (for live mode polling)
  const fetchLiveData = React.useCallback(async () => {
    const res = await getSessionDataAction({ sectionId })
    if (res.success && res.data) {
      const data = res.data as { session: ClassSession | null; attendances: Attendance[]; isHistory: boolean }
      if (data.session && data.session.isActive) {
        setSession(data.session)
        setAttendances(data.attendances)
        setIsHistory(false)
        
        if (data.session.expiresAt) {
          const diff = Math.floor((new Date(data.session.expiresAt).getTime() - Date.now()) / 1000)
          setTimeLeft(diff > 0 ? diff : 0)
        }
      } else {
        // Session ended — return to history
        setSession(null)
        setViewMode('history')
        fetchHistoryData()
      }
    }
  }, [sectionId, fetchHistoryData])

  React.useEffect(() => {
    fetchInitialData()
  }, [fetchInitialData])

  // Polling every 10 seconds if in live mode
  React.useEffect(() => {
    if (viewMode !== 'live' || !session?.isActive) return

    const interval = setInterval(() => {
      fetchLiveData()
    }, 10000)

    return () => clearInterval(interval)
  }, [viewMode, session, fetchLiveData])

  // Timer 1 second countdown
  React.useEffect(() => {
    if (timeLeft === null || timeLeft <= 0 || viewMode !== 'live') return
    const interval = setInterval(() => {
      setTimeLeft(prev => {
        if (prev === null) return null
        if (prev <= 1) {
          fetchLiveData()
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [timeLeft, viewMode, fetchLiveData])

  function formatTimeLeft(seconds: number) {
    const hrs = Math.floor(seconds / 3600)
    const mins = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    const pad = (n: number) => String(n).padStart(2, '0')
    if (hrs > 0) {
      return `${hrs}:${pad(mins)}:${pad(secs)}`
    }
    return `${pad(mins)}:${pad(secs)}`
  }

  function formatDuration(mins: number) {
    if (mins < 60) return `${mins}m`
    const h = Math.floor(mins / 60)
    const m = mins % 60
    return m > 0 ? `${h}h ${m}m` : `${h}h`
  }

  function formatModeLabel(modeStr: string) {
    if (modeStr === 'ROLL_CALL_AND_QUIZ') return 'Roll Call + Quiz'
    if (modeStr === 'ROLL_CALL_ONLY') return 'Roll Call Only'
    if (modeStr === 'QUIZ_ONLY') return 'Quiz Only'
    return modeStr
  }

  async function handleStartSession() {
    setIsStarting(true)
    let durVal: number | null = null
    if (duration === 'custom') {
      const hrs = parseInt(customHours) || 0
      const mins = parseInt(customMinutes) || 0
      durVal = (hrs * 60) + mins
      if (durVal <= 0) durVal = 30
    } else {
      durVal = parseInt(duration)
    }

    const res = await startClassSessionAction({
      sectionId,
      duration: durVal,
      attendanceMode: mode
    })
    
    if (res.success) {
      toast.success('Live class session started!')
      setShowStartForm(false)
      fetchInitialData()
    } else {
      toast.error(res.error || 'Failed to start session')
    }
    setIsStarting(false)
  }

  async function handleEndSession() {
    if (!session) return
    
    setIsEnding(true)
    const res = await endClassSessionAction({ sessionId: session.id })
    if (res.success) {
      toast.info('Live session ended.')
      setSession(null)
      setViewMode('history')
      fetchHistoryData()
    } else {
      toast.error(res.error || 'Failed to end session')
    }
    setIsEnding(false)
  }

  async function handleToggleRollCall(studentId: string, currentVal: boolean) {
    if (!session) return
    setUpdatingId(studentId)
    const res = await updateRollCallAction({
      sessionId: session.id,
      studentId,
      present: !currentVal
    })
    if (res.success) {
      setAttendances(prev => prev.map(a => {
        if (a.userId === studentId) {
          return {
            ...a,
            rollCall: !currentVal,
            status: !currentVal ? 'PRESENT' : 'ABSENT'
          }
        }
        return a
      }))
    } else {
      toast.error(res.error || 'Failed to update roll call')
    }
    setUpdatingId(null)
  }

  async function handleChangeStatus(studentId: string, newStatus: 'PRESENT' | 'LATE' | 'ABSENT') {
    if (!session) return
    setUpdatingId(studentId)
    const res = await updateAttendanceStatusAction({
      sessionId: session.id,
      studentId,
      status: newStatus
    })
    if (res.success) {
      setAttendances(prev => prev.map(a => {
        if (a.userId === studentId) {
          return { ...a, status: newStatus }
        }
        return a
      }))
      toast.success('Attendance updated.')
    } else {
      toast.error(res.error || 'Failed to update status')
    }
    setUpdatingId(null)
  }

  function handleExportCsv() {
    if (attendances.length === 0 || !session) return
    
    const headers = ['Student ID', 'Full Name', 'Roll Call Present', 'Quiz Submitted', 'Final Verdict']
    const rows = attendances.map(a => [
      a.user.universityId,
      a.user.name,
      a.rollCall ? 'PRESENT' : 'ABSENT',
      a.quizSubmit ? 'YES' : 'NO',
      a.status
    ])

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(val => `"${val.replace(/"/g, '""')}"`).join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    
    const formattedDate = new Date(session.createdAt).toLocaleDateString().replace(/\//g, '-')
    link.href = url
    link.setAttribute('download', `Attendance_${sectionName}_${formattedDate}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  async function handleUpdateGoal() {
    const val = parseFloat(goalInput)
    if (!val || val < 1 || val > 168) {
      toast.error('Goal must be between 1 and 168 hours')
      return
    }
    const res = await updateWeeklyGoalAction({ goal: val })
    if (res.success) {
      setWeeklyData(prev => prev ? { ...prev, goal: val } : null)
      toast.success('Weekly goal updated!')
      setEditingGoal(false)
    } else {
      toast.error('Failed to update goal')
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-muted-foreground text-sm">
        Loading session details...
      </div>
    )
  }

  // =========================================================================
  // VIEW MODE: HISTORY (no active session)
  // =========================================================================
  if (viewMode === 'history') {
    if (showStartForm) {
      return (
        <div className="max-w-xl mx-auto space-y-6 py-4">
          <Button variant="ghost" size="sm" onClick={() => setShowStartForm(false)} className="mb-2">
            <ArrowLeftIcon className="size-4 mr-1.5" /> Back to History
          </Button>
          <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
            <div className="flex flex-col space-y-1.5 p-6 border-b">
              <h3 className="text-xl font-semibold leading-none tracking-tight">Configure Live Session</h3>
              <p className="text-sm text-muted-foreground">Start a live timer and select how to track student attendance today.</p>
            </div>
            <div className="p-6 space-y-5">
              <div>
                <label className="text-sm font-semibold mb-2 block flex items-center gap-1.5">
                  <LayersIcon className="size-4 text-primary" /> Attendance Mode
                </label>
                <div className="grid grid-cols-1 gap-2.5">
                  <label className="flex items-start gap-3 p-3 rounded-lg border hover:bg-muted/50 cursor-pointer transition-all">
                    <input type="radio" name="mode" className="mt-1" checked={mode === 'ROLL_CALL_AND_QUIZ'} onChange={() => setMode('ROLL_CALL_AND_QUIZ')} />
                    <div>
                      <span className="font-semibold text-sm block">Roll Call + Quiz Participation (Recommended)</span>
                      <span className="text-xs text-muted-foreground">Manual check-in at start + auto check during quizzes.</span>
                    </div>
                  </label>
                  <label className="flex items-start gap-3 p-3 rounded-lg border hover:bg-muted/50 cursor-pointer transition-all">
                    <input type="radio" name="mode" className="mt-1" checked={mode === 'ROLL_CALL_ONLY'} onChange={() => setMode('ROLL_CALL_ONLY')} />
                    <div>
                      <span className="font-semibold text-sm block">Roll Call Only</span>
                      <span className="text-xs text-muted-foreground">Best for lecture-only sessions.</span>
                    </div>
                  </label>
                  <label className="flex items-start gap-3 p-3 rounded-lg border hover:bg-muted/50 cursor-pointer transition-all">
                    <input type="radio" name="mode" className="mt-1" checked={mode === 'QUIZ_ONLY'} onChange={() => setMode('QUIZ_ONLY')} />
                    <div>
                      <span className="font-semibold text-sm block">Quiz Only</span>
                      <span className="text-xs text-muted-foreground">Answering any quiz marks students PRESENT.</span>
                    </div>
                  </label>
                </div>
              </div>

              <div>
                <label className="text-sm font-semibold mb-2 block flex items-center gap-1.5">
                  <ClockIcon className="size-4 text-primary" /> Session Duration
                </label>
                <select
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                >
                  <option value="30">30 Minutes</option>
                  <option value="60">1 Hour</option>
                  <option value="120">2 Hours</option>
                  <option value="custom">Custom</option>
                </select>

                {duration === 'custom' && (
                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold mb-1 block text-muted-foreground">Hours</label>
                      <input type="number" min="0" max="24" className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring" value={customHours} onChange={(e) => setCustomHours(e.target.value)} placeholder="0" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold mb-1 block text-muted-foreground">Minutes</label>
                      <input type="number" min="0" max="59" className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring" value={customMinutes} onChange={(e) => setCustomMinutes(e.target.value)} placeholder="45" />
                    </div>
                  </div>
                )}
              </div>

              <Button className="w-full h-10" onClick={handleStartSession} disabled={isStarting}>
                <PlayIcon className="size-4 mr-2" /> 
                {isStarting ? 'Starting Session...' : 'Start Live Session'}
              </Button>
            </div>
          </div>
        </div>
      )
    }

    // Main history view
    return (
      <div className="space-y-6">
        {/* Weekly Hours Card */}
        {weeklyData && (
          <div className="rounded-2xl border bg-card p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <TrendingUpIcon className="size-5 text-primary" />
                <h3 className="font-semibold text-lg">Weekly Teaching Hours</h3>
              </div>
              <span className="text-xs text-muted-foreground">
                All sections combined
              </span>
            </div>

            <div className="space-y-3">
              <div className="flex items-end justify-between">
                <div>
                  <span className="text-4xl font-bold tracking-tight">{weeklyData.totalHours}</span>
                  <span className="text-lg text-muted-foreground ml-1">/ {weeklyData.goal} hrs</span>
                </div>
                <div className="text-right">
                  {!editingGoal ? (
                    <button 
                      className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors"
                      onClick={() => { setEditingGoal(true); setGoalInput(String(weeklyData.goal)) }}
                    >
                      <PencilIcon className="size-3" /> Edit goal
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <input 
                        type="number" 
                        className="h-7 w-16 rounded border border-input bg-transparent px-2 text-sm text-right"
                        value={goalInput}
                        onChange={(e) => setGoalInput(e.target.value)}
                        min={1} max={168}
                        autoFocus
                      />
                      <span className="text-xs text-muted-foreground">hrs</span>
                      <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={handleUpdateGoal}>Save</Button>
                      <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => setEditingGoal(false)}>✕</Button>
                    </div>
                  )}
                </div>
              </div>

              {/* Progress bar */}
              <div className="relative w-full h-3 rounded-full bg-muted overflow-hidden">
                <div 
                  className={`absolute inset-y-0 left-0 rounded-full transition-all duration-500 ${
                    (weeklyData.totalHours / weeklyData.goal) >= 1 
                      ? 'bg-green-500' 
                      : (weeklyData.totalHours / weeklyData.goal) >= 0.6 
                        ? 'bg-primary' 
                        : (weeklyData.totalHours / weeklyData.goal) >= 0.3 
                          ? 'bg-amber-500' 
                          : 'bg-red-500'
                  }`}
                  style={{ width: `${Math.min(100, (weeklyData.totalHours / weeklyData.goal) * 100)}%` }}
                />
              </div>

              <div className="flex justify-between text-xs text-muted-foreground">
                <span>{Math.round((weeklyData.totalHours / weeklyData.goal) * 100)}% of weekly goal</span>
                <span>
                  {new Date(weeklyData.weekStart).toLocaleDateString([], { month: 'short', day: 'numeric' })} – {new Date(weeklyData.weekEnd).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Start Session Button */}
        <div className="flex justify-between items-center">
          <h3 className="font-semibold text-lg flex items-center gap-2">
            <HistoryIcon className="size-5" /> Session History
          </h3>
          <Button onClick={() => setShowStartForm(true)}>
            <PlayIcon className="size-4 mr-2" /> Start New Session
          </Button>
        </div>

        {/* Session History List */}
        {historyList.length === 0 ? (
          <div className="rounded-xl border bg-card p-12 text-center">
            <CalendarIcon className="size-12 mx-auto text-muted-foreground mb-4 opacity-20" />
            <h4 className="text-lg font-semibold">No Sessions Yet</h4>
            <p className="text-muted-foreground text-sm mt-1">Start your first class session to begin tracking attendance and hours.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {historyList.map((entry) => (
              <button
                key={entry.id}
                onClick={() => fetchSessionDetail(entry.id)}
                className="w-full text-left rounded-xl border bg-card p-4 hover:shadow-md hover:border-primary/30 transition-all group"
              >
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">
                        {new Date(entry.createdAt).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                      </span>
                      <span className="text-sm text-muted-foreground">
                        {new Date(entry.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      {entry.isActive && (
                        <Badge className="bg-green-600 text-xs">Live</Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <LayersIcon className="size-3" /> {formatModeLabel(entry.attendanceMode)}
                      </span>
                      <span className="flex items-center gap-1">
                        <ClockIcon className="size-3" /> {formatDuration(entry.durationMins)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex gap-1.5">
                      <Badge variant="secondary" className="bg-green-100 text-green-800 text-xs h-6">{entry.presentCount} P</Badge>
                      {entry.lateCount > 0 && <Badge variant="secondary" className="bg-amber-100 text-amber-800 text-xs h-6">{entry.lateCount} L</Badge>}
                      <Badge variant="secondary" className="bg-red-100 text-red-800 text-xs h-6">{entry.absentCount} A</Badge>
                    </div>
                    <ArrowLeftIcon className="size-4 text-muted-foreground rotate-180 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    )
  }

  // =========================================================================
  // VIEW MODE: DETAIL (viewing a specific past session)
  // =========================================================================
  if (viewMode === 'detail' && session) {
    const presentCount = attendances.filter(a => a.status === 'PRESENT').length
    const lateCount = attendances.filter(a => a.status === 'LATE').length
    const absentCount = attendances.filter(a => a.status === 'ABSENT').length

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="sm" onClick={() => { setViewMode('history'); setSession(null); fetchHistoryData() }}>
            <ArrowLeftIcon className="size-4 mr-1.5" /> Back to History
          </Button>
          <Button variant="outline" size="sm" onClick={handleExportCsv} disabled={attendances.length === 0}>
            <FileDownIcon className="size-4 mr-2" /> Export CSV
          </Button>
        </div>

        {/* Session summary card */}
        <div className="rounded-2xl border bg-card p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <span className="flex h-2.5 w-2.5 rounded-full bg-muted-foreground" />
            <span className="text-sm font-semibold tracking-wide uppercase text-muted-foreground">
              Session Record
            </span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight">{sectionName}</h2>
          <p className="text-muted-foreground text-sm mb-3">{courseTitle}</p>
          <div className="flex flex-wrap gap-4 text-sm font-medium">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <CalendarIcon className="size-4" /> {new Date(session.createdAt).toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
            </span>
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <ClockIcon className="size-4" /> {new Date(session.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <LayersIcon className="size-4" /> {formatModeLabel(session.attendanceMode)}
            </span>
          </div>
        </div>

        {/* Attendance table (read-only) */}
        <div className="rounded-xl border bg-card text-card-foreground shadow-sm overflow-hidden">
          <div className="flex flex-col space-y-4 p-6 border-b">
            <div className="flex justify-between items-center">
              <h3 className="font-semibold text-lg leading-none tracking-tight">Attendance Record</h3>
              <div className="flex gap-2">
                <Badge variant="secondary" className="bg-green-100 text-green-800 hover:bg-green-100/80">{presentCount} Present</Badge>
                <Badge variant="secondary" className="bg-amber-100 text-amber-800 hover:bg-amber-100/80">{lateCount} Late</Badge>
                <Badge variant="secondary" className="bg-red-100 text-red-800 hover:bg-red-100/80">{absentCount} Absent</Badge>
              </div>
            </div>
            <input 
              type="search"
              placeholder="Search by student name or ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex h-9 w-full max-w-sm rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            />
          </div>
          <div className="p-0 overflow-auto max-h-[60vh]">
            {attendances.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground text-sm">
                No attendance records for this session.
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-background/95 backdrop-blur z-10 shadow-sm">
                  <tr className="border-b">
                    <th className="text-left px-6 py-3 font-medium text-muted-foreground">Student ID</th>
                    <th className="text-left px-6 py-3 font-medium text-muted-foreground">Full Name</th>
                    {session.attendanceMode !== 'QUIZ_ONLY' && (
                      <th className="text-center px-6 py-3 font-medium text-muted-foreground">Roll Call</th>
                    )}
                    {session.attendanceMode !== 'ROLL_CALL_ONLY' && (
                      <th className="text-center px-6 py-3 font-medium text-muted-foreground">Quiz Submitted</th>
                    )}
                    <th className="text-center px-6 py-3 font-medium text-muted-foreground">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {attendances
                    .filter(a => 
                      a.user.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                      a.user.universityId.toLowerCase().includes(searchQuery.toLowerCase())
                    )
                    .map((a) => (
                    <tr key={a.id} className="border-b hover:bg-muted/10">
                      <td className="px-6 py-3.5 font-medium">{a.user.universityId}</td>
                      <td className="px-6 py-3.5">{a.user.name}</td>
                      {session.attendanceMode !== 'QUIZ_ONLY' && (
                        <td className="px-6 py-3.5 text-center">
                          {a.rollCall ? <CheckIcon className="size-4 text-green-600 mx-auto" /> : <span className="text-muted-foreground">—</span>}
                        </td>
                      )}
                      {session.attendanceMode !== 'ROLL_CALL_ONLY' && (
                        <td className="px-6 py-3.5 text-center">
                          {a.quizSubmit ? (
                            <Badge className="bg-green-600 hover:bg-green-600/90 gap-1 inline-flex">
                              <CheckIcon className="size-3" /> Submitted
                            </Badge>
                          ) : (
                            <span className="text-muted-foreground text-xs italic">Not submitted</span>
                          )}
                        </td>
                      )}
                      <td className="px-6 py-3.5 text-center">
                        <Badge variant="secondary" className={`text-xs ${
                          a.status === 'PRESENT' ? 'bg-green-100 text-green-800' :
                          a.status === 'LATE' ? 'bg-amber-100 text-amber-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {a.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    )
  }

  // =========================================================================
  // VIEW MODE: LIVE (active session)
  // =========================================================================
  if (viewMode === 'live' && session) {
    const presentCount = attendances.filter(a => a.status === 'PRESENT').length
    const lateCount = attendances.filter(a => a.status === 'LATE').length
    const absentCount = attendances.filter(a => a.status === 'ABSENT').length
    const flaggedCount = attendances.filter(a => a.quizSubmit && !a.rollCall).length

    return (
      <div className="space-y-6">
        {/* Session Banner */}
        <div className="rounded-2xl border bg-card p-6 flex flex-col justify-between shadow-sm relative overflow-hidden">
          <div className="absolute right-4 -top-8 opacity-5">
            <ClockIcon className="size-36" />
          </div>
          
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="flex h-2.5 w-2.5 rounded-full bg-green-600 animate-pulse" />
              <span className="text-sm font-semibold tracking-wide uppercase text-muted-foreground">
                Live Session Active
              </span>
            </div>

            <div>
              <h2 className="text-2xl font-bold tracking-tight">{sectionName}</h2>
              <p className="text-muted-foreground text-sm">{courseTitle}</p>
            </div>

            <div className="flex flex-wrap gap-4 text-sm font-medium">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <LayersIcon className="size-4" /> {formatModeLabel(session.attendanceMode)}
              </span>
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <CalendarIcon className="size-4" /> Started: {new Date(session.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </div>

          {timeLeft !== null && (
            <div className="mt-6 p-4 rounded-xl bg-primary/5 border border-primary/10 flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">Time Remaining:</span>
              <span className="text-3xl font-mono font-bold tracking-tight text-primary">
                {formatTimeLeft(timeLeft)}
              </span>
            </div>
          )}
        </div>

        {/* Control bar */}
        <div className="flex flex-wrap gap-3 items-center justify-between">
          <div className="flex gap-2">
            <Button 
              variant="destructive" 
              size="sm" 
              onClick={() => setConfirmEndOpen(true)}
              disabled={isEnding}
            >
              <StopCircleIcon className="size-4 mr-2" /> 
              {isEnding ? 'Ending...' : 'End Session'}
            </Button>
          </div>

          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleExportCsv}
            disabled={attendances.length === 0}
          >
            <FileDownIcon className="size-4 mr-2" /> Export CSV
          </Button>
        </div>

        {/* Attendances roster table */}
        <div className="rounded-xl border bg-card text-card-foreground shadow-sm overflow-hidden">
          <div className="flex flex-col space-y-4 p-6 border-b">
            <div className="flex justify-between items-center">
              <h3 className="font-semibold text-lg leading-none tracking-tight">Roster Attendance Check</h3>
              <div className="flex gap-2">
                <Badge variant="secondary" className="bg-green-100 text-green-800 hover:bg-green-100/80">{presentCount} Present</Badge>
                <Badge variant="secondary" className="bg-amber-100 text-amber-800 hover:bg-amber-100/80">{lateCount} Late</Badge>
                <Badge variant="secondary" className="bg-red-100 text-red-800 hover:bg-red-100/80">{absentCount} Absent</Badge>
                {flaggedCount > 0 && (
                  <Badge variant="destructive" className="animate-pulse flex gap-1 items-center">
                    <AlertTriangleIcon className="size-3" /> {flaggedCount} Flagged
                  </Badge>
                )}
              </div>
            </div>
            <input 
              type="search"
              placeholder="Search by student name or ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex h-9 w-full max-w-sm rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            />
          </div>
          <div className="p-0 overflow-auto max-h-[60vh]">
            {attendances.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground text-sm">
                No students enrolled in this section's roster.
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-background/95 backdrop-blur z-10 shadow-sm">
                  <tr className="border-b">
                    <th className="text-left px-6 py-3 font-medium text-muted-foreground">Student ID</th>
                    <th className="text-left px-6 py-3 font-medium text-muted-foreground">Full Name</th>
                    {session.attendanceMode !== 'QUIZ_ONLY' && (
                      <th className="text-center px-6 py-3 font-medium text-muted-foreground">Roll Call Check</th>
                    )}
                    {session.attendanceMode !== 'ROLL_CALL_ONLY' && (
                      <th className="text-center px-6 py-3 font-medium text-muted-foreground">Quiz Submitted</th>
                    )}
                    <th className="text-center px-6 py-3 font-medium text-muted-foreground">Verdict / Status</th>
                  </tr>
                </thead>
                <tbody>
                  {attendances
                    .filter(a => 
                      a.user.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                      a.user.universityId.toLowerCase().includes(searchQuery.toLowerCase())
                    )
                    .map((a) => {
                    const isFlagged = a.quizSubmit && !a.rollCall && session.attendanceMode === 'ROLL_CALL_AND_QUIZ'
                    const isUpdating = updatingId === a.userId

                    return (
                      <tr key={a.id} className={`border-b transition-colors hover:bg-muted/10 ${isFlagged ? 'bg-red-50/20' : ''}`}>
                        <td className="px-6 py-3.5 font-medium">{a.user.universityId}</td>
                        <td className="px-6 py-3.5">
                          <div className="flex items-center gap-2">
                            <span>{a.user.name}</span>
                            {isFlagged && (
                              <Badge variant="destructive" className="h-5 px-1.5 text-[10px] gap-1 flex items-center font-bold">
                                <FlagIcon className="size-2.5" /> Quiz but No Rollcall
                              </Badge>
                            )}
                          </div>
                        </td>
                        
                        {session.attendanceMode !== 'QUIZ_ONLY' && (
                          <td className="px-6 py-3.5 text-center">
                            <input
                              type="checkbox"
                              className="size-4 rounded accent-primary disabled:opacity-50 cursor-pointer"
                              checked={a.rollCall}
                              disabled={isUpdating}
                              onChange={() => handleToggleRollCall(a.userId, a.rollCall)}
                            />
                          </td>
                        )}

                        {session.attendanceMode !== 'ROLL_CALL_ONLY' && (
                          <td className="px-6 py-3.5 text-center">
                            {a.quizSubmit ? (
                              <Badge className="bg-green-600 hover:bg-green-600/90 gap-1 inline-flex">
                                <CheckIcon className="size-3" /> Submitted
                              </Badge>
                            ) : (
                              <span className="text-muted-foreground text-xs italic">Not submitted</span>
                            )}
                          </td>
                        )}

                        <td className="px-6 py-3.5 text-center">
                          <div className="flex items-center justify-center">
                            <select
                              className={`h-8 w-28 rounded-md border bg-transparent px-2 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-ring disabled:opacity-50 ${
                                a.status === 'PRESENT' ? 'border-green-300 text-green-700 bg-green-50/10' :
                                a.status === 'LATE' ? 'border-amber-300 text-amber-700 bg-amber-50/10' :
                                'border-red-300 text-red-700 bg-red-50/10'
                              }`}
                              value={a.status}
                              disabled={isUpdating}
                              onChange={(e) => handleChangeStatus(a.userId, e.target.value as any)}
                            >
                              <option value="PRESENT">PRESENT</option>
                              <option value="LATE">LATE</option>
                              <option value="ABSENT">ABSENT</option>
                            </select>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* End session confirmation dialog */}
        <Dialog open={confirmEndOpen} onOpenChange={setConfirmEndOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>End Live Session?</DialogTitle>
              <DialogDescription>
                Are you sure you want to end this live session early? This will close the session and finalize the attendance records for this class.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setConfirmEndOpen(false)}>Cancel</Button>
              <Button 
                variant="destructive" 
                onClick={() => {
                  setConfirmEndOpen(false)
                  handleEndSession()
                }}
                disabled={isEnding}
              >
                {isEnding ? 'Ending...' : 'Yes, End Session'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    )
  }

  // Fallback
  return (
    <div className="flex items-center justify-center py-16 text-muted-foreground text-sm">
      Loading...
    </div>
  )
}
