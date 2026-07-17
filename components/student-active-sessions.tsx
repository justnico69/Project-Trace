'use client'

import * as React from 'react'
import { ClockIcon } from 'lucide-react'

export interface Course {
  id: string
  code: string
  title: string
}

export interface Section {
  id: string
  name: string
  course: Course
}

export interface ClassSession {
  id: string
  sectionId: string
  attendanceMode: string
  expiresAt: string | null
  section: Section
}

interface StudentActiveSessionsProps {
  initialSessions: ClassSession[]
}

export function StudentActiveSessions({ initialSessions }: StudentActiveSessionsProps) {
  const [mounted, setMounted] = React.useState(false)
  React.useEffect(() => setMounted(true), [])

  const [timers, setTimers] = React.useState<{ [key: string]: number | null }>(() => {
    const initialTimers: { [key: string]: number | null } = {}
    initialSessions.forEach(s => {
      if (s.expiresAt) {
        const diff = Math.floor((new Date(s.expiresAt).getTime() - Date.now()) / 1000)
        initialTimers[s.id] = diff > 0 ? diff : 0
      } else {
        initialTimers[s.id] = null
      }
    })
    return initialTimers
  })

  // Count down timers
  React.useEffect(() => {
    const hasTimers = Object.values(timers).some(t => t !== null && t > 0)
    if (!hasTimers) return

    const interval = setInterval(() => {
      setTimers(prev => {
        const updated = { ...prev }
        let changed = false
        
        Object.keys(updated).forEach(id => {
          const t = updated[id]
          if (t !== null && t > 0) {
            updated[id] = t - 1
            changed = true
          }
        })
        
        return changed ? updated : prev
      })
    }, 1000)

    return () => clearInterval(interval)
  }, [timers])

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

  // Filter out sessions whose timers have run down to 0
  const activeSessions = initialSessions.filter(s => {
    const timeLeft = timers[s.id]
    return timeLeft === undefined || timeLeft === null || timeLeft > 0
  })

  if (activeSessions.length === 0) return null

  return (
    <div className="space-y-3">
      {activeSessions.map(s => {
        const timeLeft = timers[s.id]
        
        return (
          <div 
            key={s.id} 
            className="rounded-xl border border-emerald-500/25 bg-gradient-to-r from-emerald-500/10 to-teal-500/5 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs relative overflow-hidden"
          >
            {/* Pulsing indicator */}
            <div className="flex items-center gap-3">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
              </span>
              
              <div>
                <h4 className="font-semibold text-emerald-800 text-base">
                  Live Class Session Active
                </h4>
                <p className="text-emerald-700/80 text-sm font-medium">
                  {s.section.course.title} — {s.section.name}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-sm font-medium text-emerald-800">
                {s.attendanceMode === 'QUIZ_ONLY' ? (
                  <span>Submit any quiz to record attendance</span>
                ) : (
                  <span>Complete quizzes to verify attendance</span>
                )}
              </div>
              
              {timeLeft !== null && timeLeft !== undefined && timeLeft > 0 && (
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-mono font-bold text-sm tracking-tight shadow-xs">
                  <ClockIcon className="size-4 animate-pulse" />
                  {mounted ? formatTimeLeft(timeLeft) : <span className="opacity-0">00:00</span>}
                </div>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
