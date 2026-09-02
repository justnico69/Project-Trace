'use client'

import React from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVerticalIcon } from 'lucide-react'

interface SortableLineProps {
  id: string
  content: string
}

export function SortableLine({ id, content }: SortableLineProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : 1,
    position: 'relative' as const,
    // touch-action:none on the entire row so mobile long-press/drag
    // doesn't trigger the browser context menu or scroll interference.
    touchAction: 'none' as const,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`flex items-center gap-2.5 sm:gap-3 p-2.5 sm:p-3 border rounded-lg bg-card mb-2 shadow-sm select-none cursor-grab active:cursor-grabbing ${
        isDragging ? 'opacity-50 ring-2 ring-primary border-primary shadow-lg' : 'hover:border-primary/50'
      }`}
    >
      {/* Drag handle icon — visual affordance only, the whole row is draggable */}
      <div 
        className="text-muted-foreground shrink-0 min-w-[36px] min-h-[36px] sm:min-w-[28px] sm:min-h-[28px] flex items-center justify-center"
        aria-hidden="true"
      >
        <GripVerticalIcon className="size-5 sm:size-4" />
      </div>
      <code className="text-xs sm:text-sm font-mono whitespace-pre-wrap break-words leading-relaxed flex-1">{content}</code>
    </div>
  )
}
