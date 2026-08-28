'use client'

import * as React from 'react'
import { useStudentActivitiesGrid } from './student-activities/hooks/useStudentActivitiesGrid'
import { ActivityGroupSection } from './student-activities/components/ActivityGroupSection'
import { ActivityStartDialog } from './student-activities/components/ActivityStartDialog'
import { StudentReviewDialog } from './student-activities/components/StudentReviewDialog'

interface StudentActivitiesGridProps {
  activities: any[]
  draftMap?: Record<string, { updatedAt: string }>
}

export function StudentActivitiesGrid({ activities, draftMap }: StudentActivitiesGridProps) {
  const {
    selectedActivity,
    setSelectedActivity,
    reviewActivityId,
    setReviewActivityId,
    sortedGroups
  } = useStudentActivitiesGrid(activities)

  const handleStartActivity = React.useCallback((activity: any) => {
    const enriched = {
      ...activity,
      hasDraft: Boolean(draftMap?.[activity.id]),
      draftSavedAt: draftMap?.[activity.id]?.updatedAt,
    }
    setSelectedActivity(enriched)
  }, [setSelectedActivity, draftMap])

  const handleReviewActivity = React.useCallback((activity: any) => {
    setReviewActivityId(activity.id)
  }, [setReviewActivityId])

  const handleCloseStart = React.useCallback(() => {
    setSelectedActivity(null)
  }, [setSelectedActivity])

  const handleCloseReview = React.useCallback(() => {
    setReviewActivityId(null)
  }, [setReviewActivityId])

  return (
    <>
      <div className="space-y-10">
        {sortedGroups.map((group) => (
          <ActivityGroupSection 
            key={group.label}
            group={group}
            draftMap={draftMap}
            onStartActivity={handleStartActivity}
            onReviewActivity={handleReviewActivity}
          />
        ))}
      </div>

      <ActivityStartDialog 
        selectedActivity={selectedActivity}
        onClose={handleCloseStart}
      />

      <StudentReviewDialog
        activityId={reviewActivityId}
        onClose={handleCloseReview}
      />
    </>
  )
}
