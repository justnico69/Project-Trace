import React from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  CheckCircleIcon,
  CalendarIcon,
  AlertTriangleIcon,
  FileTextIcon,
  ClockIcon,
  RotateCcwIcon,
  MessageSquareTextIcon,
} from 'lucide-react'
import { format, isBefore, isAfter } from 'date-fns'

function formatDuration(seconds?: number | null): string {
  if (seconds === undefined || seconds === null || seconds < 0) return ''
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  if (h > 0) return `${h}h ${m}m ${s}s`
  if (m > 0) return `${m}m ${s}s`
  return `${s}s`
}

interface ActivityCardItemProps {
  activity: any
  hasDraft?: boolean
  draftSavedAt?: string
  onStart: (activity: any) => void
  onReview?: (activity: any) => void
}

export function ActivityCardItem({ activity, hasDraft = false, draftSavedAt, onStart, onReview }: ActivityCardItemProps) {
  const hasSubmitted = activity.submissions && activity.submissions.length > 0
  const submission = hasSubmitted ? activity.submissions[0] : null
  const score = submission ? submission.score : null
  const violationCount = submission ? (submission.violationCount || (submission.focusLost ? 1 : 0)) : 0
  const needsReview = violationCount >= 3

  let totalMaxScore = 10
  if (activity.template?.questions) {
    try {
      const q = typeof activity.template.questions === 'string' 
        ? JSON.parse(activity.template.questions) 
        : activity.template.questions
      if (Array.isArray(q) && q.length > 0) {
        totalMaxScore = q.reduce((acc: number, item: any) => acc + (typeof item?.maxScore === 'number' ? item.maxScore : 1), 0)
      }
    } catch (e) {}
  }
  const rawScore = hasSubmitted ? Math.max(0, Math.round(((score ?? 0) / 100) * totalMaxScore)) : 0

  const now = new Date()
  const openAt = activity.scheduledOpenAt ? new Date(activity.scheduledOpenAt) : null
  const closeAt = activity.scheduledCloseAt ? new Date(activity.scheduledCloseAt) : null
  
  let isLocked = false
  let statusText = ''
  
  if (activity.openMode === 'auto' || openAt || closeAt) {
    if (openAt && isBefore(now, openAt)) {
      isLocked = true
      statusText = 'Opens ' + format(openAt, 'MMM d, yyyy h:mm a')
    } else if (closeAt && isAfter(now, closeAt)) {
      isLocked = true
      statusText = 'Closed ' + format(closeAt, 'MMM d, yyyy h:mm a')
    } else if (closeAt && openAt) {
      statusText = 'Closes ' + format(closeAt, 'MMM d, yyyy h:mm a')
    } else if (closeAt) {
      statusText = 'Closes ' + format(closeAt, 'MMM d, yyyy h:mm a')
    } else if (openAt) {
      statusText = 'Opened ' + format(openAt, 'MMM d, yyyy h:mm a')
    } else {
      statusText = 'Available Now'
    }
  } else {
    statusText = 'Available Now'
  }
  
  if (!activity.isActive) {
    isLocked = true
    statusText = 'Currently Closed by Instructor'
  }

  const isClosingSoon = !hasSubmitted && !isLocked && closeAt && isBefore(now, closeAt) && (closeAt.getTime() - now.getTime()) <= 24 * 60 * 60 * 1000

  return (
    <div className={`bg-card rounded-xl p-4.5 border transition-all flex flex-col shadow-xs hover:shadow-sm ${
      hasDraft && !hasSubmitted
        ? 'border-indigo-500/40 bg-indigo-50/10 dark:bg-indigo-950/10'
        : isClosingSoon
        ? 'border-amber-500/40 bg-amber-50/10 dark:bg-amber-950/5'
        : 'border-border/40 hover:border-border/80'
    }`}>
      <div className="flex justify-between items-start mb-1.5 gap-2">
        <h3 className="font-semibold text-base text-foreground tracking-tight">{activity.template?.title || 'Untitled Activity'}</h3>
        <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
          {hasSubmitted ? (
            <>
              <CheckCircleIcon className="size-4.5 text-emerald-500 shrink-0 mt-0.5" aria-label="Submission complete" />
              {submission?.hasFeedback && (
                <Badge
                  variant="outline"
                  title="Your instructor has provided submission feedback"
                  aria-label="Instructor feedback available"
                  className="h-6 gap-1 px-1.5 text-[10px] font-semibold text-primary border-primary/30 bg-primary/5"
                >
                  <MessageSquareTextIcon className="size-3.5" />
                  <span>Feedback</span>
                </Badge>
              )}
            </>
          ) : !isLocked ? (
            <>
              {hasDraft && (
                <Badge variant="outline" className="text-[10px] font-bold px-1.5 py-0 shrink-0 gap-1 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30">
                  <RotateCcwIcon className="size-2.5" /> In Progress
                </Badge>
              )}
              {activity.latePenalty > 0 && (
                <Badge variant="outline" className="text-[10px] font-bold px-1.5 py-0 shrink-0 bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/40">
                  ⚠️ -{activity.latePenalty}% Late
                </Badge>
              )}
              {isClosingSoon ? (
                <Badge variant="outline" className="text-[10px] font-bold px-1.5 py-0 shrink-0 gap-1 bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/40">
                  Closing Soon!
                </Badge>
              ) : !hasDraft ? (
                <Badge variant="outline" className="text-[10px] font-bold px-1.5 py-0 shrink-0 gap-1 bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/30">
                  Open
                </Badge>
              ) : null}
            </>
          ) : null}
        </div>
      </div>
      <p className="text-xs text-muted-foreground mb-3 line-clamp-2 leading-relaxed">
        {activity.template?.description || 'No description provided.'}
      </p>
      <div className="text-[11px] font-medium text-muted-foreground/80 mb-4">
        {activity.section?.name || ''}
      </div>
      
      <div className="mt-auto pt-3 flex justify-between items-center gap-2">
        {hasSubmitted ? (
          <div className="flex items-center justify-between gap-2 w-full">
            {needsReview ? (
              <div className="flex items-center gap-1.5 font-semibold text-xs text-amber-600 dark:text-amber-400" title="Review needed due to 3 or more focus exits">
                <AlertTriangleIcon className="size-3.5 shrink-0" />
                <span className="truncate">Under Review ({violationCount} Exits)</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 font-semibold text-xs text-emerald-600 dark:text-emerald-400 flex-wrap">
                <span>Score: {rawScore} / {totalMaxScore}</span>
                {submission?.timeTaken !== undefined && submission?.timeTaken !== null && formatDuration(submission.timeTaken) && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted/80 dark:bg-muted text-muted-foreground font-normal shrink-0 flex items-center gap-1">
                    <ClockIcon className="size-2.5" />
                    {formatDuration(submission.timeTaken)}
                  </span>
                )}
                {activity.latePenalty > 0 && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100/80 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 font-medium shrink-0">
                    -{activity.latePenalty}% Penalty
                  </span>
                )}
                {violationCount > 0 && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 font-normal shrink-0">
                    {violationCount} Exit{violationCount > 1 ? 's' : ''} (Warned)
                  </span>
                )}
              </div>
            )}

            {onReview && (
              <Button 
                variant="outline" 
                size="sm" 
                className="h-8 text-xs px-2.5 shrink-0 hover:bg-muted/80 gap-1.5 border-border/70"
                onClick={() => onReview(activity)}
              >
                <FileTextIcon className="size-3.5 text-muted-foreground" />
                <span>Review</span>
              </Button>
            )}
          </div>
        ) : (
          <div className={`flex items-center text-xs font-medium ${
            isClosingSoon 
              ? 'text-amber-600 dark:text-amber-400 font-semibold' 
              : isLocked 
              ? 'text-muted-foreground/70' 
              : 'text-blue-600 dark:text-blue-400'
          }`}>
            {isClosingSoon ? (
              <ClockIcon className="size-3.5 mr-1.5 shrink-0 text-amber-600 dark:text-amber-400" />
            ) : (
              <CalendarIcon className="size-3.5 mr-1.5 shrink-0" />
            )}
            <span className="truncate">{statusText}</span>
          </div>
        )}
        
        {!hasSubmitted && (
          <Button 
            size="sm"
            className={`h-8 text-xs px-3 shrink-0 ${
              isClosingSoon 
                ? 'bg-amber-600 hover:bg-amber-700 text-white' 
                : hasDraft 
                ? 'bg-indigo-600 hover:bg-indigo-700 text-white' 
                : ''
            }`}
            disabled={isLocked}
            onClick={() => onStart(activity)}
          >
            {isLocked ? 'Locked' : hasDraft ? 'Resume' : 'Start'}
          </Button>
        )}
      </div>
    </div>
  )
}
