import { useMemo } from 'react'
import { calculateStudentGrade, getUSTPGrade } from '@/lib/grade-calculator'

interface StudentGradesInput {
  user: { id?: string; universityId: string; name: string }
  sections: any[]
  gradebookSettings: any[]
  gradebookRecords: any[]
  sessions: any[]
  submissions: any[]
  gradebookColumns?: any[]
  gradebookScores?: any[]
}

export function useStudentGrades({
  user,
  sections,
  gradebookSettings,
  gradebookRecords,
  sessions,
  submissions,
  gradebookColumns = [],
  gradebookScores = [],
}: StudentGradesInput) {
  const sectionGrades = useMemo(() => {
    return sections.map((section) => {
      const settings = gradebookSettings.find((s) => s.sectionId === section.id) || {}
      const record = gradebookRecords.find((r) => r.sectionId === section.id && r.studentId === user.id) || {}

      const sectionSessions = sessions.filter((s) => s.sectionId === section.id)
      const sectionSubmissions = submissions.filter((sub) => sub.activity?.sectionId === section.id && sub.userId === user.id)

      const sectionCols = gradebookColumns.filter((c) => c.sectionId === section.id)
      const sectionScrs = gradebookScores.filter((s) => s.column?.sectionId === section.id)

      const sectionActivities = submissions
        .filter((sub) => sub.activity?.sectionId === section.id)
        .map((sub) => sub.activity)
        .filter((act, idx, self) => act && self.findIndex((a) => a.id === act.id) === idx)

      const calc = calculateStudentGrade(
        user,
        settings,
        record,
        sectionSessions,
        sectionSubmissions,
        sectionCols,
        sectionScrs,
        sectionActivities
      )

      const midtermUSTP = getUSTPGrade(calc.calculatedMidterm, 'MIDTERM')
      const finalUSTP = getUSTPGrade(calc.calculatedOverallFinal, 'FINAL')

      const midtermColumns = sectionCols.filter((c) => c.period === 'MIDTERM')
      const finalColumns = sectionCols.filter((c) => c.period === 'FINAL')

      return {
        section,
        calc,
        midtermUSTP,
        finalUSTP,
        midtermColumns,
        finalColumns,
      }
    })
  }, [user, sections, gradebookSettings, gradebookRecords, sessions, submissions, gradebookColumns, gradebookScores])

  return { sectionGrades }
}
