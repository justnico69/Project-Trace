import React from 'react'
import { Button } from '@/components/ui/button'
import { CheckCircleIcon, CalendarIcon, AlertTriangleIcon, FileTextIcon } from 'lucide-react'
import { format, isBefore, isAfter } from 'date-fns'

interface ActivityCardItemProps {
  activity: any
  onStart: (activity: any) => void
  onReview?: (activity: any) => void
}

export function ActivityCardItem({ activity, onStart, onReview }: ActivityCardItemProps) {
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

  return (
    <div className="bg-card rounded-xl p-4.5 border border-border/40 shadow-xs flex flex-col hover:border-border/80 hover:shadow-sm transition-all">
      <div className="flex justify-between items-start mb-1.5">
        <h3 className="font-semibold text-base text-foreground tracking-tight">{activity.template?.title || 'Untitled Activity'}</h3>
        {hasSubmitted && <CheckCircleIcon className="size-4.5 text-emerald-500 shrink-0 mt-0.5" />}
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
              <div className="flex items-center gap-1.5 font-semibold text-xs text-emerald-600 dark:text-emerald-400">
                <span>Score: {rawScore} / {totalMaxScore}</span>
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
          <div className={`flex items-center text-xs font-medium ${isLocked ? 'text-muted-foreground/70' : 'text-blue-600 dark:text-blue-400'}`}>
            <CalendarIcon className="size-3.5 mr-1.5 shrink-0" /> 
            <span className="truncate">{statusText}</span>
          </div>
        )}
        
        {!hasSubmitted && (
          <Button 
            size="sm"
            className="h-8 text-xs px-3 shrink-0"
            disabled={isLocked}
            onClick={() => onStart(activity)}
          >
            {isLocked ? 'Locked' : 'Start'}
          </Button>
        )}
      </div>
    </div>
  )
}
