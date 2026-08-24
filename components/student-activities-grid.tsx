'use client'

import * as React from 'react'
import { useStudentActivitiesGrid } from './student-activities/hooks/useStudentActivitiesGrid'
import { ActivityGroupSection } from './student-activities/components/ActivityGroupSection'
import { ActivityStartDialog } from './student-activities/components/ActivityStartDialog'
import { StudentReviewDialog } from './student-activities/components/StudentReviewDialog'

interface StudentActivitiesGridProps {
  activities: any[]
}

export function StudentActivitiesGrid({ activities }: StudentActivitiesGridProps) {
  const {
    selectedActivity,
    setSelectedActivity,
    reviewActivityId,
    setReviewActivityId,
    sortedGroups
  } = useStudentActivitiesGrid(activities)

  const handleStartActivity = React.useCallback((activity: any) => {
    setSelectedActivity(activity)
  }, [setSelectedActivity])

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
