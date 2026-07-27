import React from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  ClockIcon,
  LayersIcon,
  CalendarIcon,
  StopCircleIcon,
  FileDownIcon,
  AlertTriangleIcon,
  FlagIcon,
  CheckIcon,
  ArrowLeftIcon
} from 'lucide-react'
import { ClassSession, Attendance } from '../hooks/useAttendanceSession'
import { SessionAgendaView } from './SessionAgendaView'

interface AttendanceLiveViewProps {
  session: ClassSession
  attendances: Attendance[]
  sectionName: string
  courseTitle: string
  timeLeft: number | null
  isEnding: boolean
  updatingId: string | null
  onOpenConfirmEnd: () => void
  onExportCsv: () => void
  onToggleRollCall: (studentId: string, currentVal: boolean) => void
  onChangeStatus: (studentId: string, newStatus: 'PRESENT' | 'LATE' | 'ABSENT') => void
  onBackToHistory: () => void
}

export function AttendanceLiveView({
  session,
  attendances,
  sectionName,
  courseTitle,
  timeLeft,
  isEnding,
  updatingId,
  onOpenConfirmEnd,
  onExportCsv,
  onToggleRollCall,
  onChangeStatus,
  onBackToHistory
}: AttendanceLiveViewProps) {
  const [searchQuery, setSearchQuery] = React.useState('')

  const presentCount = attendances.filter(a => a.status === 'PRESENT').length
  const lateCount = attendances.filter(a => a.status === 'LATE').length
  const absentCount = attendances.filter(a => a.status === 'ABSENT').length
  const flaggedCount = attendances.filter(a => a.quizSubmit && !a.rollCall).length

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

  function formatModeLabel(modeStr: string) {
    if (modeStr === 'ROLL_CALL_AND_QUIZ') return 'Roll Call + Quiz'
    if (modeStr === 'ROLL_CALL_ONLY') return 'Roll Call Only'
    if (modeStr === 'QUIZ_ONLY') return 'Quiz Only'
    return modeStr
  }

  return (
    <div className="space-y-6">
      {/* Session Banner */}
      <div className="rounded-2xl border bg-card p-6 flex flex-col justify-between shadow-sm relative overflow-hidden">
        <div className="absolute right-4 -top-8 opacity-5">
          <ClockIcon className="size-36" />
        </div>
        
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            {session.isActive ? (
              <>
                <span className="flex h-2.5 w-2.5 rounded-full bg-green-600 animate-pulse" />
                <span className="text-sm font-semibold tracking-wide uppercase text-muted-foreground">
                  Live Session Active
                </span>
              </>
            ) : (
              <>
                <span className="flex h-2.5 w-2.5 rounded-full bg-muted-foreground/40" />
                <span className="text-sm font-semibold tracking-wide uppercase text-muted-foreground">
                  Session Details (Ended)
                </span>
              </>
            )}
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
            {session.endedAt && (
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <ClockIcon className="size-4" /> Ended: {new Date(session.endedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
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

      {/* Control bar */}
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={onBackToHistory}
          >
            <ArrowLeftIcon className="size-4 mr-2" /> 
            Back to History
          </Button>

          {session.isActive && (
            <Button 
              variant="destructive" 
              size="sm" 
              onClick={onOpenConfirmEnd}
              disabled={isEnding}
            >
              <StopCircleIcon className="size-4 mr-2" /> 
              {isEnding ? 'Ending...' : 'End Session'}
            </Button>
          )}
        </div>

        <Button 
          variant="outline" 
          size="sm" 
          onClick={onExportCsv}
          disabled={attendances.length === 0}
        >
          <FileDownIcon className="size-4 mr-2" /> Export CSV
        </Button>
      </div>

      {session.agenda && <SessionAgendaView agenda={session.agenda} startedAt={session.createdAt} />}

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
              No students enrolled in this section&apos;s roster.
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
                            className="size-4 rounded accent-primary disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                            checked={a.rollCall}
                            disabled={isUpdating || !session.isActive}
                            onChange={() => onToggleRollCall(a.userId, a.rollCall)}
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
                        <div className="flex flex-col items-center gap-1">
                          <select
                            className={`h-8 w-28 rounded-md border bg-transparent px-2 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-ring disabled:opacity-50 disabled:cursor-not-allowed ${
                              a.status === 'PRESENT' ? 'border-green-300 text-green-700 bg-green-50/10' :
                              a.status === 'LATE' ? 'border-amber-300 text-amber-700 bg-amber-50/10' :
                              'border-red-300 text-red-700 bg-red-50/10'
                            }`}
                            value={a.status}
                            disabled={isUpdating || !session.isActive}
                            onChange={(e) => onChangeStatus(a.userId, e.target.value as any)}
                          >
                            <option value="PRESENT" className="text-green-700 bg-background">PRESENT</option>
                            <option value="LATE" className="text-amber-700 bg-background">LATE</option>
                            <option value="ABSENT" className="text-red-700 bg-background">ABSENT</option>
                          </select>
                          {a.status === 'PRESENT' && session.attendanceMode === 'ROLL_CALL_AND_QUIZ' && !a.quizSubmit && (
                            <span className="text-[10px] flex items-center gap-1 text-amber-600 font-medium">
                              <AlertTriangleIcon className="size-3" /> Missing Quiz
                            </span>
                          )}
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
    </div>
  )
}
