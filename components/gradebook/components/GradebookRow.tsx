import { useMemo } from 'react'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { UserCheckIcon, SaveIcon } from 'lucide-react'
import { getUSTPGrade } from '@/lib/grade-calculator'

interface GradebookRowProps {
  student: any
  calc: any
  record: any
  midtermColumns: any[]
  finalColumns: any[]
  isSaving: boolean
  onUpdateRecord: (studentId: string, field: string, value: number | null) => void
  onUpdateScore: (studentId: string, columnId: string, score: number | null) => void
  onOverrideFinal: (studentId: string, value: string | null) => void
  onOpenDetails: (studentId: string, type: 'attendance'|'quizzes', period: 'MIDTERM'|'FINAL') => void
  getDynamicScoreStyle: (score: number | null | undefined, max: number) => string
}

export function GradebookRow({
  student,
  calc,
  record,
  midtermColumns,
  finalColumns,
  isSaving,
  onUpdateRecord,
  onUpdateScore,
  onOverrideFinal,
  onOpenDetails,
  getDynamicScoreStyle
}: GradebookRowProps) {
  const midtermUSTP = useMemo(() => getUSTPGrade(calc.calculatedMidterm, 'MIDTERM'), [calc.calculatedMidterm])
  const finalUSTP = useMemo(() => getUSTPGrade(calc.calculatedOverallFinal, 'FINAL'), [calc.calculatedOverallFinal])

  return (
    <tr className="hover:bg-muted/30 transition-colors group">
      {/* Student Info */}
      <td className="p-3 border-b border-r bg-background sticky left-0 z-20 group-hover:bg-muted/30 transition-colors align-middle shadow-[1px_0_0_0_rgba(0,0,0,0.05)] dark:shadow-[1px_0_0_0_rgba(255,255,255,0.05)]">
        <div className="font-semibold text-sm">{student.name}</div>
        <div className="text-xs text-muted-foreground">{student.universityId}</div>
      </td>

      {/* Midterm Attendance */}
      <td className="p-3 border-b text-center align-middle relative">
        <div className="absolute inset-y-0 right-0 w-px bg-border/50" />
        <div className="flex items-center justify-center gap-1">
          <Input 
            className="w-16 h-8 text-center bg-transparent border-transparent hover:border-input focus:border-input focus:bg-background transition-colors text-sm"
            type="number"
            placeholder={Math.round(calc.midtermAttendanceVal).toString()}
            value={record?.midtermAttendanceScore ?? ''}
            onChange={(e) => {
              const val = e.target.value ? parseFloat(e.target.value) : null
              onUpdateRecord(student.id, 'midtermAttendanceScore', val)
            }}
          />
          <Button variant="ghost" size="icon-sm" className="h-6 w-6 text-muted-foreground hover:text-primary" onClick={() => onOpenDetails(student.id, 'attendance', 'MIDTERM')}>
            <UserCheckIcon className="size-3" />
          </Button>
        </div>
      </td>

      {/* Midterm Quizzes */}
      <td className="p-3 border-b text-center align-middle relative">
        <div className="absolute inset-y-0 right-0 w-px bg-border/50" />
        <div className="flex items-center justify-center gap-1">
          <Input 
            className="w-16 h-8 text-center bg-transparent border-transparent hover:border-input focus:border-input focus:bg-background transition-colors text-sm"
            type="number"
            placeholder={Math.round(calc.midtermQuizzesVal).toString()}
            value={record?.midtermQuizzesScore ?? ''}
            onChange={(e) => {
              const val = e.target.value ? parseFloat(e.target.value) : null
              onUpdateRecord(student.id, 'midtermQuizzesScore', val)
            }}
          />
          <Button variant="ghost" size="icon-sm" className="h-6 w-6 text-muted-foreground hover:text-primary" onClick={() => onOpenDetails(student.id, 'quizzes', 'MIDTERM')}>
             <UserCheckIcon className="size-3" />
          </Button>
        </div>
      </td>

      {/* Midterm Dynamic Columns */}
      {midtermColumns.map(col => {
        const score = calc.columnScores[col.id]
        return (
          <td key={col.id} className="p-3 border-b text-center align-middle relative">
            <div className="absolute inset-y-0 right-0 w-px bg-border/50" />
            <div className="flex items-center justify-center gap-1">
              <Input 
                className={`w-16 h-8 text-center bg-transparent transition-colors text-sm ${getDynamicScoreStyle(score, col.maxScore)}`}
                type="number"
                placeholder={score !== null && score !== undefined ? Math.round(score).toString() : '-'}
                value={score ?? ''}
                onChange={(e) => {
                  const val = e.target.value ? parseFloat(e.target.value) : null
                  onUpdateScore(student.id, col.id, val)
                }}
              />
            </div>
          </td>
        )
      })}

      {/* Midterm Grade */}
      <td className="p-3 border-b border-r-2 border-r-border/60 text-center align-middle bg-emerald-50/30 dark:bg-emerald-950/20 font-bold">
        <div className="flex flex-col items-center justify-center">
          <span className={`text-base ${midtermUSTP.color}`}>{midtermUSTP.grade}</span>
          <span className="text-[10px] text-muted-foreground mt-0.5 leading-none">{calc.calculatedMidterm.toFixed(2)}%</span>
        </div>
      </td>

      {/* Final Attendance */}
      <td className="p-3 border-b text-center align-middle relative">
        <div className="absolute inset-y-0 right-0 w-px bg-border/50" />
        <div className="flex items-center justify-center gap-1">
          <Input 
            className="w-16 h-8 text-center bg-transparent border-transparent hover:border-input focus:border-input focus:bg-background transition-colors text-sm"
            type="number"
            placeholder={Math.round(calc.finalAttendanceVal).toString()}
            value={record?.finalAttendanceScore ?? ''}
            onChange={(e) => {
              const val = e.target.value ? parseFloat(e.target.value) : null
              onUpdateRecord(student.id, 'finalAttendanceScore', val)
            }}
          />
          <Button variant="ghost" size="icon-sm" className="h-6 w-6 text-muted-foreground hover:text-primary" onClick={() => onOpenDetails(student.id, 'attendance', 'FINAL')}>
            <UserCheckIcon className="size-3" />
          </Button>
        </div>
      </td>

      {/* Final Quizzes */}
      <td className="p-3 border-b text-center align-middle relative">
        <div className="absolute inset-y-0 right-0 w-px bg-border/50" />
        <div className="flex items-center justify-center gap-1">
          <Input 
            className="w-16 h-8 text-center bg-transparent border-transparent hover:border-input focus:border-input focus:bg-background transition-colors text-sm"
            type="number"
            placeholder={Math.round(calc.finalQuizzesVal).toString()}
            value={record?.finalQuizzesScore ?? ''}
            onChange={(e) => {
              const val = e.target.value ? parseFloat(e.target.value) : null
              onUpdateRecord(student.id, 'finalQuizzesScore', val)
            }}
          />
          <Button variant="ghost" size="icon-sm" className="h-6 w-6 text-muted-foreground hover:text-primary" onClick={() => onOpenDetails(student.id, 'quizzes', 'FINAL')}>
            <UserCheckIcon className="size-3" />
          </Button>
        </div>
      </td>

      {/* Final Dynamic Columns */}
      {finalColumns.map(col => {
        const score = calc.columnScores[col.id]
        return (
          <td key={col.id} className="p-3 border-b text-center align-middle relative">
            <div className="absolute inset-y-0 right-0 w-px bg-border/50" />
            <div className="flex items-center justify-center gap-1">
              <Input 
                className={`w-16 h-8 text-center bg-transparent transition-colors text-sm ${getDynamicScoreStyle(score, col.maxScore)}`}
                type="number"
                placeholder={score !== null && score !== undefined ? Math.round(score).toString() : '-'}
                value={score ?? ''}
                onChange={(e) => {
                  const val = e.target.value ? parseFloat(e.target.value) : null
                  onUpdateScore(student.id, col.id, val)
                }}
              />
            </div>
          </td>
        )
      })}

      {/* Final Grade Calculation */}
      <td className="p-3 border-b border-r border-r-border/50 text-center align-middle bg-blue-50/30 dark:bg-blue-950/20 font-bold">
        <div className="flex flex-col items-center justify-center">
          <span className={`text-base ${finalUSTP.color}`}>{finalUSTP.grade}</span>
          <span className="text-[10px] text-muted-foreground mt-0.5 leading-none">{calc.calculatedOverallFinal.toFixed(2)}%</span>
        </div>
      </td>

      {/* Final Override (INC / 5.00) */}
      <td className="p-3 border-b text-center align-middle">
        <select 
          className="bg-transparent border rounded px-2 py-1 text-sm font-semibold focus:ring-1 focus:ring-primary w-24"
          value={record?.finalGradeOverride || ''}
          onChange={(e) => onOverrideFinal(student.id, e.target.value || null)}
        >
          <option value="">Auto ({finalUSTP.grade})</option>
          <option value="INC">INC</option>
          <option value="5.00">5.00 (Drop)</option>
        </select>
      </td>

      {/* Action / Saving State */}
      <td className="p-3 border-b text-center align-middle">
        {isSaving ? (
           <SaveIcon className="size-4 animate-pulse text-muted-foreground mx-auto" />
        ) : (
           <span className="text-xs text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity">Saved</span>
        )}
      </td>
    </tr>
  )
}
