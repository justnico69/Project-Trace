import React from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

interface SectionGradeCardProps {
  item: {
    section: any
    calc: any
    midtermUSTP: any
    finalUSTP: any
    midtermColumns: any[]
    finalColumns: any[]
  }
}

export function SectionGradeCard({ item }: SectionGradeCardProps) {
  const { section, calc, midtermUSTP, finalUSTP, midtermColumns, finalColumns } = item

  return (
    <Card className="border bg-card overflow-hidden pt-0 shadow-xs">
      <CardHeader className="bg-muted/30 border-b pb-4 pt-6">
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="text-xl mb-1">{section.course?.title || 'Unknown Course'}</CardTitle>
            <CardDescription className="text-sm font-medium">{section.name}</CardDescription>
          </div>
        </div>
        <div className="mt-3 text-xs text-muted-foreground">
          Instructor: {section.instructor?.name || 'Unknown'}
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="grid grid-cols-1 divide-y md:grid-cols-2 md:divide-y-0 md:divide-x divide-border items-stretch">
          {/* Midterm Column */}
          <div className="p-4 flex flex-col h-full">
            <h4 className="font-semibold text-xs border-b pb-1.5 mb-3 text-muted-foreground uppercase tracking-wider">Midterm Period</h4>
            <div className="space-y-2 text-sm flex-1 flex flex-col">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Attendance</span>
                <span className="font-medium">{Math.round(calc.midtermAttendanceVal)}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Quizzes</span>
                <span className="font-medium">{Math.round(calc.midtermQuizzesVal)}%</span>
              </div>
              
              {/* Dynamic Midterm Columns */}
              {midtermColumns.map(col => {
                const score = calc.columnScores[col.id];
                const display = score !== null && score !== undefined ? `${Math.round(score)} / ${col.maxScore}` : 'N/A';
                return (
                  <div key={col.id} className="flex justify-between">
                    <span className="text-muted-foreground truncate max-w-[120px]" title={col.name}>{col.name}</span>
                    <span className="font-medium">{display}</span>
                  </div>
                )
              })}

              <div className="pt-3 border-t mt-auto">
                <div className="flex justify-between items-center p-2.5 rounded-lg bg-muted/40 border">
                  <span className="font-bold text-xs uppercase text-muted-foreground">Midterm Grade</span>
                  <Badge variant="outline" className={`text-sm py-0.5 px-2.5 font-bold ${midtermUSTP.color} border-current/30 bg-background shadow-2xs`}>
                    {midtermUSTP.grade} ({midtermUSTP.label})
                  </Badge>
                </div>
              </div>
            </div>
          </div>

          {/* Final Column */}
          <div className="p-4 flex flex-col h-full bg-muted/5">
            <h4 className="font-semibold text-xs border-b pb-1.5 mb-3 text-muted-foreground uppercase tracking-wider">Final Period</h4>
            <div className="space-y-2 text-sm flex-1 flex flex-col">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Attendance</span>
                <span className="font-medium">{Math.round(calc.finalAttendanceVal)}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Quizzes</span>
                <span className="font-medium">{Math.round(calc.finalQuizzesVal)}%</span>
              </div>

              {/* Dynamic Final Columns */}
              {finalColumns.map(col => {
                const score = calc.columnScores[col.id];
                const display = score !== null && score !== undefined ? `${Math.round(score)} / ${col.maxScore}` : 'N/A';
                return (
                  <div key={col.id} className="flex justify-between">
                    <span className="text-muted-foreground truncate max-w-[120px]" title={col.name}>{col.name}</span>
                    <span className="font-medium">{display}</span>
                  </div>
                )
              })}

              <div className="pt-3 border-t mt-auto">
                <div className="flex justify-between items-center p-2.5 rounded-lg bg-muted/40 border">
                  <span className="font-bold text-xs uppercase text-muted-foreground">Final Grade</span>
                  <Badge variant="outline" className={`text-sm py-0.5 px-2.5 font-bold ${finalUSTP.color} border-current/30 bg-background shadow-2xs`}>
                    {finalUSTP.grade} ({finalUSTP.label})
                  </Badge>
                </div>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
