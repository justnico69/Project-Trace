import React, { useState } from 'react'
import { Button } from '@/components/ui/button'
import { ArrowLeftIcon, LayersIcon, ClockIcon, PlayIcon } from 'lucide-react'
import { AttendanceMode } from '../hooks/useAttendanceSession'
import { SessionAgendaBuilder, AgendaBlock } from './SessionAgendaBuilder'
import { getAgendaTemplatesAction, saveAgendaTemplateAction } from '@/app/actions/agenda'
import { toast } from 'sonner'
import { SaveIcon, DownloadIcon } from 'lucide-react'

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

  const [templates, setTemplates] = React.useState<any[]>([])
  const [isSavingTemplate, setIsSavingTemplate] = React.useState(false)

  React.useEffect(() => {
    if (showStartForm) {
      getAgendaTemplatesAction({}).then(res => {
        if (res.success) {
          setTemplates(res.data as any[])
        }
      })
    }
  }, [showStartForm])

  const handleLoadTemplate = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const tmplId = e.target.value
    if (!tmplId) return
    const tmpl = templates.find(t => t.id === tmplId)
    if (tmpl) {
      setAgendaBlocks(tmpl.agenda)
      const total = tmpl.agenda.reduce((acc: number, b: any) => acc + b.duration, 0)
      if (total > 0) {
        // adjust duration to match template
        if (total === 30 || total === 60 || total === 120 || total === 180) {
          setDuration(total.toString())
        } else {
          setDuration('custom')
          setCustomHours(Math.floor(total / 60).toString())
          setCustomMinutes((total % 60).toString())
        }
      }
    }
  }

  const handleSaveAsTemplate = async () => {
    if (!sessionTitle) {
      toast.error('Please enter a session title to use as the template name.')
      return
    }
    setIsSavingTemplate(true)
    const res = await saveAgendaTemplateAction({
      title: sessionTitle + ' Template',
      description: sessionNotes,
      agenda: agendaBlocks
    })
    setIsSavingTemplate(false)
    if (res.success) {
      toast.success('Saved as template!')
      setTemplates([res.data as any, ...templates])
    } else {
      toast.error('Failed to save template')
    }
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
            <label className="text-xs font-semibold mb-2 block flex items-center gap-1.5 text-foreground">
              <LayersIcon className="size-4 text-emerald-600 dark:text-emerald-400" /> Attendance Mode
            </label>
            <div className="grid grid-cols-1 gap-1.5">
              <label className={`flex items-start gap-3 p-2.5 rounded-lg cursor-pointer transition-all ${mode === 'ROLL_CALL_AND_QUIZ' ? 'bg-muted/60' : 'hover:bg-muted/40'}`}>
                <input
                  type="radio"
                  name="mode"
                  className="mt-1 accent-emerald-600"
                  checked={mode === 'ROLL_CALL_AND_QUIZ'}
                  onChange={() => setMode('ROLL_CALL_AND_QUIZ')}
                />
                <div>
                  <span className="font-semibold text-xs text-foreground block">
                    Roll Call + Quiz Participation (Recommended)
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    Manual check-in at start + auto check during quizzes.
                  </span>
                </div>
              </label>
              <label className={`flex items-start gap-3 p-2.5 rounded-lg cursor-pointer transition-all ${mode === 'ROLL_CALL_ONLY' ? 'bg-muted/60' : 'hover:bg-muted/40'}`}>
                <input
                  type="radio"
                  name="mode"
                  className="mt-1 accent-emerald-600"
                  checked={mode === 'ROLL_CALL_ONLY'}
                  onChange={() => setMode('ROLL_CALL_ONLY')}
                />
                <div>
                  <span className="font-semibold text-xs text-foreground block">Roll Call Only</span>
                  <span className="text-[11px] text-muted-foreground">Best for lecture-only sessions.</span>
                </div>
              </label>
              <label className={`flex items-start gap-3 p-2.5 rounded-lg cursor-pointer transition-all ${mode === 'QUIZ_ONLY' ? 'bg-muted/60' : 'hover:bg-muted/40'}`}>
                <input
                  type="radio"
                  name="mode"
                  className="mt-1 accent-emerald-600"
                  checked={mode === 'QUIZ_ONLY'}
                  onChange={() => setMode('QUIZ_ONLY')}
                />
                <div>
                  <span className="font-semibold text-xs text-foreground block">Quiz Only</span>
                  <span className="text-[11px] text-muted-foreground">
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
      <div className="rounded-lg border bg-card text-card-foreground shadow-sm flex flex-col">
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center gap-2">
            <DownloadIcon className="size-4 text-muted-foreground" />
            <select
              className="h-8 rounded-md border border-input bg-transparent px-2 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
              onChange={handleLoadTemplate}
              defaultValue=""
            >
              <option value="" disabled>Load from Template...</option>
              {templates.map(t => (
                <option key={t.id} value={t.id}>{t.title}</option>
              ))}
            </select>
          </div>
          <Button variant="outline" size="sm" onClick={handleSaveAsTemplate} disabled={isSavingTemplate}>
            <SaveIcon className="size-4 mr-2" />
            {isSavingTemplate ? 'Saving...' : 'Save as Template'}
          </Button>
        </div>
        <SessionAgendaBuilder
          agendaBlocks={agendaBlocks}
          setAgendaBlocks={setAgendaBlocks}
          sessionTotalMins={sessionTotalMins}
        />
      </div>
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
