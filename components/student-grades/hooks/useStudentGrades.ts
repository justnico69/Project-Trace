import { useMemo } from 'react'
import { USTP_GRADE_MAP, type USTPGradeResult } from '@/lib/grade-calculator'

export interface StudentGradeSectionItem {
  id: string
  name: string
  course?: { title?: string | null; code?: string | null } | null
  instructor?: { name?: string | null } | null
}

interface StudentGradeSettingsItem {
  sectionId: string
  midtermPosted?: boolean
  finalPosted?: boolean
}

interface StudentGradeRecordItem {
  sectionId: string
  midtermGrade?: string | null
  finalGrade?: string | null
}

interface StudentGradesInput {
  user: { id?: string; universityId: string; name: string }
  sections: StudentGradeSectionItem[]
  gradebookSettings: StudentGradeSettingsItem[]
  gradebookRecords: StudentGradeRecordItem[]
  sessions?: unknown[]
  submissions?: unknown[]
  gradebookColumns?: unknown[]
  gradebookScores?: unknown[]
}

function formatPostedGrade(rawGrade: string | null | undefined): USTPGradeResult | null {
  const val = rawGrade?.trim()
  if (!val) return null
  const mapped = USTP_GRADE_MAP[val.toUpperCase()] || USTP_GRADE_MAP[val]
  if (mapped) return mapped
  return {
    grade: val,
    label: 'Posted',
    color: 'text-foreground font-bold',
  }
}

export function useStudentGrades({
  sections,
  gradebookSettings,
  gradebookRecords,
}: StudentGradesInput) {
  const sectionGrades = useMemo(() => {
    return sections.map((section) => {
      const settings = gradebookSettings.find((s) => s.sectionId === section.id)
      const record = gradebookRecords.find((r) => r.sectionId === section.id)

      const midtermPosted = Boolean(settings?.midtermPosted)
      const finalPosted = Boolean(settings?.finalPosted)

      return {
        section,
        midtermPosted,
        finalPosted,
        midtermDisplay: midtermPosted ? formatPostedGrade(record?.midtermGrade) : null,
        finalDisplay: finalPosted ? formatPostedGrade(record?.finalGrade) : null,
      }
    })
  }, [sections, gradebookSettings, gradebookRecords])

  return { sectionGrades }
}
