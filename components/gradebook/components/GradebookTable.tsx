import React from 'react'
import { LockIcon, Trash2Icon } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import type { StudentInfo } from '@/lib/grade-calculator'
import type { GradePeriod, StudentGradeState } from '../hooks/useGradebookRecords'
import { GradebookRow } from './GradebookRow'

interface GradebookTableProps {
  students: StudentInfo[]
  gradesByStudent: Record<string, StudentGradeState>
  midtermPosted: boolean
  finalPosted: boolean
  editingPeriods: Record<GradePeriod, boolean>
  isBulkSaving: boolean
  onLocalChange: (studentId: string, period: GradePeriod, value: string) => void
  onStudentClick: (student: StudentInfo) => void
  onCommitCell: (studentId: string, period: GradePeriod) => void
  onPasteColumn: (startIndex: number, period: GradePeriod, rawText: string, htmlText?: string) => Promise<boolean>
  onClearColumn: (period: GradePeriod) => void
}

export function GradebookTable({
  students,
  gradesByStudent,
  midtermPosted,
  finalPosted,
  editingPeriods,
  isBulkSaving,
  onLocalChange,
  onStudentClick,
  onCommitCell,
  onPasteColumn,
  onClearColumn,
}: GradebookTableProps) {
  if (students.length === 0) {
    return (
      <div className="border rounded-xl p-8 text-center text-sm text-muted-foreground italic bg-card">
        No students enrolled in this section.
      </div>
    )
  }

  const handleMobilePaste =
    (index: number, period: GradePeriod) =>
    async (e: React.ClipboardEvent<HTMLInputElement>) => {
      const text = e.clipboardData.getData('text/plain')
      const html = e.clipboardData.getData('text/html')
      if (!text && !html) return
      const rows = text.split(/\r\n|\n|\r/).filter((line) => line.trim() !== '')
      const htmlRows = html.match(/<tr[\s>]/gi) ?? []
      if (rows.length > 1 || htmlRows.length > 1) {
        e.preventDefault()
        await onPasteColumn(index, period, text, html)
      }
    }

  return (
    <>
      {/* Desktop Table */}
      <div className="hidden md:block border rounded-xl overflow-hidden bg-card shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="bg-muted/30 border-b text-xs font-semibold text-muted-foreground">
                <th className="p-3 border-r text-center w-12">#</th>
                <th className="p-3 border-r">Student</th>
                <th className="p-2 border-r text-center w-44">
                  <div className="flex items-center justify-center gap-1">
                    Midterm Grade
                    {midtermPosted && !editingPeriods.MIDTERM && <LockIcon className="size-3.5 text-emerald-600" />}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-7 text-muted-foreground hover:text-destructive"
                      aria-label="Clear all midterm grades"
                      title="Clear all midterm grades"
                      disabled={(midtermPosted && !editingPeriods.MIDTERM) || isBulkSaving}
                      onClick={() => onClearColumn('MIDTERM')}
                    >
                      <Trash2Icon className="size-3.5" />
                    </Button>
                  </div>
                </th>
                <th className="p-2 text-center w-44">
                  <div className="flex items-center justify-center gap-1">
                    Final Grade
                    {finalPosted && !editingPeriods.FINAL && <LockIcon className="size-3.5 text-emerald-600" />}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-7 text-muted-foreground hover:text-destructive"
                      aria-label="Clear all final grades"
                      title="Clear all final grades"
                      disabled={(finalPosted && !editingPeriods.FINAL) || isBulkSaving}
                      onClick={() => onClearColumn('FINAL')}
                    >
                      <Trash2Icon className="size-3.5" />
                    </Button>
                  </div>
                </th>
              </tr>
            </thead>
            <tbody>
              {students.map((student, idx) => {
                const grades = gradesByStudent[student.id] ?? {
                  midtermGrade: '',
                  finalGrade: '',
                  midtermFeedback: '',
                  finalFeedback: '',
                }
                return (
                  <GradebookRow
                    key={student.id}
                    index={idx}
                    student={student}
                    grades={grades}
                    midtermPosted={midtermPosted}
                    finalPosted={finalPosted}
                    midtermEditing={editingPeriods.MIDTERM}
                    finalEditing={editingPeriods.FINAL}
                    onLocalChange={onLocalChange}
                    onStudentClick={onStudentClick}
                    onCommitCell={onCommitCell}
                    onPasteColumn={onPasteColumn}
                  />
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Card List */}
      <div className="md:hidden space-y-3">
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={(midtermPosted && !editingPeriods.MIDTERM) || isBulkSaving}
            onClick={() => onClearColumn('MIDTERM')}
          >
            <Trash2Icon className="size-3.5" />
            Clear Midterm
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={(finalPosted && !editingPeriods.FINAL) || isBulkSaving}
            onClick={() => onClearColumn('FINAL')}
          >
            <Trash2Icon className="size-3.5" />
            Clear Final
          </Button>
        </div>
        {students.map((student, idx) => {
          const grades = gradesByStudent[student.id] ?? {
            midtermGrade: '',
            finalGrade: '',
            midtermFeedback: '',
            finalFeedback: '',
          }
          return (
            <div key={student.id} className="rounded-xl border bg-card p-3.5 space-y-3 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => onStudentClick(student)}
                    aria-label={`View ${student.name}'s activity summary and feedback`}
                    className="truncate text-left font-semibold text-sm text-primary hover:underline underline-offset-2"
                  >
                    {idx + 1}. {student.name}
                  </button>
                  <div className="text-xs text-muted-foreground font-mono">
                    {student.universityId}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <div className="text-[11px] font-medium text-muted-foreground flex items-center justify-between gap-1">
                    <span className="flex items-center gap-1">
                      Midterm
                      {midtermPosted && !editingPeriods.MIDTERM && <LockIcon className="size-3 text-emerald-600" />}
                    </span>
                  </div>
                  <Input
                    aria-label={`Midterm grade for ${student.name}`}
                    value={grades.midtermGrade}
                    disabled={midtermPosted && !editingPeriods.MIDTERM}
                    placeholder="—"
                    onChange={(e) => onLocalChange(student.id, 'MIDTERM', e.target.value)}
                    onBlur={() => onCommitCell(student.id, 'MIDTERM')}
                    onPaste={handleMobilePaste(idx, 'MIDTERM')}
                    className="h-10 text-center text-sm font-semibold"
                  />
                </div>
                <div className="space-y-1">
                  <div className="text-[11px] font-medium text-muted-foreground flex items-center justify-between gap-1">
                    <span className="flex items-center gap-1">
                      Final
                      {finalPosted && !editingPeriods.FINAL && <LockIcon className="size-3 text-emerald-600" />}
                    </span>
                  </div>
                  <Input
                    aria-label={`Final grade for ${student.name}`}
                    value={grades.finalGrade}
                    disabled={finalPosted && !editingPeriods.FINAL}
                    placeholder="—"
                    onChange={(e) => onLocalChange(student.id, 'FINAL', e.target.value)}
                    onBlur={() => onCommitCell(student.id, 'FINAL')}
                    onPaste={handleMobilePaste(idx, 'FINAL')}
                    className="h-10 text-center text-sm font-semibold"
                  />
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </>
  )
}
