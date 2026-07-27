import React, { useMemo } from 'react'
import { ClockIcon, ListTodoIcon } from 'lucide-react'

interface SessionAgendaViewProps {
  agenda: any
}

function formatMinsToHHMM(mins: number): string {
  const hrs = Math.floor(mins / 60)
  const m = mins % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(hrs)}:${pad(m)}`
}

export function SessionAgendaView({ agenda }: SessionAgendaViewProps) {
  const timelineBlocks = useMemo(() => {
    if (!agenda || !Array.isArray(agenda)) return []
    let currentStart = 0
    return agenda.map((block: any) => {
      const dur = block.duration || 0
      const start = currentStart
      const end = currentStart + dur
      currentStart = end
      return {
        ...block,
        startTimeFormatted: formatMinsToHHMM(start),
        endTimeFormatted: formatMinsToHHMM(end),
      }
    })
  }, [agenda])

  if (timelineBlocks.length === 0) return null

  return (
    <div className="rounded-xl border bg-card text-card-foreground shadow-sm overflow-hidden mb-6">
      <div className="flex flex-col space-y-1.5 p-6 border-b">
        <h3 className="font-semibold text-lg leading-none tracking-tight flex items-center gap-2">
          <ListTodoIcon className="size-5 text-primary" /> Session Agenda Timeline
        </h3>
      </div>
      <div className="p-6">
        <div className="relative pl-4 space-y-4 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-border">
          {timelineBlocks.map((block: any, index: number) => (
            <div key={block.id || index} className="relative group">
              <div className="absolute -left-4 top-2.5 size-2.5 rounded-full bg-primary ring-4 ring-background" />

              <div className="flex flex-col gap-2 p-4 rounded-xl border bg-muted/20 hover:bg-muted/40 transition-colors">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
                      {block.startTimeFormatted} — {block.endTimeFormatted}
                    </span>
                    <span className="font-semibold text-sm">
                      {index + 1}. {block.title}
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <ClockIcon className="size-3.5" /> {block.duration} mins
                  </span>
                </div>
                {block.notes && (
                  <p className="text-xs text-muted-foreground bg-background p-3 rounded-lg border whitespace-pre-wrap">
                    {block.notes}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
