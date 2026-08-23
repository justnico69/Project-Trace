import React from 'react'

export function useStudentActivitiesGrid(activities: any[]) {
  const [selectedActivity, setSelectedActivity] = React.useState<any | null>(null)
  const [reviewActivityId, setReviewActivityId] = React.useState<string | null>(null)

  const groupedActivities = React.useMemo(() => {
    const grouped = activities.reduce((acc, activity) => {
      const weekNum = activity.template?.week
      const weekKey = weekNum !== null && weekNum !== undefined ? `WEEK ${weekNum}` : 'OTHER ASSIGNMENTS'
      const sortValue = weekNum !== null && weekNum !== undefined ? weekNum : -1
      
      if (!acc[weekKey]) {
        acc[weekKey] = {
          label: weekKey,
          sortValue: sortValue,
          activities: []
        }
      }
      acc[weekKey].activities.push(activity)
      return acc
    }, {} as Record<string, { label: string; sortValue: number; activities: any[] }>)

    const sorted = (Object.values(grouped) as { label: string; sortValue: number; activities: any[] }[]).sort((a, b) => b.sortValue - a.sortValue)
    sorted.forEach((group) => {
      group.activities.sort((a, b) => {
        const dateA = a.scheduledOpenAt ? new Date(a.scheduledOpenAt).getTime() : new Date(a.createdAt).getTime()
        const dateB = b.scheduledOpenAt ? new Date(b.scheduledOpenAt).getTime() : b.createdAt ? new Date(b.createdAt).getTime() : 0
        return dateB - dateA
      })
    })

    return sorted
  }, [activities])

  return {
    selectedActivity,
    setSelectedActivity,
    reviewActivityId,
    setReviewActivityId,
    sortedGroups: groupedActivities,
  }
}
