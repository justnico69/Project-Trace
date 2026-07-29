import React, { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { PlusIcon, TrashIcon, ListTodoIcon, GripVerticalIcon } from 'lucide-react'
import { AgendaMobileBlockEditor } from './AgendaMobileBlockEditor'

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
  sessionTotalMins: rawTotalMins,
}: SessionAgendaBuilderProps) {
  // Ensure we have a valid total min > 0
  const sessionTotalMins = Math.max(30, rawTotalMins)

  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const [dragState, setDragState] = useState<{ index: number; startX: number; initialDur1: number; initialDur2: number } | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  // Auto-initialize or adjust contiguous blocks if total duration changes
  useEffect(() => {
    if (agendaBlocks.length === 0) {
      setAgendaBlocks([
        {
          id: crypto.randomUUID(),
          title: 'Main Session',
          duration: sessionTotalMins,
          notes: '',
        },
      ])
      setSelectedIndex(0)
    } else {
      const currentSum = agendaBlocks.reduce((sum, b) => sum + b.duration, 0)
      const diff = sessionTotalMins - currentSum
      if (diff !== 0) {
        const newBlocks = [...agendaBlocks]
        const last = newBlocks[newBlocks.length - 1]
        const newDur = last.duration + diff
        if (newDur >= 10) {
          newBlocks[newBlocks.length - 1] = { ...last, duration: newDur }
          setAgendaBlocks(newBlocks)
        } else {
          // If the difference is too large (e.g. they shrank it massively), reset to 1 block
          setAgendaBlocks([
            {
              id: crypto.randomUUID(),
              title: 'Main Session',
              duration: sessionTotalMins,
              notes: '',
            },
          ])
          setSelectedIndex(0)
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionTotalMins])

  // Handle Dragging
  useEffect(() => {
    if (!dragState || !containerRef.current) return

    const handlePointerMove = (e: PointerEvent) => {
      const containerWidth = containerRef.current!.getBoundingClientRect().width
      const deltaX = e.clientX - dragState.startX
      const deltaMins = Math.round((deltaX / containerWidth) * sessionTotalMins)

      let newDur1 = dragState.initialDur1 + deltaMins
      let newDur2 = dragState.initialDur2 - deltaMins

      // Enforce minimum 10 minute boundaries
      if (newDur1 < 10) {
        newDur2 -= 10 - newDur1
        newDur1 = 10
      }
      if (newDur2 < 10) {
        newDur1 -= 10 - newDur2
        newDur2 = 10
      }

      setAgendaBlocks((prev) => {
        const copy = [...prev]
        copy[dragState.index] = { ...copy[dragState.index], duration: newDur1 }
        copy[dragState.index + 1] = { ...copy[dragState.index + 1], duration: newDur2 }
        return copy
      })
    }

    const handlePointerUp = () => {
      setDragState(null)
      document.body.style.cursor = 'default'
      document.body.style.userSelect = 'auto'
    }

    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', handlePointerUp)
    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', handlePointerUp)
    }
  }, [dragState, sessionTotalMins, setAgendaBlocks])

  const handlePointerDown = (e: React.PointerEvent, index: number) => {
    e.preventDefault()
    e.stopPropagation()
    setDragState({
      index,
      startX: e.clientX,
      initialDur1: agendaBlocks[index].duration,
      initialDur2: agendaBlocks[index + 1].duration,
    })
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
  }

  const handleAddBlock = () => {
    const idx = selectedIndex !== null ? selectedIndex : agendaBlocks.length - 1
    const block = agendaBlocks[idx]

    // Need at least 20 mins to split into two 10-min blocks
    if (block.duration < 20) return

    // Create a new block taking up to 30 mins from the selected block
    const newBlockDur = Math.min(30, block.duration - 10)
    const remainingDur = block.duration - newBlockDur

    const newBlocks = [...agendaBlocks]
    newBlocks[idx] = { ...block, duration: newBlockDur }
    newBlocks.splice(idx + 1, 0, {
      id: crypto.randomUUID(),
      title: 'New Timeblock',
      duration: remainingDur,
      notes: '',
    })

    setAgendaBlocks(newBlocks)
    setSelectedIndex(idx + 1)
  }

  const handleDeleteBlock = (idx: number) => {
    if (agendaBlocks.length <= 1) return // Cannot delete the only block
    const blockToDel = agendaBlocks[idx]
    const newBlocks = [...agendaBlocks]
    
    // Absorb duration into the adjacent block (prefer left, otherwise right)
    const targetIdx = idx > 0 ? idx - 1 : idx + 1
    newBlocks[targetIdx] = { ...newBlocks[targetIdx], duration: newBlocks[targetIdx].duration + blockToDel.duration }
    
    newBlocks.splice(idx, 1)
    setAgendaBlocks(newBlocks)
    setSelectedIndex(targetIdx > idx ? targetIdx - 1 : targetIdx)
  }

  const updateSelected = (field: keyof AgendaBlock, value: string | number) => {
    if (selectedIndex === null) return
    setAgendaBlocks((prev) => {
      const copy = [...prev]
      copy[selectedIndex] = { ...copy[selectedIndex], [field]: value }
      return copy
    })
  }

  const selectedBlock = selectedIndex !== null && selectedIndex < agendaBlocks.length ? agendaBlocks[selectedIndex] : null

  return (
    <>
      {/* Mobile Input Stepper Editor (< md screens) */}
      <div className="block md:hidden">
        <AgendaMobileBlockEditor
          agendaBlocks={agendaBlocks}
          setAgendaBlocks={setAgendaBlocks}
          sessionTotalMins={sessionTotalMins}
          selectedIndex={selectedIndex}
          setSelectedIndex={setSelectedIndex}
          handleAddBlock={handleAddBlock}
          handleDeleteBlock={handleDeleteBlock}
        />
      </div>

      {/* Desktop Drag & Drop Builder (>= md screens) */}
      <div className="hidden md:flex rounded-lg border bg-card text-card-foreground shadow-sm flex-col h-full">
        <div className="flex items-center justify-between p-6 border-b">
          <div>
            <h4 className="text-lg font-semibold leading-none tracking-tight flex items-center gap-2">
              <ListTodoIcon className="size-5 text-primary" /> Interactive Timeline Builder
            </h4>
            <p className="text-xs text-muted-foreground mt-1">
              Drag the dividers to adjust block times. Click a block to edit its details.
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={handleAddBlock} disabled={agendaBlocks.some(b => b.duration < 20)}>
            <PlusIcon className="size-4 mr-1.5" /> Split Block
          </Button>
        </div>

        <div className="p-6 flex-1 flex flex-col">
          {/* The Horizontal Timeline Track */}
          <div className="relative w-full h-14 bg-muted rounded-lg border flex overflow-hidden shadow-inner" ref={containerRef}>
            {agendaBlocks.map((b, i) => (
              <div
                key={b.id}
                onClick={() => setSelectedIndex(i)}
                style={{ width: `${(b.duration / sessionTotalMins) * 100}%` }}
                className={`h-full border-r last:border-r-0 relative group transition-colors cursor-pointer flex items-center justify-center ${
                  selectedIndex === i ? 'bg-primary/20 hover:bg-primary/30' : 'bg-background hover:bg-accent/50'
                }`}
              >
                <div className="text-xs font-semibold px-2 truncate pointer-events-none flex flex-col items-center">
                  <span className="truncate w-full text-center">{b.title}</span>
                  <span className="text-[10px] opacity-70">{b.duration}m</span>
                </div>

                {/* Draggable Splitter Handle (Except for the last block) */}
                {i < agendaBlocks.length - 1 && (
                  <div
                    className="absolute right-0 top-0 bottom-0 w-4 translate-x-1/2 flex items-center justify-center cursor-col-resize z-10 group-hover:bg-primary/10 hover:!bg-primary/30 transition-colors"
                    onPointerDown={(e) => handlePointerDown(e, i)}
                  >
                    <div className="h-6 w-1 bg-border rounded-full" />
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Selected Block Editor */}
          {selectedBlock && (
            <div className="mt-6 p-5 border rounded-xl bg-card shadow-sm flex-1 flex flex-col space-y-4 relative overflow-hidden">
              {/* Accent border top */}
              <div className="absolute top-0 left-0 right-0 h-1 bg-primary/50" />
              
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm flex items-center gap-2">
                  <div className="size-2 rounded-full bg-primary" />
                  Editing Block {selectedIndex! + 1} ({selectedBlock.duration} mins)
                </span>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => handleDeleteBlock(selectedIndex!)} 
                  className="text-destructive h-8 hover:bg-destructive/10 hover:text-destructive"
                  disabled={agendaBlocks.length <= 1}
                >
                  <TrashIcon className="size-4 mr-1.5" /> Merge / Delete
                </Button>
              </div>

              <div className="space-y-4 flex-1">
                <div>
                  <label className="text-xs font-semibold mb-1.5 block text-muted-foreground">Block Title</label>
                  <input
                    type="text"
                    value={selectedBlock.title}
                    onChange={(e) => updateSelected('title', e.target.value)}
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
                  />
                </div>
                <div className="flex-1 flex flex-col">
                  <label className="text-xs font-semibold mb-1.5 block text-muted-foreground">Block Notes & Script</label>
                  <textarea
                    value={selectedBlock.notes}
                    onChange={(e) => updateSelected('notes', e.target.value)}
                    className="flex flex-1 min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm resize-none focus:outline-none focus:ring-1 focus:ring-ring"
                    placeholder="What will you cover during this timeblock?"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
