import React from 'react'
import { ActivityCardItem } from './ActivityCardItem'

interface ActivityGroupSectionProps {
  group: {
    label: string
    activities: any[]
  }
  draftMap?: Record<string, { updatedAt: string }>
  onStartActivity: (activity: any) => void
  onReviewActivity?: (activity: any) => void
}

export function ActivityGroupSection({
  group,
  draftMap,
  onStartActivity,
  onReviewActivity,
}: ActivityGroupSectionProps) {
  return (
    <div className="space-y-4">
      <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground border-b pb-2">
        {group.label}
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {group.activities.map((activity) => (
          <ActivityCardItem 
            key={activity.id}
            activity={activity}
            hasDraft={Boolean(draftMap?.[activity.id])}
            draftSavedAt={draftMap?.[activity.id]?.updatedAt}
            onStart={onStartActivity}
            onReview={onReviewActivity}
          />
        ))}
      </div>
    </div>
  )
}
