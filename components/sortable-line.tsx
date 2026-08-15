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
    // Prevent the entire row from triggering browser scroll on touch.
    // Only the handle has touch-none; the row itself uses pan-y so that
    // normal vertical scroll still works when the user is NOT on the handle.
    touchAction: 'pan-y',
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-2.5 sm:gap-3 p-2.5 sm:p-3 border rounded-lg bg-card mb-2 shadow-sm select-none ${
        isDragging ? 'opacity-50 ring-2 ring-primary border-primary shadow-lg' : 'hover:border-primary/50'
      }`}
    >
      {/* Drag handle — touch-action:none ensures only this element captures touch,
          preventing both page scroll and the browser long-press context menu. 
          The min-w ensures a large enough tap target for mobile (44px recommended). */}
      <div 
        {...attributes} 
        {...listeners} 
        className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground hover:bg-muted rounded p-1.5 shrink-0 min-w-[36px] min-h-[36px] sm:min-w-[28px] sm:min-h-[28px] flex items-center justify-center transition-colors"
        style={{ touchAction: 'none' }}
        aria-label="Drag to reorder"
      >
        <GripVerticalIcon className="size-5 sm:size-4" />
      </div>
      <code className="text-xs sm:text-sm font-mono whitespace-pre-wrap break-words leading-relaxed flex-1">{content}</code>
    </div>
  )
}
