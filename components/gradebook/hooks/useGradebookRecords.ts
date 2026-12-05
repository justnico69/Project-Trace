import { useState } from 'react'
import {
  bulkSavePeriodGradesAction,
  postSectionGradesAction,
} from '@/app/actions/gradebook'
import { normalizeGradeEntry, parseColumnPaste } from '@/lib/excel-grade-parser'
import type { StudentInfo } from '@/lib/grade-calculator'
import { toast } from 'sonner'

export type GradePeriod = 'MIDTERM' | 'FINAL'

export interface StudentGradeState {
  midtermGrade: string
  finalGrade: string
}

export interface InitialGradebookRecord {
  studentId: string
  midtermGrade?: string | null
  finalGrade?: string | null
}

export function useGradebookRecords(
  sectionId: string,
  initialRecords: InitialGradebookRecord[],
  initialSettings?: { midtermPosted?: boolean; finalPosted?: boolean } | null
) {
  const buildInitialMap = () => {
    const map: Record<string, StudentGradeState> = {}
    initialRecords.forEach((rec) => {
      map[rec.studentId] = {
        midtermGrade: rec.midtermGrade ?? '',
        finalGrade: rec.finalGrade ?? '',
      }
    })
    return map
  }

  const [gradesByStudent, setGradesByStudent] = useState<Record<string, StudentGradeState>>(buildInitialMap)

  const [midtermPosted, setMidtermPosted] = useState<boolean>(Boolean(initialSettings?.midtermPosted))
  const [finalPosted, setFinalPosted] = useState<boolean>(Boolean(initialSettings?.finalPosted))

  const [pendingChanges, setPendingChanges] = useState<Record<GradePeriod, boolean>>({
    MIDTERM: false,
    FINAL: false,
  })
  const [isBulkSaving, setIsBulkSaving] = useState(false)
  const [postingPeriod, setPostingPeriod] = useState<GradePeriod | null>(null)
  const [isPosting, setIsPosting] = useState(false)

  const handleLocalChange = (studentId: string, period: GradePeriod, value: string) => {
    const field = period === 'MIDTERM' ? 'midtermGrade' : 'finalGrade'
    setPendingChanges((prev) => ({ ...prev, [period]: true }))
    setGradesByStudent((prev) => ({
      ...prev,
      [studentId]: {
        midtermGrade: prev[studentId]?.midtermGrade ?? '',
        finalGrade: prev[studentId]?.finalGrade ?? '',
        [field]: value,
      },
    }))
  }

  const handleCommitCell = (studentId: string, period: GradePeriod) => {
    if ((period === 'MIDTERM' && midtermPosted) || (period === 'FINAL' && finalPosted)) {
      return
    }

    const field = period === 'MIDTERM' ? 'midtermGrade' : 'finalGrade'
    const rawValue = gradesByStudent[studentId]?.[field] ?? ''
    const parsed = normalizeGradeEntry(rawValue)
    if (parsed.error) {
      toast.error(parsed.error)
      return
    }

    const normalizedStr = parsed.value ?? ''
    if (rawValue !== normalizedStr) handleLocalChange(studentId, period, normalizedStr)
  }

  const handlePasteColumn = async (
    startIndex: number,
    period: GradePeriod,
    rawText: string,
    sortedStudents: StudentInfo[],
    htmlText?: string,
    forceMultiRow: boolean = false
  ): Promise<boolean> => {
    if ((period === 'MIDTERM' && midtermPosted) || (period === 'FINAL' && finalPosted)) {
      toast.error(`${period === 'MIDTERM' ? 'Midterm' : 'Final'} grades are posted and locked.`)
      return true
    }

    const availableRows = sortedStudents.length - startIndex
    const parsed = parseColumnPaste(rawText, availableRows, htmlText)

    if (!parsed.isMultiRow && !forceMultiRow) {
      return false
    }

    if (parsed.values.length === 0) {
      toast.error('No grade values found in clipboard.')
      return true
    }

    if (parsed.errors.length > 0) {
      const firstErr = parsed.errors[0]
      toast.error(`Paste cancelled — Row ${startIndex + firstErr.rowOffset + 1}: ${firstErr.error}`)
      return true
    }

    const field = period === 'MIDTERM' ? 'midtermGrade' : 'finalGrade'
    const entries = parsed.values.map((val, offset) => ({
      studentId: sortedStudents[startIndex + offset].id,
      grade: val,
    }))

    if (entries.length === 0) return true

    setGradesByStudent((prev) => {
      const next = { ...prev }
      entries.forEach(({ studentId, grade }) => {
        next[studentId] = {
          midtermGrade: next[studentId]?.midtermGrade ?? '',
          finalGrade: next[studentId]?.finalGrade ?? '',
          [field]: grade ?? '',
        }
      })
      return next
    })
    setPendingChanges((prev) => ({ ...prev, [period]: true }))
    const extraNote =
      parsed.truncatedCount > 0
        ? ` (${parsed.truncatedCount} extra row${parsed.truncatedCount === 1 ? '' : 's'} ignored)`
        : ''
    toast.success(
      `Pasted ${entries.length} ${period === 'MIDTERM' ? 'Midterm' : 'Final'} grade${entries.length === 1 ? '' : 's'}. Click Post to save and publish.${extraNote}`
    )

    return true
  }

  const handleConfirmPost = async (sortedStudents: StudentInfo[]) => {
    if (!postingPeriod) return

    const period = postingPeriod
    const field = period === 'MIDTERM' ? 'midtermGrade' : 'finalGrade'
    const entries: Array<{ studentId: string; grade: string | null }> = []
    for (const [index, student] of sortedStudents.entries()) {
      const rawGrade = gradesByStudent[student.id]?.[field] ?? ''
      const parsed = normalizeGradeEntry(rawGrade)
      if (parsed.error) {
        toast.error(`Row ${index + 1} (${student.name}): ${parsed.error}`)
        return
      }
      entries.push({ studentId: student.id, grade: parsed.value })
    }

    setIsPosting(true)
    setIsBulkSaving(true)
    let gradesSaved = false
    try {
      if (pendingChanges[period]) {
        const saveRes = await bulkSavePeriodGradesAction({
          sectionId,
          period,
          entries,
        })
        if (!saveRes.success) {
          toast.error(saveRes.error || `Failed to save ${period === 'MIDTERM' ? 'Midterm' : 'Final'} grades`)
          return
        }
        gradesSaved = true
        setPendingChanges((prev) => ({ ...prev, [period]: false }))
      }

      const res = await postSectionGradesAction({
        sectionId,
        period,
      })

      if (res.success) {
        if (period === 'MIDTERM') setMidtermPosted(true)
        else setFinalPosted(true)
        toast.success(
          `${period === 'MIDTERM' ? 'Midterm' : 'Final'} grades posted and locked! Students can now view them.`
        )
        setPostingPeriod(null)
      } else {
        toast.error(
          gradesSaved
            ? `Grades were saved, but could not be posted: ${res.error || 'Unknown error'}`
            : res.error || 'Failed to post grades'
        )
      }
    } catch {
      toast.error(
        gradesSaved
          ? 'Grades were saved, but an error occurred while posting them.'
          : 'An error occurred while posting grades.'
      )
    } finally {
      setIsPosting(false)
      setIsBulkSaving(false)
    }
  }

  const handleClearColumn = (period: GradePeriod, sortedStudents: StudentInfo[]) => {
    if ((period === 'MIDTERM' && midtermPosted) || (period === 'FINAL' && finalPosted)) {
      toast.error(`${period === 'MIDTERM' ? 'Midterm' : 'Final'} grades are posted and locked.`)
      return
    }
    if (sortedStudents.length === 0) return

    const field = period === 'MIDTERM' ? 'midtermGrade' : 'finalGrade'
    if (!sortedStudents.some((student) => (gradesByStudent[student.id]?.[field] ?? '') !== '')) return
    setGradesByStudent((prev) => {
      const next = { ...prev }
      sortedStudents.forEach(({ id }) => {
        next[id] = {
          midtermGrade: next[id]?.midtermGrade ?? '',
          finalGrade: next[id]?.finalGrade ?? '',
          [field]: '',
        }
      })
      return next
    })
    setPendingChanges((prev) => ({ ...prev, [period]: true }))
    toast.success(
      `Cleared ${period === 'MIDTERM' ? 'Midterm' : 'Final'} grades locally. Click Post to save and publish.`
    )
  }

  return {
    gradesByStudent,
    midtermPosted,
    finalPosted,
    pendingChanges,
    isBulkSaving,
    postingPeriod,
    setPostingPeriod,
    isPosting,
    handleLocalChange,
    handleCommitCell,
    handlePasteColumn,
    handleClearColumn,
    handleConfirmPost,
  }
}
