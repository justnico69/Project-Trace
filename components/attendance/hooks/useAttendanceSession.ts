import React from 'react'
import {
  getSessionDataAction,
  startClassSessionAction,
  endClassSessionAction,
  updateRollCallAction,
  updateAttendanceStatusAction
} from '@/app/actions/instructor'
import { toast } from 'sonner'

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
  agenda?: any
  endedAt?: string | null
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

export type AttendanceMode = 'ROLL_CALL_AND_QUIZ' | 'ROLL_CALL_ONLY' | 'QUIZ_ONLY'
export type ViewMode = 'history' | 'live' | 'detail'

export function useAttendanceSession(sectionId: string, sectionName: string, fetchHistoryData: () => Promise<void>) {
  const [viewMode, setViewMode] = React.useState<ViewMode>('history')
  const [session, setSession] = React.useState<ClassSession | null>(null)
  const [attendances, setAttendances] = React.useState<Attendance[]>([])
  const [isHistory, setIsHistory] = React.useState<boolean>(false)
  const [loading, setLoading] = React.useState<boolean>(true)
  
  // Form states
  const [showStartForm, setShowStartForm] = React.useState(false)
  const [mode, setMode] = React.useState<AttendanceMode>('ROLL_CALL_AND_QUIZ')
  const [period, setPeriod] = React.useState<'MIDTERM'|'FINAL'>('MIDTERM')
  const [duration, setDuration] = React.useState<string>('30')
  const [customHours, setCustomHours] = React.useState<string>('0')
  const [customMinutes, setCustomMinutes] = React.useState<string>('45')
  
  // Action pending states
  const [isStarting, setIsStarting] = React.useState(false)
  const [isEnding, setIsEnding] = React.useState(false)
  const [updatingId, setUpdatingId] = React.useState<string | null>(null)
  const [confirmEndOpen, setConfirmEndOpen] = React.useState(false)
  
  // Timer state
  const [timeLeft, setTimeLeft] = React.useState<number | null>(null)

  // Initial fetch: check for active session
  const fetchInitialData = React.useCallback(async () => {
    setLoading(true)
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
    
    await fetchHistoryData()
    setViewMode('history')
    setLoading(false)
  }, [sectionId, fetchHistoryData])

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
        setSession(null)
        setViewMode('history')
        fetchHistoryData()
      }
    }
  }, [sectionId, fetchHistoryData])

  // Fetch a specific session for detail view
  const fetchSessionDetail = React.useCallback(async (sessionId: string) => {
    setLoading(true)
    const res = await getSessionDataAction({ sectionId, sessionId })
    if (res.success && res.data) {
      const data = res.data as { session: ClassSession | null; attendances: Attendance[]; isHistory: boolean }
      setSession(data.session)
      setAttendances(data.attendances)
      setIsHistory(data.isHistory)
      setViewMode(data.session?.isActive ? 'live' : 'detail')
    }
    setLoading(false)
  }, [sectionId])

  const handleBackToHistory = React.useCallback(() => {
    setViewMode('history')
    setSession(null)
    fetchHistoryData()
  }, [fetchHistoryData])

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

  // Countdown 1s timer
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

  async function handleStartSession(agendaBlocks: any[] = [], title: string = '', description: string = '') {
    setIsStarting(true)
    let durVal: number | null = null
    if (duration === 'custom') {
      const hrs = parseInt(customHours) || 0
      const mins = parseInt(customMinutes) || 0
      durVal = (hrs * 60) + mins
      if (durVal <= 0) durVal = 30
      if (durVal > 300) durVal = 300 // Max 5 hours
    } else {
      durVal = parseInt(duration)
    }

    const res = await startClassSessionAction({
      sectionId,
      title: title.trim(),
      description: description.trim() || undefined,
      duration: durVal,
      attendanceMode: mode,
      period: period,
      agenda: agendaBlocks.length > 0 ? agendaBlocks : undefined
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
      setConfirmEndOpen(false)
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

  return {
    viewMode,
    setViewMode,
    session,
    attendances,
    isHistory,
    loading,
    showStartForm,
    setShowStartForm,
    mode,
    setMode,
    period,
    setPeriod,
    duration,
    setDuration,
    customHours,
    setCustomHours,
    customMinutes,
    setCustomMinutes,
    isStarting,
    isEnding,
    confirmEndOpen,
    setConfirmEndOpen,
    updatingId,
    timeLeft,
    fetchSessionDetail,
    handleStartSession,
    handleEndSession,
    handleToggleRollCall,
    handleChangeStatus,
    handleExportCsv,
    handleBackToHistory
  }
}
