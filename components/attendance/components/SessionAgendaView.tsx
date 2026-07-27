import React, { useMemo, useState, useEffect } from 'react'
import { ClockIcon, ListTodoIcon, PlayIcon } from 'lucide-react'

interface SessionAgendaViewProps {
  agenda: any
  startedAt?: Date | string
}

function formatMinsToHHMM(mins: number): string {
  const hrs = Math.floor(mins / 60)
  const m = mins % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(hrs)}:${pad(m)}`
}

export function SessionAgendaView({ agenda, startedAt }: SessionAgendaViewProps) {
  const [elapsedMins, setElapsedMins] = useState(0)

  useEffect(() => {
    if (!startedAt) return
    const updateElapsed = () => {
      const ms = Date.now() - new Date(startedAt).getTime()
      setElapsedMins(Math.max(0, Math.floor(ms / 60000)))
    }
    updateElapsed()
    const interval = setInterval(updateElapsed, 10000)
    return () => clearInterval(interval)
  }, [startedAt])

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
        startMins: start,
        endMins: end,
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
          {timelineBlocks.map((block: any, index: number) => {
            const isPast = startedAt ? elapsedMins >= block.endMins : false
            const isActive = startedAt ? (elapsedMins >= block.startMins && elapsedMins < block.endMins) : false

            return (
              <div key={block.id || index} className={`relative group transition-opacity duration-500 ${isPast ? 'opacity-60' : 'opacity-100'}`}>
                <div className={`absolute -left-4 top-2.5 size-2.5 rounded-full ring-4 ring-background transition-all duration-500 z-10 ${
                  isActive ? 'bg-green-500 scale-125 animate-pulse ring-green-500/20' : 
                  isPast ? 'bg-muted-foreground' : 'bg-primary/40'
                }`} />

                <div className={`flex flex-col gap-2 p-4 rounded-xl border transition-colors duration-500 ${
                  isActive ? 'bg-green-500/10 border-green-500/30 shadow-sm' : 
                  isPast ? 'bg-muted/10 border-border/50' : 'bg-muted/20 hover:bg-muted/40'
                }`}>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <span className={`font-mono text-xs font-bold px-2 py-0.5 rounded border ${
                        isActive ? 'bg-green-500/20 text-green-700 border-green-500/30' : 
                        isPast ? 'bg-muted text-muted-foreground border-transparent' : 'bg-primary/10 text-primary border-primary/20'
                      }`}>
                        {block.startTimeFormatted} — {block.endTimeFormatted}
                      </span>
                      <span className="font-semibold text-sm flex items-center gap-2">
                        {index + 1}. {block.title}
                        {isActive && <span className="text-[10px] uppercase font-bold text-green-600 bg-green-100 px-1.5 py-0.5 rounded-full flex items-center gap-1"><PlayIcon className="size-2.5 fill-current" /> NOW</span>}
                      </span>
                    </div>
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                      <ClockIcon className="size-3.5" /> {block.duration} mins
                    </span>
                  </div>
                  {block.notes && (
                    <p className={`text-xs p-3 rounded-lg border whitespace-pre-wrap ${
                      isActive ? 'bg-background text-foreground' : 'bg-background/50 text-muted-foreground'
                    }`}>
                      {block.notes}
                    </p>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
