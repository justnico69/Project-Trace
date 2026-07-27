import React, { useState, useMemo } from 'react'
import { Button } from '@/components/ui/button'
import { PlusIcon, TrashIcon, ListTodoIcon, ClockIcon } from 'lucide-react'

export interface AgendaBlock {
  id: string
  title: string
  duration: number
  notes: string
}

interface SessionAgendaBuilderProps {
  agendaBlocks: AgendaBlock[]
  setAgendaBlocks: React.Dispatch<React.SetStateAction<AgendaBlock[]>>
  sessionTotalMins: number
}

function formatMinsToHHMM(mins: number): string {
  const hrs = Math.floor(mins / 60)
  const m = mins % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(hrs)}:${pad(m)}`
}

export function SessionAgendaBuilder({
  agendaBlocks,
  setAgendaBlocks,
  sessionTotalMins,
}: SessionAgendaBuilderProps) {
  const [blockTitle, setBlockTitle] = useState('')
  const [blockDuration, setBlockDuration] = useState('30')
  const [blockNotes, setBlockNotes] = useState('')

  // Calculate chronological timeline start & end bounds for each block
  const timelineBlocks = useMemo(() => {
    let currentStart = 0
    return agendaBlocks.map((block) => {
      const start = currentStart
      const end = currentStart + block.duration
      currentStart = end
      return {
        ...block,
        startMinutes: start,
        endMinutes: end,
        startTimeFormatted: formatMinsToHHMM(start),
        endTimeFormatted: formatMinsToHHMM(end),
      }
    })
  }, [agendaBlocks])

  const totalAgendaMinutes = useMemo(() => {
    return agendaBlocks.reduce((acc, curr) => acc + (curr.duration || 0), 0)
  }, [agendaBlocks])

  const handleAddBlock = () => {
    const titleTrimmed = blockTitle.trim()
    if (!titleTrimmed) return
    const durNum = Math.max(1, parseInt(blockDuration) || 1) // Clamp minimum duration to 1 min

    setAgendaBlocks((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        title: titleTrimmed,
        duration: durNum,
        notes: blockNotes.trim(),
      },
    ])
    setBlockTitle('')
    setBlockNotes('')
  }

  const handleRemoveBlock = (id: string) => {
    setAgendaBlocks((prev) => prev.filter((b) => b.id !== id))
  }

  const isOverBudget = sessionTotalMins > 0 && totalAgendaMinutes > sessionTotalMins

  return (
    <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
      <div className="flex items-center justify-between p-6 border-b">
        <div>
          <h4 className="text-lg font-semibold leading-none tracking-tight flex items-center gap-2">
            <ListTodoIcon className="size-5 text-primary" /> Session Agenda Timeblocks
          </h4>
          <p className="text-xs text-muted-foreground mt-1">
            Optional: Plan your session outline with chronological time boundaries and notes.
          </p>
        </div>
        <div
          className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${
            isOverBudget
              ? 'bg-destructive/10 text-destructive border-destructive/20'
              : 'bg-muted text-muted-foreground border-border'
          }`}
        >
          {totalAgendaMinutes} / {sessionTotalMins > 0 ? `${sessionTotalMins} mins` : 'Open'}
        </div>
      </div>

      <div className="p-6 space-y-6">
        {/* Timeline Visualization List */}
        {timelineBlocks.length > 0 && (
          <div className="relative pl-4 space-y-4 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-border">
            {timelineBlocks.map((block, index) => (
              <div key={block.id} className="relative group">
                {/* Timeline node icon */}
                <div className="absolute -left-4 top-2.5 size-2.5 rounded-full bg-primary ring-4 ring-background" />

                <div className="flex flex-col gap-2 p-3.5 rounded-xl border bg-muted/20 group-hover:bg-muted/40 transition-colors">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
                        {block.startTimeFormatted} — {block.endTimeFormatted}
                      </span>
                      <span className="font-semibold text-sm">
                        {index + 1}. {block.title}
                      </span>
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <ClockIcon className="size-3" /> {block.duration}m
                      </span>
                    </div>

                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Remove timeblock ${block.title}`}
                      className="size-7 text-muted-foreground hover:text-destructive opacity-80 group-hover:opacity-100 transition-opacity"
                      onClick={() => handleRemoveBlock(block.id)}
                    >
                      <TrashIcon className="size-4" />
                    </Button>
                  </div>

                  {block.notes && (
                    <p className="text-xs text-muted-foreground bg-background p-2.5 rounded-lg border whitespace-pre-wrap">
                      {block.notes}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Add Block Form */}
        <div className="space-y-3 p-4 rounded-xl border bg-muted/10">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
            Add New Timeblock
          </span>
          <div className="grid grid-cols-[1fr_100px] gap-2">
            <div>
              <label className="sr-only">Block Title</label>
              <input
                type="text"
                placeholder="Title (e.g. Introduction & Setup)"
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
                value={blockTitle}
                onChange={(e) => setBlockTitle(e.target.value)}
              />
            </div>
            <div>
              <label className="sr-only">Duration in Minutes</label>
              <div className="relative">
                <input
                  type="number"
                  min="1"
                  placeholder="30"
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring pr-8"
                  value={blockDuration}
                  onChange={(e) => setBlockDuration(e.target.value)}
                />
                <span className="absolute right-2.5 top-2 text-xs text-muted-foreground font-medium pointer-events-none">
                  m
                </span>
              </div>
            </div>
          </div>

          <div>
            <label className="sr-only">Notes or Script</label>
            <textarea
              placeholder="Script or notes for this block (Optional)"
              className="flex min-h-[60px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm resize-none focus:outline-none focus:ring-1 focus:ring-ring"
              value={blockNotes}
              onChange={(e) => setBlockNotes(e.target.value)}
            />
          </div>

          <Button
            variant="secondary"
            size="sm"
            className="w-full h-9 font-medium"
            onClick={handleAddBlock}
            disabled={!blockTitle.trim()}
          >
            <PlusIcon className="size-4 mr-1.5" /> Add Timeblock to Timeline
          </Button>
        </div>
      </div>
    </div>
  )
}
