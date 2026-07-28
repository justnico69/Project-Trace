import React from 'react'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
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
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  if (!lines) return null

  return (
    <div className="bg-muted/30 p-3 sm:p-4 rounded-xl border">
      <p className="text-xs sm:text-sm text-muted-foreground mb-3 sm:mb-4">Drag and drop the lines of code to form the correct sequence.</p>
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
