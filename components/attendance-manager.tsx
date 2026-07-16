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
  LayersIcon
} from 'lucide-react'
import {
  startClassSessionAction,
  endClassSessionAction,
  updateRollCallAction,
  updateAttendanceStatusAction,
  getSessionDataAction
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

interface AttendanceManagerProps {
  sectionId: string
  sectionName: string
  courseTitle: string
}

type AttendanceMode = 'ROLL_CALL_AND_QUIZ' | 'ROLL_CALL_ONLY' | 'QUIZ_ONLY'

export function AttendanceManager({ sectionId, sectionName, courseTitle }: AttendanceManagerProps) {
  // Session states
  const [session, setSession] = React.useState<ClassSession | null>(null)
  const [attendances, setAttendances] = React.useState<Attendance[]>([])
  const [isHistory, setIsHistory] = React.useState<boolean>(false)
  const [loading, setLoading] = React.useState<boolean>(true)
  
  // Form states
  const [mode, setMode] = React.useState<AttendanceMode>('ROLL_CALL_AND_QUIZ')
  const [duration, setDuration] = React.useState<string>('30') // default to 30 mins
  const [customHours, setCustomHours] = React.useState<string>('0')
  const [customMinutes, setCustomMinutes] = React.useState<string>('45')
  
  // Action pending states
  const [isStarting, setIsStarting] = React.useState(false)
  const [isEnding, setIsEnding] = React.useState(false)
  const [confirmEndOpen, setConfirmEndOpen] = React.useState(false)
  const [updatingId, setUpdatingId] = React.useState<string | null>(null)
  
  // Timer state
  const [timeLeft, setTimeLeft] = React.useState<number | null>(null)

  // Fetch data function (no synchronous loading state updates inside effect)
  const fetchData = React.useCallback(async () => {
    const res = await getSessionDataAction({ sectionId })
    if (res.success && res.data) {
      const data = res.data as { session: ClassSession | null; attendances: Attendance[]; isHistory: boolean }
      setSession(data.session)
      setAttendances(data.attendances)
      setIsHistory(data.isHistory)
      
      // Compute timer if active
      if (data.session && data.session.isActive && data.session.expiresAt) {
        const diff = Math.floor((new Date(data.session.expiresAt).getTime() - Date.now()) / 1000)
        setTimeLeft(diff > 0 ? diff : 0)
      } else {
        setTimeLeft(null)
      }
    } else {
      toast.error('Failed to load session data')
    }
    setLoading(false)
  }, [sectionId])

  React.useEffect(() => {
    fetchData()
  }, [fetchData])

  // Polling every 10 seconds if a live session is running
  React.useEffect(() => {
    if (!session || !session.isActive || isHistory) return

    const interval = setInterval(() => {
      fetchData()
    }, 10000)

    return () => clearInterval(interval)
  }, [session, isHistory, fetchData])

  // Timer 1 second countdown
  React.useEffect(() => {
    if (timeLeft === null || timeLeft <= 0 || !session?.isActive || isHistory) return
    const interval = setInterval(() => {
      setTimeLeft(prev => {
        if (prev === null) return null
        if (prev <= 1) {
          fetchData()
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [timeLeft, session, isHistory, fetchData])

  // Helper to format remaining seconds into mm:ss or hh:mm:ss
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
      fetchData()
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
      fetchData()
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
      // Update state locally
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

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-muted-foreground text-sm">
        Loading session details...
      </div>
    )
  }

  // Render inactive configuration state
  if (!session) {
    return (
      <div className="max-w-xl mx-auto space-y-6 py-4">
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
                  <input 
                    type="radio" 
                    name="mode" 
                    className="mt-1" 
                    checked={mode === 'ROLL_CALL_AND_QUIZ'}
                    onChange={() => setMode('ROLL_CALL_AND_QUIZ')}
                  />
                  <div>
                    <span className="font-semibold text-sm block">Roll Call + Quiz Participation (Recommended)</span>
                    <span className="text-xs text-muted-foreground">Manual check-in at start + auto check during quizzes. Flags students who skip roll call but take the quiz.</span>
                  </div>
                </label>
                <label className="flex items-start gap-3 p-3 rounded-lg border hover:bg-muted/50 cursor-pointer transition-all">
                  <input 
                    type="radio" 
                    name="mode" 
                    className="mt-1" 
                    checked={mode === 'ROLL_CALL_ONLY'}
                    onChange={() => setMode('ROLL_CALL_ONLY')}
                  />
                  <div>
                    <span className="font-semibold text-sm block">Roll Call Only</span>
                    <span className="text-xs text-muted-foreground">Best for lecture-only sessions. Manually mark present/absent students.</span>
                  </div>
                </label>
                <label className="flex items-start gap-3 p-3 rounded-lg border hover:bg-muted/50 cursor-pointer transition-all">
                  <input 
                    type="radio" 
                    name="mode" 
                    className="mt-1" 
                    checked={mode === 'QUIZ_ONLY'}
                    onChange={() => setMode('QUIZ_ONLY')}
                  />
                  <div>
                    <span className="font-semibold text-sm block">Quiz Only</span>
                    <span className="text-xs text-muted-foreground">Best for async activities or makeup classes. Answering any quiz marks students PRESENT.</span>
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
                    <label className="text-xs font-semibold mb-1 block text-muted-foreground">
                      Hours
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="24"
                      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
                      value={customHours}
                      onChange={(e) => setCustomHours(e.target.value)}
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold mb-1 block text-muted-foreground">
                      Minutes
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="59"
                      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
                      value={customMinutes}
                      onChange={(e) => setCustomMinutes(e.target.value)}
                      placeholder="45"
                    />
                  </div>
                </div>
              )}
            </div>

            <Button 
              className="w-full h-10" 
              onClick={handleStartSession} 
              disabled={isStarting}
            >
              <PlayIcon className="size-4 mr-2" /> 
              {isStarting ? 'Starting Session...' : 'Start Live Session'}
            </Button>
          </div>
        </div>
      </div>
    )
  }

  // Count metrics for summary
  const presentCount = attendances.filter(a => a.status === 'PRESENT').length
  const lateCount = attendances.filter(a => a.status === 'LATE').length
  const absentCount = attendances.filter(a => a.status === 'ABSENT').length
  const flaggedCount = attendances.filter(a => a.quizSubmit && !a.rollCall).length

  return (
    <div className="space-y-6">
      {/* Session Banner and Code display */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Banner with status and timer */}
        <div className="lg:col-span-2 rounded-2xl border bg-card p-6 flex flex-col justify-between shadow-sm relative overflow-hidden">
          <div className="absolute right-4 -top-8 opacity-5">
            <ClockIcon className="size-36" />
          </div>
          
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              {session.isActive ? (
                <span className="flex h-2.5 w-2.5 rounded-full bg-green-600 animate-pulse" />
              ) : (
                <span className="flex h-2.5 w-2.5 rounded-full bg-muted-foreground" />
              )}
              <span className="text-sm font-semibold tracking-wide uppercase text-muted-foreground">
                {session.isActive ? 'Live Session Active' : 'Attendance History (Closed)'}
              </span>
            </div>

            <div>
              <h2 className="text-2xl font-bold tracking-tight">{sectionName}</h2>
              <p className="text-muted-foreground text-sm">{courseTitle}</p>
            </div>

            <div className="flex flex-wrap gap-4 text-sm font-medium">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <LayersIcon className="size-4" /> 
                {session.attendanceMode === 'ROLL_CALL_AND_QUIZ' && 'Roll Call + Quiz'}
                {session.attendanceMode === 'ROLL_CALL_ONLY' && 'Roll Call Only'}
                {session.attendanceMode === 'QUIZ_ONLY' && 'Quiz Only'}
              </span>
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <CalendarIcon className="size-4" /> Started: {new Date(session.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </div>

          {session.isActive && timeLeft !== null && (
            <div className="mt-6 p-4 rounded-xl bg-primary/5 border border-primary/10 flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">Time Remaining:</span>
              <span className="text-3xl font-mono font-bold tracking-tight text-primary">
                {formatTimeLeft(timeLeft)}
              </span>
            </div>
          )}
        </div>

        {/* Huge code display card */}
        <div className="rounded-2xl border bg-gradient-to-br from-primary/10 to-primary/5 p-6 flex flex-col justify-center items-center text-center shadow-md relative overflow-hidden">
          <div className="absolute inset-0 bg-grid-white/10 [mask-image:linear-gradient(0deg,white,rgba(255,255,255,0.6))]" />
          <span className="text-xs uppercase font-bold tracking-widest text-primary/80 mb-2 z-10">Verification Code</span>
          <div className="text-5xl font-extrabold tracking-widest text-primary font-mono my-2 select-all z-10">
            {session.code.split('').join(' ')}
          </div>
          <span className="text-xs text-muted-foreground max-w-[200px] mt-2 z-10">
            Students must be enrolled in this section to view or submit during this session.
          </span>
        </div>
      </div>

      {/* Control bar */}
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <div className="flex gap-2">
          {session.isActive && (
            <Button 
              variant="destructive" 
              size="sm" 
              onClick={() => setConfirmEndOpen(true)}
              disabled={isEnding}
            >
              <StopCircleIcon className="size-4 mr-2" /> 
              {isEnding ? 'Ending...' : 'End Session'}
            </Button>
          )}
          {!session.isActive && (
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => {
                setLoading(true)
                fetchData()
              }}
            >
              Refresh Statistics
            </Button>
          )}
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
        <div className="flex flex-col space-y-1.5 p-6 border-b">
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
        </div>
        <div className="p-0 overflow-x-auto">
          {attendances.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground text-sm">
              No students enrolled in this section's roster.
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-muted/40">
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
                {attendances.map((a) => {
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
                      
                      {/* Roll Call Checkbox */}
                      {session.attendanceMode !== 'QUIZ_ONLY' && (
                        <td className="px-6 py-3.5 text-center">
                          <input
                            type="checkbox"
                            className="size-4 rounded accent-primary disabled:opacity-50 cursor-pointer"
                            checked={a.rollCall}
                            disabled={!session.isActive || isHistory || isUpdating}
                            onChange={() => handleToggleRollCall(a.userId, a.rollCall)}
                          />
                        </td>
                      )}

                      {/* Quiz indicator */}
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

                      {/* Final Status dropdown */}
                      <td className="px-6 py-3.5 text-center">
                        <div className="flex items-center justify-center">
                          <select
                            className={`h-8 w-28 rounded-md border bg-transparent px-2 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-ring disabled:opacity-50 ${
                              a.status === 'PRESENT' ? 'border-green-300 text-green-700 bg-green-50/10' :
                              a.status === 'LATE' ? 'border-amber-300 text-amber-700 bg-amber-50/10' :
                              'border-red-300 text-red-700 bg-red-50/10'
                            }`}
                            value={a.status}
                            disabled={!session.isActive || isHistory || isUpdating}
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
      {/* Verification dialog for ending session */}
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
