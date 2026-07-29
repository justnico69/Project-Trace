import React from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PlusIcon, TrashIcon, MinusIcon, ListTodoIcon } from 'lucide-react'
import { AgendaBlock } from './SessionAgendaBuilder'

interface AgendaMobileBlockEditorProps {
  agendaBlocks: AgendaBlock[]
  setAgendaBlocks: React.Dispatch<React.SetStateAction<AgendaBlock[]>>
  sessionTotalMins: number
  selectedIndex: number | null
  setSelectedIndex: (idx: number | null) => void
  handleAddBlock: () => void
  handleDeleteBlock: (idx: number) => void
}

function formatMinsToHHMM(mins: number): string {
  const hrs = Math.floor(mins / 60)
  const m = mins % 60
  if (hrs === 0) return `${m}m`
  return `${hrs}h ${m}m`
}

export function AgendaMobileBlockEditor({
  agendaBlocks,
  setAgendaBlocks,
  sessionTotalMins,
  selectedIndex,
  setSelectedIndex,
  handleAddBlock,
  handleDeleteBlock,
}: AgendaMobileBlockEditorProps) {

  const updateBlock = (idx: number, field: keyof AgendaBlock, value: any) => {
    setAgendaBlocks((prev) => {
      const copy = [...prev]
      copy[idx] = { ...copy[idx], [field]: value }
      return copy
    })
  }

  const changeDuration = (idx: number, delta: number) => {
    if (agendaBlocks.length <= 1) {
      // Single block always spans full session
      return
    }

    const currentBlock = agendaBlocks[idx]
    const targetIdx = idx < agendaBlocks.length - 1 ? idx + 1 : idx - 1
    const adjacentBlock = agendaBlocks[targetIdx]

    let newDur1 = currentBlock.duration + delta
    let newDur2 = adjacentBlock.duration - delta

    if (newDur1 < 10 || newDur2 < 10) return

    setAgendaBlocks((prev) => {
      const copy = [...prev]
      copy[idx] = { ...copy[idx], duration: newDur1 }
      copy[targetIdx] = { ...copy[targetIdx], duration: newDur2 }
      return copy
    })
  }

  return (
    <div className="rounded-lg border bg-card text-card-foreground shadow-sm flex flex-col gap-4 p-4 sm:p-6">
      <div className="flex flex-col gap-1 border-b pb-3">
        <h4 className="text-base font-semibold leading-none tracking-tight flex items-center gap-2">
          <ListTodoIcon className="size-5 text-primary shrink-0" /> Timeline & Timeblocks
        </h4>
        <p className="text-xs text-muted-foreground">
          Use the steppers below to adjust duration for each timeblock.
        </p>
      </div>

      {/* Visual Timeline Bar (Read-only Preview) */}
      <div className="relative w-full h-10 bg-muted rounded-lg border flex overflow-hidden shadow-inner">
        {agendaBlocks.map((b, i) => (
          <div
            key={b.id}
            onClick={() => setSelectedIndex(i)}
            style={{ width: `${(b.duration / sessionTotalMins) * 100}%` }}
            className={`h-full border-r last:border-r-0 transition-colors cursor-pointer flex items-center justify-center ${
              selectedIndex === i ? 'bg-primary/30 border-primary' : 'bg-background hover:bg-accent/40'
            }`}
          >
            <span className="text-[10px] font-bold truncate px-1">{b.duration}m</span>
          </div>
        ))}
      </div>

      {/* Block List */}
      <div className="space-y-4 mt-2">
        {agendaBlocks.map((b, idx) => {
          const isSelected = selectedIndex === idx
          return (
            <div
              key={b.id}
              onClick={() => setSelectedIndex(idx)}
              className={`p-4 rounded-xl border transition-all ${
                isSelected
                  ? 'border-primary bg-primary/5 shadow-sm ring-1 ring-primary/30'
                  : 'bg-card hover:border-muted-foreground/30'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <span className="flex items-center justify-center size-5 rounded-full bg-primary/20 text-primary text-xs font-bold">
                    {idx + 1}
                  </span>
                  <span className="font-semibold text-sm truncate max-w-[150px]">{b.title || 'Untitled Block'}</span>
                </div>

                <div className="flex items-center gap-2">
                  {/* Duration Stepper */}
                  <div className="flex items-center border rounded-lg bg-background p-0.5 shadow-xs">
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      onClick={(e) => {
                        e.stopPropagation()
                        changeDuration(idx, -5)
                      }}
                      disabled={agendaBlocks.length <= 1 || b.duration <= 10}
                      title="Decrease duration by 5m"
                    >
                      <MinusIcon className="size-3" />
                    </Button>
                    <span className="text-xs font-mono font-bold px-2 text-center min-w-[55px]">
                      {formatMinsToHHMM(b.duration)}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      onClick={(e) => {
                        e.stopPropagation()
                        changeDuration(idx, 5)
                      }}
                      disabled={agendaBlocks.length <= 1}
                      title="Increase duration by 5m"
                    >
                      <PlusIcon className="size-3" />
                    </Button>
                  </div>

                  {agendaBlocks.length > 1 && (
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      className="text-destructive hover:bg-destructive/10"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleDeleteBlock(idx)
                      }}
                      title="Delete Block"
                    >
                      <TrashIcon className="size-3.5" />
                    </Button>
                  )}
                </div>
              </div>

              {isSelected && (
                <div className="space-y-3 pt-3 border-t">
                  <div>
                    <label className="text-xs font-semibold text-muted-foreground block mb-1">Block Title</label>
                    <Input
                      value={b.title}
                      onChange={(e) => updateBlock(idx, 'title', e.target.value)}
                      placeholder="Title"
                      className="h-9 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-muted-foreground block mb-1">Block Notes & Script</label>
                    <textarea
                      value={b.notes}
                      onChange={(e) => updateBlock(idx, 'notes', e.target.value)}
                      placeholder="Notes for this session timeblock..."
                      className="w-full h-20 p-2.5 text-sm rounded-md border border-input bg-background resize-none focus:outline-none focus:ring-1 focus:ring-ring"
                    />
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>

      <Button
        variant="outline"
        size="sm"
        className="w-full h-10 mt-2"
        onClick={handleAddBlock}
        disabled={agendaBlocks.some((b) => b.duration < 20)}
      >
        <PlusIcon className="size-4 mr-2" /> Split / Add Block
      </Button>
    </div>
  )
}
