import React from 'react'
import { Button } from '@/components/ui/button'
import { CheckCircleIcon, CalendarIcon } from 'lucide-react'
import { format, isBefore, isAfter } from 'date-fns'

interface ActivityCardItemProps {
  activity: any
  onStart: (activity: any) => void
}

export function ActivityCardItem({ activity, onStart }: ActivityCardItemProps) {
  const hasSubmitted = activity.submissions && activity.submissions.length > 0
  const score = hasSubmitted ? activity.submissions[0].score : null

  let totalQ = 10
  if (activity.template?.questions) {
    try {
      const q = typeof activity.template.questions === 'string' 
        ? JSON.parse(activity.template.questions) 
        : activity.template.questions
      if (Array.isArray(q)) {
        totalQ = q.length
      }
    } catch (e) {}
  }
  const rawScore = hasSubmitted ? Math.round((score / 100) * totalQ) : 0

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
    <div className="border rounded-xl p-5 shadow-sm bg-card flex flex-col hover:shadow-md transition-shadow">
      <div className="flex justify-between items-start mb-2">
        <h3 className="font-semibold text-lg">{activity.template.title}</h3>
        {hasSubmitted && <CheckCircleIcon className="size-5 text-green-500" />}
      </div>
      <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
        {activity.template.description || 'No description.'}
      </p>
      <div className="text-xs text-muted-foreground mb-6 bg-muted/30 p-2 rounded-md inline-block self-start">
        {activity.section.name}
      </div>
      
      <div className="mt-auto pt-4 border-t flex justify-between items-center">
        {hasSubmitted ? (
          <div className="font-medium text-green-600">
            Score: {rawScore} / {totalQ}
          </div>
        ) : (
          <div className={`flex items-center text-sm font-medium ${isLocked ? 'text-muted-foreground' : 'text-blue-600 dark:text-blue-400'}`}>
            <CalendarIcon className="size-4 mr-1.5" /> 
            {statusText}
          </div>
        )}
        
        {!hasSubmitted && (
          <Button 
            size="sm"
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
