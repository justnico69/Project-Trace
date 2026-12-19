import { useRef, useState } from 'react'
import {
  bulkSavePeriodGradesAction,
  postSectionGradesAction,
} from '@/app/actions/gradebook'
import { normalizeGradeEntry, parseColumnPaste } from '@/lib/excel-grade-parser'
import type { StudentInfo } from '@/lib/grade-calculator'
import { getGradebookDiagnosticError, type GradebookDiagnosticStage } from '@/lib/gradebook-diagnostics'
import { toast } from 'sonner'

export type GradePeriod = 'MIDTERM' | 'FINAL'

function reportGradebookFailure(
  action: 'Submit grades' | 'Save corrections',
  stage: GradebookDiagnosticStage,
  diagnosticId: string,
  error: unknown
) {
  const details = getGradebookDiagnosticError(error)
  console.error(JSON.stringify({
    level: 'error',
    event: 'gradebook_client_request_failed',
    action,
    stage,
    diagnosticId,
    ...details,
  }))

  const message = error instanceof Error ? error.message : String(error)
  toast.error(
    message.includes(diagnosticId) ? message : `${message} (Reference ID: ${diagnosticId})`,
    { duration: 10000 }
  )
}

export interface StudentGradeState {
  midtermGrade: string
  finalGrade: string
  midtermFeedback: string
  finalFeedback: string
}

export interface InitialGradebookRecord {
  studentId: string
  midtermGrade?: string | null
  finalGrade?: string | null
  midtermFeedback?: string | null
  finalFeedback?: string | null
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
        midtermFeedback: rec.midtermFeedback ?? '',
        finalFeedback: rec.finalFeedback ?? '',
      }
    })
    return map
  }

  const [gradesByStudent, setGradesByStudent] = useState<Record<string, StudentGradeState>>(buildInitialMap)
  const savedGradesRef = useRef(buildInitialMap())

  const [midtermPosted, setMidtermPosted] = useState<boolean>(Boolean(initialSettings?.midtermPosted))
  const [finalPosted, setFinalPosted] = useState<boolean>(Boolean(initialSettings?.finalPosted))
  const [editingPeriods, setEditingPeriods] = useState<Record<GradePeriod, boolean>>({
    MIDTERM: false,
    FINAL: false,
  })

  const [pendingChanges, setPendingChanges] = useState<Record<GradePeriod, boolean>>({
    MIDTERM: false,
    FINAL: false,
  })
  const [isBulkSaving, setIsBulkSaving] = useState(false)
  const [postingPeriod, setPostingPeriod] = useState<GradePeriod | null>(null)
  const [isPosting, setIsPosting] = useState(false)

  const handleLocalChange = (studentId: string, period: GradePeriod, value: string) => {
    const periodPosted = period === 'MIDTERM' ? midtermPosted : finalPosted
    if (periodPosted && !editingPeriods[period]) return

    const field = period === 'MIDTERM' ? 'midtermGrade' : 'finalGrade'
    setPendingChanges((prev) => ({ ...prev, [period]: true }))
    setGradesByStudent((prev) => ({
      ...prev,
      [studentId]: {
        midtermGrade: prev[studentId]?.midtermGrade ?? '',
        finalGrade: prev[studentId]?.finalGrade ?? '',
        midtermFeedback: prev[studentId]?.midtermFeedback ?? '',
        finalFeedback: prev[studentId]?.finalFeedback ?? '',
        [field]: value,
      },
    }))
  }

  const handleCommitCell = (studentId: string, period: GradePeriod) => {
    const periodPosted = period === 'MIDTERM' ? midtermPosted : finalPosted
    if (periodPosted && !editingPeriods[period]) return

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
    const periodPosted = period === 'MIDTERM' ? midtermPosted : finalPosted
    if (periodPosted && !editingPeriods[period]) {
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
          midtermFeedback: next[studentId]?.midtermFeedback ?? '',
          finalFeedback: next[studentId]?.finalFeedback ?? '',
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
      periodPosted
        ? `Pasted ${entries.length} ${period === 'MIDTERM' ? 'Midterm' : 'Final'} correction${entries.length === 1 ? '' : 's'}. Save corrections to update students.${extraNote}`
        : `Pasted ${entries.length} ${period === 'MIDTERM' ? 'Midterm' : 'Final'} grade${entries.length === 1 ? '' : 's'}. Click Post to save and publish.${extraNote}`
    )

    return true
  }

  const handleConfirmPost = async (sortedStudents: StudentInfo[]) => {
    if (!postingPeriod) return

    const period = postingPeriod
    const field = period === 'MIDTERM' ? 'midtermGrade' : 'finalGrade'
    const entries: Array<{ studentId: string; grade: string | null; feedback: string | null }> = []
    for (const [index, student] of sortedStudents.entries()) {
      const rawGrade = gradesByStudent[student.id]?.[field] ?? ''
      const parsed = normalizeGradeEntry(rawGrade)
      if (parsed.error) {
        toast.error(`Row ${index + 1} (${student.name}): ${parsed.error}`)
        return
      }
      const feedbackField = period === 'MIDTERM' ? 'midtermFeedback' : 'finalFeedback'
      entries.push({
        studentId: student.id,
        grade: parsed.value,
        feedback: gradesByStudent[student.id]?.[feedbackField]?.trim() || null,
      })
    }

    setIsPosting(true)
    setIsBulkSaving(true)
    let gradesSaved = false
    let stage: 'save' | 'post' = 'save'
    const diagnosticId = crypto.randomUUID()
    try {
      if (pendingChanges[period]) {
        const saveRes = await bulkSavePeriodGradesAction({
          sectionId,
          period,
          diagnosticId,
          entries,
        })
        if (!saveRes.success) {
          reportGradebookFailure('Submit grades', 'save', diagnosticId, saveRes.error)
          return
        }
        gradesSaved = true
        updateSavedGrades(period, entries)
        setPendingChanges((prev) => ({ ...prev, [period]: false }))
      }

      stage = 'post'
      const res = await postSectionGradesAction({
        sectionId,
        period,
        diagnosticId,
      })

      if (res.success) {
        if (period === 'MIDTERM') setMidtermPosted(true)
        else setFinalPosted(true)
        updateSavedGrades(period, entries)
        toast.success(
          `${period === 'MIDTERM' ? 'Midterm' : 'Final'} grades posted and locked! Students can now view them.`
        )
        setPostingPeriod(null)
      } else {
        reportGradebookFailure(
          'Submit grades',
          'post',
          diagnosticId,
          gradesSaved
            ? `Grades were saved, but could not be posted: ${res.error || 'Unknown error'}`
            : res.error || 'Failed to post grades'
        )
      }
    } catch (error) {
      reportGradebookFailure(
        'Submit grades',
        stage,
        diagnosticId,
        gradesSaved && stage === 'post'
          ? 'Grades were saved, but an error occurred while posting them.'
          : error
      )
    } finally {
      setIsPosting(false)
      setIsBulkSaving(false)
    }
  }

  const handleClearColumn = (period: GradePeriod, sortedStudents: StudentInfo[]) => {
    const periodPosted = period === 'MIDTERM' ? midtermPosted : finalPosted
    if (periodPosted && !editingPeriods[period]) {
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
          midtermFeedback: next[id]?.midtermFeedback ?? '',
          finalFeedback: next[id]?.finalFeedback ?? '',
          [field]: '',
        }
      })
      return next
    })
    setPendingChanges((prev) => ({ ...prev, [period]: true }))
    toast.success(
      periodPosted
        ? `Cleared ${period === 'MIDTERM' ? 'Midterm' : 'Final'} grades locally. Save corrections to update students.`
        : `Cleared ${period === 'MIDTERM' ? 'Midterm' : 'Final'} grades locally. Click Post to save and publish.`
    )
  }

  const updateSavedGrades = (
    period: GradePeriod,
    entries: Array<{ studentId: string; grade: string | null; feedback?: string | null }>
  ) => {
    const gradeField = period === 'MIDTERM' ? 'midtermGrade' : 'finalGrade'
    const feedbackField = period === 'MIDTERM' ? 'midtermFeedback' : 'finalFeedback'
    const next = { ...savedGradesRef.current }
    setGradesByStudent((prev) => {
      const current = { ...prev }
      entries.forEach(({ studentId, grade, feedback }) => {
        current[studentId] = {
          midtermGrade: current[studentId]?.midtermGrade ?? '',
          finalGrade: current[studentId]?.finalGrade ?? '',
          midtermFeedback: current[studentId]?.midtermFeedback ?? '',
          finalFeedback: current[studentId]?.finalFeedback ?? '',
          [gradeField]: grade ?? '',
          ...(feedback === undefined ? {} : { [feedbackField]: feedback ?? '' }),
        }
      })
      return current
    })
    entries.forEach(({ studentId, grade, feedback }) => {
      next[studentId] = {
        midtermGrade: next[studentId]?.midtermGrade ?? '',
        finalGrade: next[studentId]?.finalGrade ?? '',
        midtermFeedback: next[studentId]?.midtermFeedback ?? '',
        finalFeedback: next[studentId]?.finalFeedback ?? '',
        [gradeField]: grade ?? '',
        ...(feedback === undefined ? {} : { [feedbackField]: feedback ?? '' }),
      }
    })
    savedGradesRef.current = next
  }

  const handleFeedbackSaved = (studentId: string, period: GradePeriod, feedback: string | null) => {
    const field = period === 'MIDTERM' ? 'midtermFeedback' : 'finalFeedback'
    const value = feedback ?? ''
    setGradesByStudent((prev) => ({
      ...prev,
      [studentId]: {
        midtermGrade: prev[studentId]?.midtermGrade ?? '',
        finalGrade: prev[studentId]?.finalGrade ?? '',
        midtermFeedback: prev[studentId]?.midtermFeedback ?? '',
        finalFeedback: prev[studentId]?.finalFeedback ?? '',
        [field]: value,
      },
    }))
    savedGradesRef.current = {
      ...savedGradesRef.current,
      [studentId]: {
        midtermGrade: savedGradesRef.current[studentId]?.midtermGrade ?? '',
        finalGrade: savedGradesRef.current[studentId]?.finalGrade ?? '',
        midtermFeedback: savedGradesRef.current[studentId]?.midtermFeedback ?? '',
        finalFeedback: savedGradesRef.current[studentId]?.finalFeedback ?? '',
        [field]: value,
      },
    }
  }

  const handleStartEditing = (period: GradePeriod) => {
    const periodPosted = period === 'MIDTERM' ? midtermPosted : finalPosted
    if (!periodPosted) return
    setPendingChanges((prev) => ({ ...prev, [period]: false }))
    setEditingPeriods((prev) => ({ ...prev, [period]: true }))
  }

  const handleCancelEditing = (period: GradePeriod, sortedStudents: StudentInfo[]) => {
    const gradeField = period === 'MIDTERM' ? 'midtermGrade' : 'finalGrade'
    const feedbackField = period === 'MIDTERM' ? 'midtermFeedback' : 'finalFeedback'
    setGradesByStudent((prev) => {
      const next = { ...prev }
      sortedStudents.forEach(({ id }) => {
        next[id] = {
          midtermGrade: next[id]?.midtermGrade ?? '',
          finalGrade: next[id]?.finalGrade ?? '',
          midtermFeedback: next[id]?.midtermFeedback ?? '',
          finalFeedback: next[id]?.finalFeedback ?? '',
          [gradeField]: savedGradesRef.current[id]?.[gradeField] ?? '',
          [feedbackField]: savedGradesRef.current[id]?.[feedbackField] ?? '',
        }
      })
      return next
    })
    setPendingChanges((prev) => ({ ...prev, [period]: false }))
    setEditingPeriods((prev) => ({ ...prev, [period]: false }))
  }

  const handleSaveCorrections = async (period: GradePeriod, sortedStudents: StudentInfo[]) => {
    if (!editingPeriods[period] || !pendingChanges[period]) return

    const field = period === 'MIDTERM' ? 'midtermGrade' : 'finalGrade'
    const feedbackField = period === 'MIDTERM' ? 'midtermFeedback' : 'finalFeedback'
    const entries: Array<{ studentId: string; grade: string | null; feedback: string | null }> = []
    for (const [index, student] of sortedStudents.entries()) {
      const rawGrade = gradesByStudent[student.id]?.[field] ?? ''
      const parsed = normalizeGradeEntry(rawGrade)
      if (parsed.error) {
        toast.error(`Row ${index + 1} (${student.name}): ${parsed.error}`)
        return
      }
      entries.push({
        studentId: student.id,
        grade: parsed.value,
        feedback: gradesByStudent[student.id]?.[feedbackField]?.trim() || null,
      })
    }

    if (entries.length === 0) return

    setIsBulkSaving(true)
    const diagnosticId = crypto.randomUUID()
    try {
      const res = await bulkSavePeriodGradesAction({
        sectionId,
        period,
        diagnosticId,
        entries,
      })
      if (!res.success) {
        reportGradebookFailure('Save corrections', 'save', diagnosticId, res.error)
        return
      }
      updateSavedGrades(period, entries)
      setPendingChanges((prev) => ({ ...prev, [period]: false }))
      setEditingPeriods((prev) => ({ ...prev, [period]: false }))
      toast.success(`${period === 'MIDTERM' ? 'Midterm' : 'Final'} corrections saved and visible to students.`)
    } catch (error) {
      reportGradebookFailure('Save corrections', 'save', diagnosticId, error)
    } finally {
      setIsBulkSaving(false)
    }
  }

  return {
    gradesByStudent,
    midtermPosted,
    finalPosted,
    editingPeriods,
    pendingChanges,
    isBulkSaving,
    postingPeriod,
    setPostingPeriod,
    isPosting,
    handleLocalChange,
    handleCommitCell,
    handleFeedbackSaved,
    handleStartEditing,
    handleCancelEditing,
    handleSaveCorrections,
    handlePasteColumn,
    handleClearColumn,
    handleConfirmPost,
  }
}
