import React from 'react'
import { Input } from '@/components/ui/input'
import type { StudentInfo } from '@/lib/grade-calculator'
import type { GradePeriod, StudentGradeState } from '../hooks/useGradebookRecords'

interface GradebookRowProps {
  index: number
  student: StudentInfo
  grades: StudentGradeState
  midtermPosted: boolean
  finalPosted: boolean
  midtermEditing: boolean
  finalEditing: boolean
  onLocalChange: (studentId: string, period: GradePeriod, value: string) => void
  onStudentClick: (student: StudentInfo) => void
  onCommitCell: (studentId: string, period: GradePeriod) => void
  onPasteColumn: (startIndex: number, period: GradePeriod, rawText: string, htmlText?: string) => Promise<boolean>
}

export function GradebookRow({
  index,
  student,
  grades,
  midtermPosted,
  finalPosted,
  midtermEditing,
  finalEditing,
  onLocalChange,
  onStudentClick,
  onCommitCell,
  onPasteColumn,
}: GradebookRowProps) {
  const handlePaste = (period: GradePeriod) => async (e: React.ClipboardEvent<HTMLInputElement>) => {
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

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.currentTarget.blur()
    }
  }

  return (
    <tr className="hover:bg-muted/30 transition-colors border-b last:border-b-0">
      <td className="p-3 border-r text-xs text-muted-foreground w-12 text-center">
        {index + 1}
      </td>
      <td className="p-3 border-r align-middle">
        <button
          type="button"
          onClick={() => onStudentClick(student)}
          aria-label={`View ${student.name}'s activity summary and feedback`}
          className="text-left font-semibold text-sm text-primary hover:underline underline-offset-2"
        >
          {student.name}
        </button>
        <div className="text-xs text-muted-foreground font-mono">{student.universityId}</div>
      </td>
      <td className="p-2.5 border-r text-center align-middle">
        <Input
          aria-label={`Midterm grade for ${student.name}`}
          value={grades.midtermGrade}
          disabled={midtermPosted && !midtermEditing}
          placeholder="—"
          onChange={(e) => onLocalChange(student.id, 'MIDTERM', e.target.value)}
          onBlur={() => onCommitCell(student.id, 'MIDTERM')}
          onPaste={handlePaste('MIDTERM')}
          onKeyDown={handleKeyDown}
          className={`w-full max-w-[120px] h-9 text-center text-sm font-semibold transition-colors ${
            midtermPosted && !midtermEditing
              ? 'bg-muted/50 text-muted-foreground cursor-not-allowed'
              : 'bg-background'
          }`}
        />
      </td>
      <td className="p-2.5 text-center align-middle">
        <Input
          aria-label={`Final grade for ${student.name}`}
          value={grades.finalGrade}
          disabled={finalPosted && !finalEditing}
          placeholder="—"
          onChange={(e) => onLocalChange(student.id, 'FINAL', e.target.value)}
          onBlur={() => onCommitCell(student.id, 'FINAL')}
          onPaste={handlePaste('FINAL')}
          onKeyDown={handleKeyDown}
          className={`w-full max-w-[120px] h-9 text-center text-sm font-semibold transition-colors ${
            finalPosted && !finalEditing
              ? 'bg-muted/50 text-muted-foreground cursor-not-allowed'
              : 'bg-background'
          }`}
        />
      </td>
    </tr>
  )
}
