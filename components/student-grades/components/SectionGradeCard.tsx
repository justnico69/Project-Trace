import React from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ClockIcon } from 'lucide-react'
import type { USTPGradeResult } from '@/lib/grade-calculator'
import type { ActivityFeedbackSummary } from '@/lib/grade-feedback'
import type { StudentGradeSectionItem } from '../hooks/useStudentGrades'

interface SectionGradeCardProps {
  item: {
    section: StudentGradeSectionItem
    midtermPosted: boolean
    finalPosted: boolean
    midtermDisplay: USTPGradeResult | null
    finalDisplay: USTPGradeResult | null
    midtermFeedback: string | null
    finalFeedback: string | null
    midtermActivityFeedback: ActivityFeedbackSummary
    finalActivityFeedback: ActivityFeedbackSummary
  }
}

function PeriodGradeBox({
  title,
  posted,
  display,
  feedback,
  activityFeedback,
}: {
  title: string
  posted: boolean
  display: USTPGradeResult | null
  feedback: string | null
  activityFeedback: ActivityFeedbackSummary
}) {
  const hasFeedback =
    Boolean(feedback) ||
    activityFeedback.missingActivities.length > 0 ||
    activityFeedback.zeroScoreActivities.length > 0

  return (
    <div className="p-4 rounded-xl bg-muted/20 border border-border/40 flex flex-col justify-between gap-3">
      <span className="font-semibold text-xs text-muted-foreground uppercase tracking-wider">
        {title}
      </span>
      {posted && display ? (
        <div className="flex items-center justify-between gap-2">
          <span className={`text-2xl tracking-tight ${display.color}`}>{display.grade}</span>
          <Badge variant="secondary" className={`text-xs py-0.5 px-2.5 font-semibold ${display.color}`}>
            {display.label}
          </Badge>
        </div>
      ) : (
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground italic py-1">
          <ClockIcon className="size-3.5 shrink-0" />
          <span>{posted ? 'No grade recorded' : 'Not yet posted'}</span>
        </div>
      )}
      {posted && hasFeedback && (
        <div className="space-y-3 border-t border-border/50 pt-3 text-sm">
          {feedback && (
            <div>
              <p className="mb-1 text-xs font-semibold text-muted-foreground">Instructor feedback</p>
              <p className="whitespace-pre-wrap">{feedback}</p>
            </div>
          )}
          {activityFeedback.missingActivities.length > 0 && (
            <div>
              <p className="mb-1 text-xs font-semibold text-muted-foreground">Activities with no submission</p>
              <ul className="list-inside list-disc space-y-0.5">
                {activityFeedback.missingActivities.map((activity) => (
                  <li key={activity.id}>{activity.title}</li>
                ))}
              </ul>
            </div>
          )}
          {activityFeedback.zeroScoreActivities.length > 0 && (
            <div>
              <p className="mb-1 text-xs font-semibold text-muted-foreground">Activities scored 0</p>
              <ul className="list-inside list-disc space-y-0.5">
                {activityFeedback.zeroScoreActivities.map((activity) => (
                  <li key={activity.id}>{activity.title}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export function SectionGradeCard({ item }: SectionGradeCardProps) {
  const {
    section,
    midtermPosted,
    finalPosted,
    midtermDisplay,
    finalDisplay,
    midtermFeedback,
    finalFeedback,
    midtermActivityFeedback,
    finalActivityFeedback,
  } = item

  return (
    <Card className="border border-border/40 bg-card overflow-hidden pt-0 shadow-xs rounded-xl">
      <CardHeader className="px-5 pt-5 pb-2">
        <CardTitle className="text-lg font-bold tracking-tight mb-0.5">
          {section.course?.title || 'Unknown Course'}
        </CardTitle>
        <CardDescription className="text-xs font-medium">
          {section.name} • Instructor: {section.instructor?.name || 'Unknown'}
        </CardDescription>
      </CardHeader>
      <CardContent className="p-5 pt-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <PeriodGradeBox
            title="Midterm Grade"
            posted={midtermPosted}
            display={midtermDisplay}
            feedback={midtermFeedback}
            activityFeedback={midtermActivityFeedback}
          />
          <PeriodGradeBox
            title="Final Grade"
            posted={finalPosted}
            display={finalDisplay}
            feedback={finalFeedback}
            activityFeedback={finalActivityFeedback}
          />
        </div>
      </CardContent>
    </Card>
  )
}
