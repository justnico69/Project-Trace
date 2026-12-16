'use client'

import React, { useMemo, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { BookOpenIcon, LockIcon } from 'lucide-react'
import { toast } from 'sonner'
import type { StudentInfo } from '@/lib/grade-calculator'
import type { StudentActivityRow } from '@/lib/grade-feedback'
import {
  getStudentSectionActivitySummaryAction,
  saveStudentPeriodFeedbackAction,
} from '@/app/actions/gradebook'

import {
  useGradebookRecords,
  type GradePeriod,
  type InitialGradebookRecord,
} from './gradebook/hooks/useGradebookRecords'
import { GradebookHeader } from './gradebook/components/GradebookHeader'
import { GradebookTable } from './gradebook/components/GradebookTable'

interface GradebookManagerProps {
  sectionId: string
  students: StudentInfo[]
  initialSettings?: { midtermPosted?: boolean; finalPosted?: boolean } | null
  initialRecords: InitialGradebookRecord[]
}

export function GradebookManager({
  sectionId,
  students,
  initialSettings,
  initialRecords,
}: GradebookManagerProps) {
  const sortedStudents = useMemo(() => {
    return [...students].sort((a, b) =>
      (a.name || '').localeCompare(b.name || '', undefined, { sensitivity: 'base' })
    )
  }, [students])
  const [clearPeriod, setClearPeriod] = useState<GradePeriod | null>(null)
  const [selectedStudent, setSelectedStudent] = useState<StudentInfo | null>(null)
  const [feedbackPeriod, setFeedbackPeriod] = useState<GradePeriod>('MIDTERM')
  const [feedbackDrafts, setFeedbackDrafts] = useState<Record<GradePeriod, string>>({
    MIDTERM: '',
    FINAL: '',
  })
  const [activityRows, setActivityRows] = useState<StudentActivityRow[]>([])
  const [isActivitySummaryLoading, setIsActivitySummaryLoading] = useState(false)
  const [activitySummaryError, setActivitySummaryError] = useState<string | null>(null)
  const [isFeedbackSaving, setIsFeedbackSaving] = useState(false)
  const activitySummaryRequestId = React.useRef(0)

  const {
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
    handleFeedbackSaved,
    handleCommitCell,
    handleStartEditing,
    handleCancelEditing,
    handleSaveCorrections,
    handlePasteColumn,
    handleClearColumn,
    handleConfirmPost,
  } = useGradebookRecords(sectionId, initialRecords, initialSettings)

  const handleOpenStudent = async (student: StudentInfo) => {
    const requestId = ++activitySummaryRequestId.current
    setSelectedStudent(student)
    setFeedbackPeriod('MIDTERM')
    setActivityRows([])
    setActivitySummaryError(null)
    setIsActivitySummaryLoading(true)
    setFeedbackDrafts({
      MIDTERM: gradesByStudent[student.id]?.midtermFeedback ?? '',
      FINAL: gradesByStudent[student.id]?.finalFeedback ?? '',
    })

    try {
      const result = await getStudentSectionActivitySummaryAction({
        sectionId,
        studentId: student.id,
      })
      if (requestId !== activitySummaryRequestId.current) return
      if (!result.success) {
        setActivitySummaryError(result.error)
        toast.error(result.error || 'Failed to load student activity summary.')
        return
      }
      setActivityRows(result.data.activities)
    } catch {
      if (requestId !== activitySummaryRequestId.current) return
      setActivitySummaryError('Could not load this student’s activity summary.')
      toast.error('An error occurred while loading the student activity summary.')
    } finally {
      if (requestId === activitySummaryRequestId.current) {
        setIsActivitySummaryLoading(false)
      }
    }
  }

  const handleSubmitFeedback = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedStudent || isFeedbackSaving) return

    const feedback = feedbackDrafts[feedbackPeriod].trim()
    setIsFeedbackSaving(true)
    try {
      const result = await saveStudentPeriodFeedbackAction({
        sectionId,
        studentId: selectedStudent.id,
        period: feedbackPeriod,
        feedback: feedback || null,
      })
      if (!result.success) {
        toast.error(result.error || 'Failed to submit student feedback.')
        return
      }

      handleFeedbackSaved(selectedStudent.id, feedbackPeriod, result.data.feedback)
      setFeedbackDrafts((prev) => ({ ...prev, [feedbackPeriod]: result.data.feedback ?? '' }))
      toast.success(`${feedbackPeriod === 'MIDTERM' ? 'Midterm' : 'Final'} feedback submitted.`)
    } catch {
      toast.error('An error occurred while submitting student feedback.')
    } finally {
      setIsFeedbackSaving(false)
    }
  }

  const periodLabel = postingPeriod === 'MIDTERM' ? 'Midterm' : 'Final'

  return (
    <Card className="shadow-sm border-border/50 bg-background/50">
      <CardHeader className="border-b bg-muted/20 pb-5 px-4 sm:px-6 pt-6">
        <CardTitle className="text-xl sm:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
          <BookOpenIcon className="size-6 text-primary shrink-0" />
          Class Gradebook
        </CardTitle>
        <CardDescription className="text-xs sm:text-sm text-muted-foreground">
          Enter or paste grades. Click a student to review deployed activities and submit optional period feedback.
        </CardDescription>
      </CardHeader>

      <CardContent className="p-4 sm:p-6">
        <GradebookHeader
          midtermPosted={midtermPosted}
          finalPosted={finalPosted}
          editingPeriods={editingPeriods}
          pendingChanges={pendingChanges}
          isBulkSaving={isBulkSaving}
          onRequestPost={setPostingPeriod}
          onStartEditing={handleStartEditing}
          onCancelEditing={(period) => handleCancelEditing(period, sortedStudents)}
          onSaveCorrections={(period) => handleSaveCorrections(period, sortedStudents)}
        />

        <GradebookTable
          students={sortedStudents}
          gradesByStudent={gradesByStudent}
          midtermPosted={midtermPosted}
          finalPosted={finalPosted}
          editingPeriods={editingPeriods}
          isBulkSaving={isBulkSaving}
          onLocalChange={handleLocalChange}
          onStudentClick={handleOpenStudent}
          onCommitCell={handleCommitCell}
          onPasteColumn={(startIndex, period, text, html) =>
            handlePasteColumn(startIndex, period, text, sortedStudents, html)
          }
          onClearColumn={setClearPeriod}
        />
      </CardContent>

      <Dialog
        open={selectedStudent !== null}
        onOpenChange={(open) => {
          if (!open && !isFeedbackSaving) {
            activitySummaryRequestId.current += 1
            setSelectedStudent(null)
            setIsActivitySummaryLoading(false)
          }
        }}
      >
        <DialogContent className="w-[95vw] sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          {selectedStudent && (
            <>
              <DialogHeader>
                <DialogTitle>{selectedStudent.name} — Activity Summary</DialogTitle>
                <DialogDescription>
                  Review every activity deployed to this section, this student’s submission status and score, and submit optional feedback.
                </DialogDescription>
              </DialogHeader>

              {!isActivitySummaryLoading && !activitySummaryError && (
                <div className="flex flex-wrap gap-2">
                  <Badge variant="outline">{activityRows.length} deployed</Badge>
                  <Badge variant="outline">
                    {activityRows.filter((activity) => activity.submitted).length} submitted
                  </Badge>
                  <Badge variant="outline">
                    {activityRows.filter((activity) => !activity.submitted).length} not submitted
                  </Badge>
                </div>
              )}

              {isActivitySummaryLoading ? (
                <p className="rounded-md border p-4 text-sm text-muted-foreground" role="status">
                  Loading activities...
                </p>
              ) : activitySummaryError ? (
                <p className="rounded-md border p-4 text-sm text-destructive" role="alert">
                  {activitySummaryError}
                </p>
              ) : activityRows.length === 0 ? (
                <p className="rounded-md border p-4 text-sm text-muted-foreground">
                  No activities have been deployed to this section yet.
                </p>
              ) : (
                <div className="max-h-64 overflow-auto rounded-md border">
                  <table className="w-full text-sm">
                    <thead className="sticky top-0 bg-muted">
                      <tr className="border-b text-left">
                        <th className="p-2.5 font-medium">Activity</th>
                        <th className="p-2.5 font-medium">Period</th>
                        <th className="p-2.5 font-medium">Submission</th>
                        <th className="p-2.5 text-right font-medium">Score</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activityRows.map((activity) => (
                        <tr key={activity.id} className="border-b last:border-b-0">
                          <td className="p-2.5">{activity.title}</td>
                          <td className="p-2.5">{activity.period}</td>
                          <td className="p-2.5">
                            {activity.submitted ? 'Submitted' : 'No submission'}
                          </td>
                          <td className="p-2.5 text-right">
                            {activity.score === null ? '—' : `${Math.round(activity.score)}%`}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <form onSubmit={handleSubmitFeedback} className="space-y-3 border-t pt-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <label htmlFor="student-feedback-period" className="text-sm font-medium">
                    Feedback period
                  </label>
                  <select
                    id="student-feedback-period"
                    value={feedbackPeriod}
                    disabled={isFeedbackSaving}
                    onChange={(event) => setFeedbackPeriod(event.target.value as GradePeriod)}
                    className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="MIDTERM">Midterm</option>
                    <option value="FINAL">Final</option>
                  </select>
                </div>
                <Textarea
                  aria-label={`Optional ${feedbackPeriod.toLowerCase()} feedback for ${selectedStudent.name}`}
                  value={feedbackDrafts[feedbackPeriod]}
                  onChange={(event) =>
                    setFeedbackDrafts((prev) => ({
                      ...prev,
                      [feedbackPeriod]: event.target.value,
                    }))
                  }
                  maxLength={2000}
                  rows={4}
                  placeholder="Optional feedback for this student"
                  disabled={isFeedbackSaving}
                />
                <p className="text-xs text-muted-foreground">
                  {(feedbackPeriod === 'MIDTERM' ? midtermPosted : finalPosted)
                    ? 'This feedback will be visible to the student after submission.'
                    : `This feedback will be saved now and shown to the student when ${feedbackPeriod === 'MIDTERM' ? 'Midterm' : 'Final'} grades are posted.`}
                </p>
                <DialogFooter>
                  <Button type="submit" disabled={isFeedbackSaving}>
                    {isFeedbackSaving ? 'Submitting...' : 'Submit Feedback'}
                  </Button>
                </DialogFooter>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Confirm & Post Lock Dialog */}
      <Dialog
        open={postingPeriod !== null}
        onOpenChange={(open) => {
          if (!open && !isPosting) setPostingPeriod(null)
        }}
      >
        <DialogContent className="w-[95vw] sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <LockIcon className="size-5 text-primary" />
              Confirm &amp; Post {periodLabel} Grades?
            </DialogTitle>
            <DialogDescription className="text-sm pt-1">
              Confirming saves pending <strong>{periodLabel}</strong> grades and feedback, makes them visible to students, and <strong>locks them from further editing</strong>.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0 mt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setPostingPeriod(null)}
              disabled={isPosting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => handleConfirmPost(sortedStudents)}
              disabled={isPosting}
            >
              {isPosting ? 'Posting...' : `Confirm & Post ${periodLabel}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={clearPeriod !== null}
        onOpenChange={(open) => {
          if (!open) setClearPeriod(null)
        }}
      >
        <DialogContent className="w-[95vw] sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Clear all {clearPeriod === 'MIDTERM' ? 'Midterm' : 'Final'} grades?</DialogTitle>
            <DialogDescription>
              This clears every grade in the {clearPeriod === 'MIDTERM' ? 'Midterm' : 'Final'} column on this page. The change stays unsaved until you {clearPeriod && (clearPeriod === 'MIDTERM' ? midtermPosted : finalPosted) ? 'save corrections' : 'post that period'}.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0 mt-2">
            <Button type="button" variant="outline" onClick={() => setClearPeriod(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                if (clearPeriod) handleClearColumn(clearPeriod, sortedStudents)
                setClearPeriod(null)
              }}
            >
              Clear Column
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}
