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
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-3 p-3 border rounded-lg bg-card mb-2 shadow-sm ${
        isDragging ? 'opacity-50 ring-2 ring-primary border-primary' : 'hover:border-primary/50'
      }`}
    >
      <div 
        {...attributes} 
        {...listeners} 
        className="cursor-grab hover:bg-muted p-1 rounded active:cursor-grabbing text-muted-foreground"
      >
        <GripVerticalIcon className="size-4" />
      </div>
      <code className="text-sm font-mono whitespace-pre">{content}</code>
    </div>
  )
}
