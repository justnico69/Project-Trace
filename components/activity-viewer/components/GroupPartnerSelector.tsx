'use client'

import React, { useState, useMemo } from 'react'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { getSectionRosterAction } from '@/app/actions/student'
import { 
  UsersIcon, 
  UserIcon, 
  AlertCircleIcon, 
  Loader2Icon, 
  SearchIcon, 
  CheckCircle2Icon,
  InfoIcon,
  ShieldAlertIcon
} from 'lucide-react'

interface GroupPartnerSelectorProps {
  activityId: string
  maxGroupSize: number
  onSelectionChange: (partnerIds: string[]) => void
}

interface ClassmateRosterItem {
  id: string
  universityId: string
  name: string
  hasSubmitted: boolean
}

export function GroupPartnerSelector({ 
  activityId, 
  maxGroupSize, 
  onSelectionChange 
}: GroupPartnerSelectorProps) {
  const [mode, setMode] = useState<'solo' | 'group'>('solo')
  const [loading, setLoading] = useState(false)
  const [hasFetched, setHasFetched] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [classmates, setClassmates] = useState<ClassmateRosterItem[]>([])
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [searchQuery, setSearchQuery] = useState('')

  // Max partners that can be added (excluding the current student leader)
  const maxPartners = Math.max(1, maxGroupSize - 1)

  // Fetch roster when switching to group mode if not already fetched
  const fetchRoster = React.useCallback(async () => {
    if (hasFetched || loading) return
    setLoading(true)
    setError(null)
    try {
      const res = await getSectionRosterAction({ activityId })
      if (!res.success) {
        setError(res.error || 'Failed to load section roster.')
      } else if (res.data) {
        setClassmates(res.data)
        setHasFetched(true)
      }
    } catch {
      setError('An unexpected error occurred while loading classmates.')
    } finally {
      setLoading(false)
    }
  }, [activityId, hasFetched, loading])

  const handleSelectMode = (newMode: 'solo' | 'group') => {
    setMode(newMode)
    if (newMode === 'solo') {
      setSelectedIds(new Set())
      onSelectionChange([])
    } else {
      fetchRoster()
    }
  }

  const handleToggle = (id: string) => {
    const next = new Set(selectedIds)
    if (next.has(id)) {
      next.delete(id)
    } else {
      if (next.size >= maxPartners) return
      next.add(id)
    }
    setSelectedIds(next)
    onSelectionChange(Array.from(next))
  }

  // Filtered classmates based on search query
  const filteredClassmates = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    if (!query) return classmates
    return classmates.filter(c => 
      c.name.toLowerCase().includes(query) || 
      c.universityId.toLowerCase().includes(query)
    )
  }, [classmates, searchQuery])

  const totalTeamSize = selectedIds.size + 1 // Submitter + selected partners
  const remainingSlots = maxPartners - selectedIds.size

  return (
    <div className="space-y-4 pt-2">
      {/* Header & Description */}
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <label className="text-sm font-semibold text-foreground flex items-center gap-1.5">
            <span>Submission Participation</span>
          </label>
          <Badge variant="outline" className="text-[11px] font-normal border-primary/30 text-primary bg-primary/5">
            Flexible Team Size (1–{maxGroupSize})
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          Choose whether you are working independently or collaborating with classmates.
        </p>
      </div>

      {/* Mode Selection Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {/* Solo Option */}
        <button
          type="button"
          onClick={() => handleSelectMode('solo')}
          className={`flex items-start gap-3 p-3.5 rounded-xl border text-left transition-all relative ${
            mode === 'solo'
              ? 'border-primary bg-primary/5 ring-2 ring-primary/20 shadow-xs'
              : 'border-border bg-card hover:bg-muted/40 hover:border-muted-foreground/30'
          }`}
        >
          <div className={`p-2 rounded-lg shrink-0 mt-0.5 ${
            mode === 'solo' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
          }`}>
            <UserIcon className="size-4" />
          </div>
          <div className="space-y-1 flex-1 min-w-0 pr-4">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-sm text-foreground">Solo Submission</span>
            </div>
            <p className="text-xs text-muted-foreground leading-snug">
              Submit individually. Only your account receives this score.
            </p>
          </div>
          {mode === 'solo' && (
            <CheckCircle2Icon className="size-4 text-primary absolute top-3.5 right-3.5" />
          )}
        </button>

        {/* Group Option */}
        <button
          type="button"
          onClick={() => handleSelectMode('group')}
          className={`flex items-start gap-3 p-3.5 rounded-xl border text-left transition-all relative ${
            mode === 'group'
              ? 'border-primary bg-primary/5 ring-2 ring-primary/20 shadow-xs'
              : 'border-border bg-card hover:bg-muted/40 hover:border-muted-foreground/30'
          }`}
        >
          <div className={`p-2 rounded-lg shrink-0 mt-0.5 ${
            mode === 'group' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
          }`}>
            <UsersIcon className="size-4" />
          </div>
          <div className="space-y-1 flex-1 min-w-0 pr-4">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-sm text-foreground">Group / Partner</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-mono">
                Up to {maxGroupSize}
              </span>
            </div>
            <p className="text-xs text-muted-foreground leading-snug">
              Select partners. All members automatically share this submission.
            </p>
          </div>
          {mode === 'group' && (
            <CheckCircle2Icon className="size-4 text-primary absolute top-3.5 right-3.5" />
          )}
        </button>
      </div>

      {/* Group Partner Selection Drawer / List */}
      {mode === 'group' && (
        <div className="border rounded-xl p-3.5 bg-muted/20 space-y-3 animate-in fade-in-50 duration-200">
          {/* Header & Status Indicator */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-2.5">
            <div>
              <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <UsersIcon className="size-3.5 text-primary" /> Select Your Teammates
              </span>
              <span className="text-[11px] text-muted-foreground">
                You can submit with any team size from 2 up to {maxGroupSize} members.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={selectedIds.size > 0 ? "default" : "secondary"} className="text-xs font-medium">
                Team Size: {totalTeamSize} of {maxGroupSize}
              </Badge>
              {remainingSlots > 0 && selectedIds.size > 0 && (
                <span className="text-[11px] text-muted-foreground font-medium hidden sm:inline">
                  ({remainingSlots} more allowed)
                </span>
              )}
            </div>
          </div>

          {/* Loading State */}
          {loading && (
            <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground py-6">
              <Loader2Icon className="size-4 animate-spin text-primary" /> Loading section classmates...
            </div>
          )}

          {/* Error State */}
          {error && (
            <div className="p-3 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/20 rounded-lg border border-red-200 dark:border-red-900/50 flex items-start gap-2">
              <AlertCircleIcon className="size-4 shrink-0 mt-0.5" />
              <div className="flex-1">
                <span>{error}</span>
                <button
                  type="button"
                  onClick={fetchRoster}
                  className="block mt-1 font-semibold underline hover:no-underline"
                >
                  Retry loading roster
                </button>
              </div>
            </div>
          )}

          {/* Classmates Search & List */}
          {!loading && !error && hasFetched && (
            <>
              {/* Search Bar */}
              {classmates.length > 5 && (
                <div className="relative">
                  <SearchIcon className="size-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    type="text"
                    placeholder="Search by student name or ID..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="h-8 text-xs pl-8 bg-background"
                  />
                </div>
              )}

              {classmates.length === 0 ? (
                <div className="text-xs text-muted-foreground text-center py-5 italic">
                  No other classmates found in your section. You can proceed with Solo Submission.
                </div>
              ) : filteredClassmates.length === 0 ? (
                <div className="text-xs text-muted-foreground text-center py-4">
                  No classmates match &quot;{searchQuery}&quot;.
                </div>
              ) : (
                <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1.5 custom-scrollbar">
                  {filteredClassmates.map(c => {
                    const isSelected = selectedIds.has(c.id)
                    const isDisabled = c.hasSubmitted || (!isSelected && remainingSlots === 0)

                    return (
                      <label 
                        key={c.id} 
                        className={`flex items-start gap-2.5 p-2.5 rounded-lg border transition-all ${
                          c.hasSubmitted 
                            ? 'bg-muted/40 opacity-60 cursor-not-allowed border-dashed' 
                            : isSelected 
                            ? 'bg-primary/10 border-primary/40 shadow-2xs cursor-pointer' 
                            : isDisabled
                            ? 'opacity-40 cursor-not-allowed bg-muted/20'
                            : 'bg-card hover:bg-muted/40 cursor-pointer border-border'
                        }`}
                      >
                        <Checkbox 
                          checked={isSelected}
                          disabled={isDisabled}
                          onCheckedChange={() => handleToggle(c.id)}
                          className="mt-0.5"
                        />
                        <div className="flex flex-col flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1">
                            <span className={`text-xs font-semibold truncate ${
                              c.hasSubmitted ? 'text-muted-foreground line-through' : 'text-foreground'
                            }`}>
                              {c.name}
                            </span>
                            {c.hasSubmitted ? (
                              <span className="text-[10px] font-bold text-red-500 uppercase bg-red-100 dark:bg-red-950/40 px-1.5 py-0.5 rounded">
                                Submitted
                              </span>
                            ) : isSelected ? (
                              <Badge className="text-[10px] h-4.5 px-1.5 bg-primary/20 text-primary hover:bg-primary/20 border-0 font-medium">
                                Teammate
                              </Badge>
                            ) : null}
                          </div>
                          <span className="text-[11px] text-muted-foreground font-mono">
                            ID: {c.universityId}
                          </span>
                        </div>
                      </label>
                    )
                  })}
                </div>
              )}

              {/* Informational Guidance */}
              {selectedIds.size === 0 ? (
                <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-800 dark:text-amber-300 flex items-start gap-2">
                  <InfoIcon className="size-3.5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                  <span>
                    You have selected <strong>0 partners</strong>. Please check at least 1 teammate above, or switch to <strong>Solo Submission</strong> if working alone.
                  </span>
                </div>
              ) : remainingSlots === 0 ? (
                <div className="text-[11px] text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1.5 pt-0.5">
                  <ShieldAlertIcon className="size-3.5" />
                  Maximum team size of {maxGroupSize} students reached.
                </div>
              ) : (
                <div className="text-[11px] text-muted-foreground pt-0.5">
                  ✓ Ready to submit with <strong>{selectedIds.size} partner{selectedIds.size > 1 ? 's' : ''}</strong> ({totalTeamSize} total members).
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
