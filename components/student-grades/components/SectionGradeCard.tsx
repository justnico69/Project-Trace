import React from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ClockIcon } from 'lucide-react'
import type { USTPGradeResult } from '@/lib/grade-calculator'
import type { StudentGradeSectionItem } from '../hooks/useStudentGrades'

interface SectionGradeCardProps {
  item: {
    section: StudentGradeSectionItem
    midtermPosted: boolean
    finalPosted: boolean
    midtermDisplay: USTPGradeResult | null
    finalDisplay: USTPGradeResult | null
  }
}

function PeriodGradeBox({
  title,
  posted,
  display,
}: {
  title: string
  posted: boolean
  display: USTPGradeResult | null
}) {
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
    </div>
  )
}

export function SectionGradeCard({ item }: SectionGradeCardProps) {
  const { section, midtermPosted, finalPosted, midtermDisplay, finalDisplay } = item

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
          />
          <PeriodGradeBox
            title="Final Grade"
            posted={finalPosted}
            display={finalDisplay}
          />
        </div>
      </CardContent>
    </Card>
  )
}
