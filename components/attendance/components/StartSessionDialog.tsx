import React, { useState } from 'react'
import { Button } from '@/components/ui/button'
import { ArrowLeftIcon, LayersIcon, ClockIcon, PlayIcon } from 'lucide-react'
import { AttendanceMode } from '../hooks/useAttendanceSession'
import { SessionAgendaBuilder, AgendaBlock } from './SessionAgendaBuilder'

interface StartSessionDialogProps {
  showStartForm: boolean
  onBack: () => void
  mode: AttendanceMode
  setMode: (m: AttendanceMode) => void
  duration: string
  setDuration: (d: string) => void
  customHours: string
  setCustomHours: (h: string) => void
  customMinutes: string
  setCustomMinutes: (m: string) => void
  onStart: (agendaBlocks: AgendaBlock[], title: string, notes: string) => void
  isStarting: boolean
}

export function StartSessionDialog({
  showStartForm,
  onBack,
  mode,
  setMode,
  duration,
  setDuration,
  customHours,
  setCustomHours,
  customMinutes,
  setCustomMinutes,
  onStart,
  isStarting,
}: StartSessionDialogProps) {
  const [agendaBlocks, setAgendaBlocks] = useState<AgendaBlock[]>([])
  const [sessionTitle, setSessionTitle] = useState('')
  const [sessionNotes, setSessionNotes] = useState('')

  // Calculate total session minutes
  let sessionTotalMins = 0
  if (duration === 'custom') {
    sessionTotalMins = (parseInt(customHours) || 0) * 60 + (parseInt(customMinutes) || 0)
  } else {
    sessionTotalMins = parseInt(duration) || 0
  }

  if (!showStartForm) return null

  return (
    <div className="w-full space-y-6 py-4">
      <Button variant="ghost" size="sm" onClick={onBack} className="mb-2">
        <ArrowLeftIcon className="size-4 mr-1.5" /> Back to History
      </Button>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Card 1: Core Session Configuration */}
        <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
        <div className="flex flex-col space-y-1.5 p-6 border-b">
          <h3 className="text-xl font-semibold leading-none tracking-tight">Configure Live Session</h3>
          <p className="text-sm text-muted-foreground">
            Start a live timer and select how to track student attendance today.
          </p>
        </div>
        <div className="p-6 space-y-5">
          <div className="space-y-3">
            <div>
              <label className="text-xs font-semibold mb-1 block text-foreground">Session Title <span className="text-destructive">*</span></label>
              <input
                type="text"
                placeholder="e.g. Midterm Review Exam"
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
                value={sessionTitle}
                onChange={e => setSessionTitle(e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs font-semibold mb-1 block text-muted-foreground">Session Description (Optional)</label>
              <textarea
                placeholder="General notes for the whole session..."
                className="flex min-h-[60px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm resize-none focus:outline-none focus:ring-1 focus:ring-ring"
                value={sessionNotes}
                onChange={e => setSessionNotes(e.target.value)}
              />
            </div>
          </div>
          
          <hr />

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
                  <span className="font-semibold text-sm block">
                    Roll Call + Quiz Participation (Recommended)
                  </span>
                  <span className="text-xs text-muted-foreground">
                    Manual check-in at start + auto check during quizzes.
                  </span>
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
                  <span className="text-xs text-muted-foreground">Best for lecture-only sessions.</span>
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
                  <span className="text-xs text-muted-foreground">
                    Answering any quiz marks students PRESENT.
                  </span>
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
              <option value="180">3 Hours</option>
              <option value="custom">Custom</option>
            </select>

            {duration === 'custom' && (
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold mb-1 block text-muted-foreground">Hours</label>
                  <input
                    type="number"
                    min="0"
                    max="5"
                    className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
                    value={customHours}
                    onChange={(e) => {
                      const val = parseInt(e.target.value)
                      if (!isNaN(val) && val > 5) setCustomHours('5')
                      else setCustomHours(e.target.value)
                    }}
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold mb-1 block text-muted-foreground">Minutes</label>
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
        </div>
      </div>

      {/* Card 2: Separated Session Agenda Builder */}
      <SessionAgendaBuilder
        agendaBlocks={agendaBlocks}
        setAgendaBlocks={setAgendaBlocks}
        sessionTotalMins={sessionTotalMins}
      />
      </div>

      {/* Action Button */}
      <Button
        className="w-full h-11 text-base font-semibold shadow"
        onClick={() => onStart(agendaBlocks, sessionTitle, sessionNotes)}
        disabled={isStarting || !sessionTitle.trim()}
      >
        <PlayIcon className="size-5 mr-2" />
        {isStarting ? 'Starting Session...' : 'Start Live Session'}
      </Button>
    </div>
  )
}
