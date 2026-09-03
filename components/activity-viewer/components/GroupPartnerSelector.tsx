'use client'

import React, { useEffect, useState } from 'react'
import { Checkbox } from '@/components/ui/checkbox'
import { getSectionRosterAction } from '@/app/actions/student'
import { UsersIcon, AlertCircleIcon, Loader2Icon } from 'lucide-react'

interface GroupPartnerSelectorProps {
  activityId: string
  maxGroupSize: number
  onSelectionChange: (partnerIds: string[]) => void
}

export function GroupPartnerSelector({ activityId, maxGroupSize, onSelectionChange }: GroupPartnerSelectorProps) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [classmates, setClassmates] = useState<any[]>([])
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  useEffect(() => {
    let mounted = true
    getSectionRosterAction({ activityId }).then(res => {
      if (!mounted) return
      setLoading(false)
      if (!res.success) {
        setError(res.error || 'Failed to load section roster.')
      } else if (res.data) {
        setClassmates(res.data)
      }
    }).catch(() => {
      if (!mounted) return
      setLoading(false)
      setError('An unexpected error occurred.')
    })
    return () => { mounted = false }
  }, [activityId])

  const handleToggle = (id: string) => {
    const next = new Set(selectedIds)
    if (next.has(id)) {
      next.delete(id)
    } else {
      if (next.size + 1 >= maxGroupSize) return // +1 because leader is 1
      next.add(id)
    }
    setSelectedIds(next)
    onSelectionChange(Array.from(next))
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground p-4">
        <Loader2Icon className="size-4 animate-spin" /> Loading classmates...
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-3 text-sm text-red-500 bg-red-50 dark:bg-red-950/20 rounded-md border border-red-200 dark:border-red-900/50 flex gap-2">
        <AlertCircleIcon className="size-4 shrink-0 mt-0.5" />
        <span>{error}</span>
      </div>
    )
  }

  const remainingSlots = maxGroupSize - 1 - selectedIds.size

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-sm font-medium border-b pb-2">
        <div className="flex items-center gap-1.5 text-foreground">
          <UsersIcon className="size-4 text-primary" /> Select Group Partners
        </div>
        <span className={remainingSlots === 0 ? 'text-amber-500 font-bold' : 'text-muted-foreground'}>
          {selectedIds.size} selected (Max: {maxGroupSize - 1})
        </span>
      </div>
      
      {classmates.length === 0 ? (
        <div className="text-sm text-muted-foreground text-center py-4 italic">
          No other students found in this section.
        </div>
      ) : (
        <div className="max-h-48 overflow-y-auto space-y-1.5 pr-2 custom-scrollbar">
          {classmates.map(c => {
            const isSelected = selectedIds.has(c.id)
            const isDisabled = c.hasSubmitted || (!isSelected && remainingSlots === 0)
            
            return (
              <label 
                key={c.id} 
                className={`flex items-start gap-3 p-2.5 rounded-lg border transition-colors ${
                  isDisabled && !c.hasSubmitted ? 'opacity-50 cursor-not-allowed bg-muted/30' :
                  c.hasSubmitted ? 'bg-muted/50 cursor-not-allowed border-dashed' :
                  isSelected ? 'bg-primary/5 border-primary/30 shadow-xs cursor-pointer' : 
                  'bg-card hover:bg-muted/50 cursor-pointer'
                }`}
              >
                <Checkbox 
                  checked={isSelected}
                  disabled={isDisabled}
                  onCheckedChange={() => handleToggle(c.id)}
                  className="mt-0.5"
                />
                <div className="flex flex-col flex-1 min-w-0">
                  <span className={`text-sm font-medium truncate ${c.hasSubmitted ? 'text-muted-foreground line-through' : 'text-foreground'}`}>
                    {c.name}
                  </span>
                  <span className="text-xs text-muted-foreground font-mono">
                    ID: {c.universityId}
                  </span>
                  {c.hasSubmitted && (
                    <span className="text-[10px] uppercase font-bold text-red-500 mt-1">
                      Already Submitted
                    </span>
                  )}
                </div>
              </label>
            )
          })}
        </div>
      )}
      
      {remainingSlots === 0 && selectedIds.size > 0 && (
        <p className="text-xs text-amber-600 dark:text-amber-400 font-medium">
          Maximum group size reached.
        </p>
      )}
    </div>
  )
}
