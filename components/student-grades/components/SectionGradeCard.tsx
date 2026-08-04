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
    <Card className="border border-border/40 bg-card overflow-hidden pt-0 shadow-xs rounded-xl">
      <CardHeader className="px-5 pt-5 pb-2">
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="text-lg font-bold tracking-tight mb-0.5">{section.course?.title || 'Unknown Course'}</CardTitle>
            <CardDescription className="text-xs font-medium">{section.name} • Instructor: {section.instructor?.name || 'Unknown'}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-5 pt-2">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
          {/* Midterm Column */}
          <div className="p-4 rounded-xl bg-muted/20 flex flex-col h-full">
            <h4 className="font-semibold text-xs mb-3 text-muted-foreground uppercase tracking-wider">Midterm Period</h4>
            <div className="space-y-2 text-xs flex-1 flex flex-col">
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
                    <span className="text-muted-foreground truncate max-w-[140px]" title={col.name}>{col.name}</span>
                    <span className="font-medium">{display}</span>
                  </div>
                )
              })}

              <div className="mt-auto pt-3 flex justify-between items-center">
                <span className="font-bold text-xs uppercase text-muted-foreground">Midterm Grade</span>
                <Badge variant="secondary" className={`text-xs py-0.5 px-2.5 font-bold ${midtermUSTP.color}`}>
                  {midtermUSTP.grade} ({midtermUSTP.label})
                </Badge>
              </div>
            </div>
          </div>

          {/* Final Column */}
          <div className="p-4 rounded-xl bg-muted/20 flex flex-col h-full">
            <h4 className="font-semibold text-xs mb-3 text-muted-foreground uppercase tracking-wider">Final Period</h4>
            <div className="space-y-2 text-xs flex-1 flex flex-col">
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
                    <span className="text-muted-foreground truncate max-w-[140px]" title={col.name}>{col.name}</span>
                    <span className="font-medium">{display}</span>
                  </div>
                )
              })}

              <div className="mt-auto pt-3 flex justify-between items-center">
                <span className="font-bold text-xs uppercase text-muted-foreground">Final Grade</span>
                <Badge variant="secondary" className={`text-xs py-0.5 px-2.5 font-bold ${finalUSTP.color}`}>
                  {finalUSTP.grade} ({finalUSTP.label})
                </Badge>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
