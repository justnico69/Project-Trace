'use client'

import React, { useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { calculateStudentGrade, getUSTPGrade } from '@/lib/grade-calculator'

interface StudentGradesProps {
  user: { id: string; universityId: string; name: string }
  sections: any[]
  gradebookSettings: any[]
  gradebookRecords: any[]
  sessions: any[]
  submissions: any[]
}

export function StudentGrades({
  user,
  sections,
  gradebookSettings,
  gradebookRecords,
  sessions,
  submissions
}: StudentGradesProps) {
  // Compute grades per section
  const sectionGrades = useMemo(() => {
    return sections.map(section => {
      const settings = gradebookSettings.find(s => s.sectionId === section.id) || {}
      const record = gradebookRecords.find(r => r.sectionId === section.id && r.studentId === user.id) || {}
      
      const sectionSessions = sessions.filter(s => s.sectionId === section.id)
      const sectionSubmissions = submissions.filter(sub => sub.activity?.sectionId === section.id && sub.userId === user.id)
      
      const calc = calculateStudentGrade(
        user,
        settings,
        record,
        sectionSessions,
        sectionSubmissions
      )
      
      const finalUSTP = getUSTPGrade(calc.calculatedOverallFinal)
      
      return {
        section,
        calc,
        finalUSTP
      }
    })
  }, [user, sections, gradebookSettings, gradebookRecords, sessions, submissions])

  if (sectionGrades.length === 0) {
    return (
      <div className="border rounded-lg p-12 text-center text-muted-foreground bg-muted/10">
        No grades available. You are not enrolled in any sections.
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {sectionGrades.map(({ section, calc, finalUSTP }) => (
        <Card key={section.id} className="border bg-card overflow-hidden pt-0">
          <CardHeader className="bg-muted/30 border-b pb-4 pt-6">
            <div className="flex justify-between items-start">
              <div>
                <CardTitle className="text-xl mb-1">{section.course?.title || 'Unknown Course'}</CardTitle>
                <CardDescription className="text-sm font-medium">{section.name}</CardDescription>
              </div>
              <Badge variant="outline" className={`text-base py-1 px-3 ${finalUSTP.color} border-current/20 bg-muted/20`}>
                {finalUSTP.grade} ({finalUSTP.label})
              </Badge>
            </div>
            <div className="mt-4 text-xs text-muted-foreground">
              Instructor: {section.instructor?.name || 'Unknown'}
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="grid grid-cols-2 divide-x divide-border items-stretch">
              {/* Midterm Column */}
              <div className="p-4 flex flex-col h-full">
                <h4 className="font-semibold text-sm border-b pb-1 mb-3 text-muted-foreground uppercase tracking-wider">Midterm</h4>
                <div className="space-y-1.5 text-sm flex-1 flex flex-col">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Attendance</span>
                    <span className="font-medium">{Math.round(calc.attendanceVal)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Quizzes</span>
                    <span className="font-medium">{Math.round(calc.quizzesVal)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Performance</span>
                    <span className="font-medium">{Math.round(calc.performanceVal)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">PIT</span>
                    <span className="font-medium">{Math.round(calc.pitVal)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Prelim</span>
                    <span className="font-medium">{Math.round(calc.prelimVal)}%</span>
                  </div>
                  <div className="flex justify-between mb-3">
                    <span className="text-muted-foreground">Midterm Exam</span>
                    <span className="font-medium">{Math.round(calc.midtermExamVal)}%</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t mt-auto font-semibold">
                    <span>Midterm Total</span>
                    <span>{calc.calculatedMidterm.toFixed(2)}%</span>
                  </div>
                </div>
              </div>

              {/* Final Column */}
              <div className="p-4 flex flex-col h-full bg-muted/5">
                <h4 className="font-semibold text-sm border-b pb-1 mb-3 text-muted-foreground uppercase tracking-wider">Final Period</h4>
                <div className="space-y-1.5 text-sm flex-1 flex flex-col">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Attendance</span>
                    <span className="font-medium">{Math.round(calc.attendanceVal)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Quizzes</span>
                    <span className="font-medium">{Math.round(calc.quizzesVal)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Performance</span>
                    <span className="font-medium">{Math.round(calc.performanceVal)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">PIT</span>
                    <span className="font-medium">{Math.round(calc.pitVal)}%</span>
                  </div>
                  <div className="flex justify-between mb-3">
                    <span className="text-muted-foreground">Final Exam</span>
                    <span className="font-medium">{Math.round(calc.finalExamVal)}%</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t mt-auto font-semibold">
                    <span>Final Total</span>
                    <span>{calc.calculatedFinalPeriod.toFixed(2)}%</span>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Overall Footer */}
            <div className="bg-primary/5 p-4 border-t flex justify-between items-center">
              <span className="font-bold text-sm">Overall Calculated Score:</span>
              <span className="font-bold text-lg text-primary">{calc.calculatedOverallFinal.toFixed(2)}%</span>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
