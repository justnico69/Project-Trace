'use client'

import React from 'react'
import { useStudentGrades } from './student-grades/hooks/useStudentGrades'
import { SectionGradeCard } from './student-grades/components/SectionGradeCard'
import type { GradeFeedbackActivity } from '@/lib/grade-feedback'

interface StudentGradesProps {
  user: { id?: string; universityId: string; name: string }
  sections: any[]
  activities: GradeFeedbackActivity[]
  gradebookSettings: any[]
  gradebookRecords: any[]
  sessions: any[]
  submissions: any[]
  gradebookColumns?: any[]
  gradebookScores?: any[]
}

export function StudentGrades(props: StudentGradesProps) {
  const { sectionGrades } = useStudentGrades(props)

  if (sectionGrades.length === 0) {
    return (
      <div className="border rounded-lg p-12 text-center text-muted-foreground bg-muted/10">
        No grades available. You are not enrolled in any sections.
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {sectionGrades.map((item) => (
        <SectionGradeCard key={item.section.id} item={item} />
      ))}
    </div>
  )
}
