import React from 'react'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  DragEndEvent
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { SortableLine } from '@/components/sortable-line'
import { Question } from '../../../activity-viewer'

interface ParsonsQuestionViewerProps {
  question: Question
  lines: { id: string, content: string }[] | undefined
  onDragEnd: (event: DragEndEvent) => void
}

export function ParsonsQuestionViewer({
  lines,
  onDragEnd
}: ParsonsQuestionViewerProps) {
  const sensors = useSensors(
    // PointerSensor handles desktop mouse and stylus input.
    // We use a small distance constraint here so mouse drags feel snappy.
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    // TouchSensor is critical for Android browsers that do not fully implement
    // the PointerEvents spec and instead emit TouchEvents. Without this sensor
    // those devices silently fall back to native browser scroll.
    // The delay + tolerance constraint tells the browser: "if the user holds
    // still for 200ms, this is a drag intent — not a scroll."
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 200,       // ms the user must hold before drag activates
        tolerance: 8,    // px of movement allowed during the delay window
      },
    }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  if (!lines) return null

  return (
    <div className="bg-muted/30 p-3 sm:p-4 rounded-xl border" data-parsons-area>
      <p className="text-xs sm:text-sm text-muted-foreground mb-3 sm:mb-4">
        Drag and drop the lines of code to form the correct sequence.{' '}
        <span className="inline sm:hidden text-[11px] text-muted-foreground/70">
          (Hold any line to drag it)
        </span>
      </p>
      <DndContext 
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={onDragEnd}
      >
        <SortableContext 
          items={lines.map(l => l.id)}
          strategy={verticalListSortingStrategy}
        >
          {lines.map(line => (
            <SortableLine key={line.id} id={line.id} content={line.content} />
          ))}
        </SortableContext>
      </DndContext>
    </div>
  )
}
