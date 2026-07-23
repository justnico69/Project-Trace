'use client'

import * as React from 'react'
import { useStudentActivitiesGrid } from './student-activities/hooks/useStudentActivitiesGrid'
import { ActivityGroupSection } from './student-activities/components/ActivityGroupSection'
import { ActivityStartDialog } from './student-activities/components/ActivityStartDialog'

interface StudentActivitiesGridProps {
  activities: any[]
}

export function StudentActivitiesGrid({ activities }: StudentActivitiesGridProps) {
  const {
    selectedActivity,
    setSelectedActivity,
    sortedGroups
  } = useStudentActivitiesGrid(activities)

  return (
    <>
      <div className="space-y-10">
        {sortedGroups.map((group) => (
          <ActivityGroupSection 
            key={group.label}
            group={group}
            onStartActivity={(activity) => setSelectedActivity(activity)}
          />
        ))}
      </div>

      <ActivityStartDialog 
        selectedActivity={selectedActivity}
        onClose={() => setSelectedActivity(null)}
      />
    </>
  )
}
