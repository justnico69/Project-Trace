import React from 'react'
import { Badge } from '@/components/ui/badge'
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import { CalendarIcon, LayersIcon, ClockIcon, ArrowLeftIcon } from 'lucide-react'
import { HistoryEntry } from '../hooks/useSessionHistory'

interface SessionHistoryTableProps {
  historyList: HistoryEntry[]
  currentPage: number
  totalPages: number
  onFetchPage: (page: number) => void
  onSelectSession: (sessionId: string) => void
}

export function SessionHistoryTable({
  historyList,
  currentPage,
  totalPages,
  onFetchPage,
  onSelectSession
}: SessionHistoryTableProps) {
  function formatDuration(mins: number) {
    if (mins <= 0) return '0 mins'
    const h = Math.floor(mins / 60)
    const m = mins % 60
    if (h === 0) return `${m} min${m === 1 ? '' : 's'}`
    if (m === 0) return `${h} hr${h === 1 ? '' : 's'}`
    return `${h} hr${h === 1 ? '' : 's'} ${m} min${m === 1 ? '' : 's'}`
  }

  function formatTime(dateStr: Date | string | null | undefined) {
    if (!dateStr) return ''
    return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  function formatModeLabel(modeStr: string) {
    if (modeStr === 'ROLL_CALL_AND_QUIZ') return 'Roll Call + Quiz'
    if (modeStr === 'ROLL_CALL_ONLY') return 'Roll Call Only'
    if (modeStr === 'QUIZ_ONLY') return 'Quiz Only'
    return modeStr
  }

  if (historyList.length === 0) {
    return (
      <div className="rounded-xl border bg-card p-12 text-center">
        <CalendarIcon className="size-12 mx-auto text-muted-foreground mb-4 opacity-20" />
        <h4 className="text-lg font-semibold">No Sessions Yet</h4>
        <p className="text-muted-foreground text-sm mt-1">Start your first class session to begin tracking attendance and hours.</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {historyList.map((entry) => (
        <button
          key={entry.id}
          onClick={() => onSelectSession(entry.id)}
          className="w-full text-left rounded-xl border border-border/40 bg-card p-3.5 hover:border-border/80 transition-all group shadow-2xs"
        >
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold">
                  {new Date(entry.createdAt).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                </span>
                <span className="text-sm text-muted-foreground font-medium">
                  {formatTime(entry.createdAt)}
                  {!entry.isActive && (entry.endedAt || entry.updatedAt) && (
                    <> – {formatTime(entry.endedAt || entry.updatedAt)}</>
                  )}
                </span>
                {entry.isActive ? (
                  <Badge className="bg-green-600 text-xs">Live</Badge>
                ) : (
                  <Badge variant="outline" className="text-xs text-muted-foreground bg-muted/40">Ended</Badge>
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

      {totalPages > 1 && (
        <div className="pt-4">
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious 
                  onClick={() => { if (currentPage > 1) onFetchPage(currentPage - 1) }}
                  className={currentPage <= 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                />
              </PaginationItem>
              <PaginationItem>
                <span className="text-sm font-medium px-4">Page {currentPage} of {totalPages}</span>
              </PaginationItem>
              <PaginationItem>
                <PaginationNext 
                  onClick={() => { if (currentPage < totalPages) onFetchPage(currentPage + 1) }}
                  className={currentPage >= totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      )}
    </div>
  )
}
