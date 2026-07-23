import { Button } from '@/components/ui/button'
import { Trash2Icon } from 'lucide-react'
import { GradebookRow } from './GradebookRow'
import { calculateStudentGrade } from '@/lib/grade-calculator'

interface GradebookTableProps {
  students: any[]
  columns: any[]
  settings: any
  records: any
  scores: any[]
  sessions: any[]
  submissions: any[]
  deployedActivities: any[]
  savingStudents: Record<string, boolean>
  onUpdateRecord: (studentId: string, field: string, value: number | null) => void
  onUpdateScore: (studentId: string, columnId: string, score: number | null) => void
  onOverrideFinal: (studentId: string, value: string | null) => void
  onOpenDetails: (studentId: string, type: 'attendance'|'quizzes', period: 'MIDTERM'|'FINAL') => void
  onDeleteColumn: (columnId: string, columnName: string) => void
  getDynamicScoreStyle: (score: number | null | undefined, max: number) => string
}

export function GradebookTable({
  students,
  columns,
  settings,
  records,
  scores,
  sessions,
  submissions,
  deployedActivities,
  savingStudents,
  onUpdateRecord,
  onUpdateScore,
  onOverrideFinal,
  onOpenDetails,
  onDeleteColumn,
  getDynamicScoreStyle
}: GradebookTableProps) {
  const midtermColumns = columns.filter(c => c.period === 'MIDTERM')
  const finalColumns = columns.filter(c => c.period === 'FINAL')

  return (
    <div className="border rounded-xl overflow-hidden bg-card shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left border-collapse min-w-max">
          <thead>
            {/* Top Header Grouping */}
            <tr className="bg-muted/40 border-b text-muted-foreground uppercase text-[10px] tracking-wider font-bold">
              <th className="p-2 border-r text-center sticky left-0 z-20 bg-muted/95 backdrop-blur-xs w-48">Student Info</th>
              <th colSpan={2 + midtermColumns.length + 1} className="p-2 border-r-2 border-r-border/60 text-center bg-emerald-50/30 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-400">Midterm Period ({settings.midtermContributionWeight}%)</th>
              <th colSpan={2 + finalColumns.length + 1} className="p-2 border-r text-center bg-blue-50/30 dark:bg-blue-950/20 text-blue-800 dark:text-blue-400">Final Period ({settings.finalContributionWeight}%)</th>
              <th colSpan={2} className="p-2 text-center text-primary">Final Override & Status</th>
            </tr>
            {/* Sub Header (Actual Columns) */}
            <tr className="bg-muted/20 border-b text-xs font-semibold text-muted-foreground whitespace-nowrap">
              <th className="p-3 border-r sticky left-0 z-20 bg-background shadow-[1px_0_0_0_rgba(0,0,0,0.05)] dark:shadow-[1px_0_0_0_rgba(255,255,255,0.05)] w-48">Student</th>
              
              <th className="p-3 border-r font-medium text-center relative group min-w-[100px]">
                Midterm Attendance<br/><span className="text-[10px] opacity-70">({settings.midtermAttendanceWeight}%)</span>
              </th>
              <th className="p-3 border-r font-medium text-center relative group min-w-[100px]">
                Midterm Quizzes<br/><span className="text-[10px] opacity-70">({settings.midtermQuizzesWeight}%)</span>
              </th>
              {midtermColumns.map(col => (
                <th key={col.id} className="p-3 border-r font-medium text-center relative group min-w-[100px]">
                  {col.name}<br/><span className="text-[10px] opacity-70">({col.weight}%) max: {col.maxScore}</span>
                  <Button variant="ghost" size="icon-sm" className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 h-5 w-5 text-destructive" onClick={() => onDeleteColumn(col.id, col.name)}>
                    <Trash2Icon className="size-3" />
                  </Button>
                </th>
              ))}
              <th className="p-3 border-r-2 border-r-border/60 font-bold text-center text-emerald-700 dark:text-emerald-400 bg-emerald-50/30 dark:bg-emerald-950/20 min-w-[100px]">
                Midterm Grade
              </th>

              <th className="p-3 border-r font-medium text-center relative group min-w-[100px]">
                Final Attendance<br/><span className="text-[10px] opacity-70">({settings.finalAttendanceWeight}%)</span>
              </th>
              <th className="p-3 border-r font-medium text-center relative group min-w-[100px]">
                Final Quizzes<br/><span className="text-[10px] opacity-70">({settings.finalQuizzesWeight}%)</span>
              </th>
              {finalColumns.map(col => (
                <th key={col.id} className="p-3 border-r font-medium text-center relative group min-w-[100px]">
                  {col.name}<br/><span className="text-[10px] opacity-70">({col.weight}%) max: {col.maxScore}</span>
                  <Button variant="ghost" size="icon-sm" className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 h-5 w-5 text-destructive" onClick={() => onDeleteColumn(col.id, col.name)}>
                    <Trash2Icon className="size-3" />
                  </Button>
                </th>
              ))}
              <th className="p-3 border-r font-bold text-center text-blue-700 dark:text-blue-400 bg-blue-50/30 dark:bg-blue-950/20 min-w-[100px]">
                Final Grade
              </th>

              <th className="p-3 border-r font-medium text-center min-w-[100px]">USTP Rating</th>
              <th className="p-3 text-center min-w-[60px]">Status</th>
            </tr>
          </thead>
          <tbody>
            {students.length === 0 ? (
              <tr>
                <td colSpan={100} className="p-8 text-center text-muted-foreground italic">No students enrolled in this section.</td>
              </tr>
            ) : (
              students.map(student => {
                const record = records[student.id]
                const calc = calculateStudentGrade(
                  student,
                  settings,
                  record,
                  sessions,
                  submissions,
                  columns,
                  scores,
                  deployedActivities
                )

                return (
                  <GradebookRow 
                    key={student.id}
                    student={student}
                    calc={calc}
                    record={record}
                    midtermColumns={midtermColumns}
                    finalColumns={finalColumns}
                    isSaving={!!savingStudents[student.id]}
                    onUpdateRecord={onUpdateRecord}
                    onUpdateScore={onUpdateScore}
                    onOverrideFinal={onOverrideFinal}
                    onOpenDetails={onOpenDetails}
                    getDynamicScoreStyle={getDynamicScoreStyle}
                  />
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
