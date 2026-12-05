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
  onLocalChange: (studentId: string, period: GradePeriod, value: string) => void
  onCommitCell: (studentId: string, period: GradePeriod) => void
  onPasteColumn: (startIndex: number, period: GradePeriod, rawText: string, htmlText?: string) => Promise<boolean>
}

export function GradebookRow({
  index,
  student,
  grades,
  midtermPosted,
  finalPosted,
  onLocalChange,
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
        <div className="font-semibold text-sm text-foreground">{student.name}</div>
        <div className="text-xs text-muted-foreground font-mono">{student.universityId}</div>
      </td>
      <td className="p-2.5 border-r text-center align-middle">
        <div className="flex items-center justify-center">
          <Input
            aria-label={`Midterm grade for ${student.name}`}
            value={grades.midtermGrade}
            disabled={midtermPosted}
            placeholder="—"
            onChange={(e) => onLocalChange(student.id, 'MIDTERM', e.target.value)}
            onBlur={() => onCommitCell(student.id, 'MIDTERM')}
            onPaste={handlePaste('MIDTERM')}
            onKeyDown={handleKeyDown}
            className={`w-full max-w-[120px] h-9 text-center text-sm font-semibold transition-colors ${
              midtermPosted
                ? 'bg-muted/50 text-muted-foreground cursor-not-allowed'
                : 'bg-background'
            }`}
          />
        </div>
      </td>
      <td className="p-2.5 text-center align-middle">
        <div className="flex items-center justify-center">
          <Input
            aria-label={`Final grade for ${student.name}`}
            value={grades.finalGrade}
            disabled={finalPosted}
            placeholder="—"
            onChange={(e) => onLocalChange(student.id, 'FINAL', e.target.value)}
            onBlur={() => onCommitCell(student.id, 'FINAL')}
            onPaste={handlePaste('FINAL')}
            onKeyDown={handleKeyDown}
            className={`w-full max-w-[120px] h-9 text-center text-sm font-semibold transition-colors ${
              finalPosted
                ? 'bg-muted/50 text-muted-foreground cursor-not-allowed'
                : 'bg-background'
            }`}
          />
        </div>
      </td>
    </tr>
  )
}
