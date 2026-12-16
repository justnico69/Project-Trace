export type GradeFeedbackPeriod = 'MIDTERM' | 'FINAL'

export interface GradeFeedbackActivity {
  id: string
  sectionId: string
  period: string
  title: string
  submissions: Array<{ score: number | null }>
}

export interface ActivityFeedbackSummary {
  missingActivities: Array<{ id: string; title: string }>
  zeroScoreActivities: Array<{ id: string; title: string }>
}

export interface StudentActivityRow {
  id: string
  title: string
  period: string
  submitted: boolean
  score: number | null
}

export function buildStudentActivityRows(
  activities: Array<{ id: string; title: string; period: string }>,
  submissions: Array<{ activityId: string; score: number }>
): StudentActivityRow[] {
  const submissionsByActivity = new Map(
    submissions.map((submission) => [submission.activityId, submission.score])
  )

  return activities.map((activity) => {
    const score = submissionsByActivity.get(activity.id)
    return {
      ...activity,
      submitted: score !== undefined,
      score: score ?? null,
    }
  })
}

export function summarizeGradeFeedbackActivities(
  activities: GradeFeedbackActivity[],
  sectionId: string,
  period: GradeFeedbackPeriod
): ActivityFeedbackSummary {
  const summary: ActivityFeedbackSummary = {
    missingActivities: [],
    zeroScoreActivities: [],
  }

  activities.forEach((activity) => {
    if (activity.sectionId !== sectionId || activity.period.toUpperCase() !== period) return

    if (activity.submissions.length === 0) {
      summary.missingActivities.push({ id: activity.id, title: activity.title })
    } else if (activity.submissions.some((submission) => submission.score === 0)) {
      summary.zeroScoreActivities.push({ id: activity.id, title: activity.title })
    }
  })

  return summary
}

export function getVisiblePeriodFeedback(
  feedback: string | null | undefined,
  posted: boolean
): string | null {
  return posted ? feedback ?? null : null
}
