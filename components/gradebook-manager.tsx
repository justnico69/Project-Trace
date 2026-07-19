'use client'

import React, { useState, useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { saveGradebookRecordAction, updateGradebookSettingsAction } from '@/app/actions/gradebook'
import { toast } from 'sonner'
import { Settings2Icon, SaveIcon, CalculatorIcon, AlertTriangleIcon, CheckCircle2Icon } from 'lucide-react'

import { getUSTPGrade, calculateStudentGrade } from '@/lib/grade-calculator'

interface GradebookManagerProps {
  sectionId: string
  students: any[]
  initialSettings: any
  initialRecords: any[]
  sessions: any[]
  submissions: any[]
}

const DEFAULT_SETTINGS = {
  midtermQuizzesWeight: 20,
  midtermAttendanceWeight: 10,
  midtermPerformanceWeight: 20,
  midtermPitWeight: 20,
  midtermPrelimExamWeight: 15,
  midtermExamWeight: 15,

  finalQuizzesWeight: 20,
  finalAttendanceWeight: 10,
  finalPerformanceWeight: 20,
  finalPitWeight: 20,
  finalExamWeight: 30,

  midtermContributionWeight: 33.33,
  finalContributionWeight: 66.67,
}

export function GradebookManager({
  sectionId,
  students,
  initialSettings,
  initialRecords,
  sessions,
  submissions,
}: GradebookManagerProps) {
  const [showSettings, setShowSettings] = useState(false)
  const [settings, setSettings] = useState(initialSettings || DEFAULT_SETTINGS)
  const [records, setRecords] = useState<Record<string, any>>(() => {
    const initialMap: Record<string, any> = {}
    initialRecords.forEach((rec) => {
      initialMap[rec.studentId] = rec
    })
    return initialMap
  })

  const [savingStudents, setSavingStudents] = useState<Record<string, boolean>>({})
  const [isSavingSettings, setIsSavingSettings] = useState(false)

  // Calculate sums for validation
  const midtermSum = useMemo(() => {
    return (
      Number(settings.midtermQuizzesWeight) +
      Number(settings.midtermAttendanceWeight) +
      Number(settings.midtermPerformanceWeight) +
      Number(settings.midtermPitWeight) +
      Number(settings.midtermPrelimExamWeight) +
      Number(settings.midtermExamWeight)
    )
  }, [settings])

  const finalSum = useMemo(() => {
    return (
      Number(settings.finalQuizzesWeight) +
      Number(settings.finalAttendanceWeight) +
      Number(settings.finalPerformanceWeight) +
      Number(settings.finalPitWeight) +
      Number(settings.finalExamWeight)
    )
  }, [settings])

  const overallSum = useMemo(() => {
    return Number(settings.midtermContributionWeight) + Number(settings.finalContributionWeight)
  }, [settings])

  const isSettingsValid = useMemo(() => {
    return (
      Math.abs(midtermSum - 100) < 0.1 &&
      Math.abs(finalSum - 100) < 0.1 &&
      Math.abs(overallSum - 100) < 0.1
    )
  }, [midtermSum, finalSum, overallSum])

  const handleSettingsChange = (field: string, value: string) => {
    setSettings((prev: any) => ({
      ...prev,
      [field]: parseFloat(value) || 0,
    }))
  }

  const saveSettings = async () => {
    if (!isSettingsValid) {
      toast.error('Cannot save. Weights must sum to 100% for all periods.')
      return
    }
    setIsSavingSettings(true)
    const res = await updateGradebookSettingsAction({
      sectionId,
      ...settings,
    })
    if (res.success) {
      toast.success('Gradebook weights updated successfully!')
      setShowSettings(false)
    } else {
      toast.error(res.error || 'Failed to save settings')
    }
    setIsSavingSettings(false)
  }

  // Calculate dynamic grades for a student
  const studentGrades = useMemo(() => {
    return students.map((student) => {
      const record = records[student.id] || {}
      return calculateStudentGrade(student, settings, record, sessions, submissions)
    })
  }, [students, records, sessions, submissions, settings])

  const handleGradeChange = async (studentId: string, field: string, value: string) => {
    // Optimistically update local state
    const numValue = value === '' ? null : Math.max(0, Math.min(100, parseFloat(value) || 0))
    
    setRecords((prev) => {
      const studentRec = prev[studentId] || {}
      return {
        ...prev,
        [studentId]: {
          ...studentRec,
          [field]: numValue,
        },
      }
    })
  }

  const saveStudentGrade = async (studentId: string, field: string, value: string) => {
    const numValue = value === '' ? null : Math.max(0, Math.min(100, parseFloat(value) || 0))
    setSavingStudents((prev) => ({ ...prev, [studentId]: true }))
    
    const record = records[studentId] || {}
    const res = await saveGradebookRecordAction({
      sectionId,
      studentId,
      ...record,
      [field]: numValue, // make sure we send the newest value
    })

    if (!res.success) {
      toast.error(res.error || 'Failed to save grade')
    }
    setSavingStudents((prev) => ({ ...prev, [studentId]: false }))
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Settings weights header */}
      <div className="flex justify-between items-center bg-card border border-border/40 p-4 rounded-xl shadow-xs">
        <div className="flex items-center gap-3">
          <CalculatorIcon className="size-5 text-green-600 dark:text-green-400" />
          <div>
            <h3 className="text-sm font-semibold">Grade Calculation Active</h3>
            <p className="text-xs text-muted-foreground">
              Midterm Grade ({settings.midtermContributionWeight}%) + Final Period ({settings.finalContributionWeight}%)
            </p>
          </div>
        </div>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={() => setShowSettings(!showSettings)}
          className="gap-2"
        >
          <Settings2Icon className="size-4" />
          {showSettings ? 'Close Settings' : 'Configure Weights'}
        </Button>
      </div>

      {/* Settings Form */}
      {showSettings && (
        <Card className="border border-border/40 bg-muted/20">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Settings2Icon className="size-4" />
              Configure Grade Percentages
            </CardTitle>
            <CardDescription>
              Set the contribution weights for each component. Each period must total exactly 100%.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Midterm Column */}
              <div className="flex flex-col gap-4 p-4 rounded-lg border bg-card/50">
                <h4 className="font-semibold text-sm border-b pb-2 flex justify-between">
                  <span>Midterm Period Weights</span>
                  <Badge variant={Math.abs(midtermSum - 100) < 0.1 ? 'secondary' : 'destructive'}>
                    Total: {midtermSum}%
                  </Badge>
                </h4>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="text-muted-foreground block mb-1">Quizzes %</label>
                    <Input 
                      type="number" 
                      value={settings.midtermQuizzesWeight} 
                      onChange={e => handleSettingsChange('midtermQuizzesWeight', e.target.value)} 
                    />
                  </div>
                  <div>
                    <label className="text-muted-foreground block mb-1">Attendance %</label>
                    <Input 
                      type="number" 
                      value={settings.midtermAttendanceWeight} 
                      onChange={e => handleSettingsChange('midtermAttendanceWeight', e.target.value)} 
                    />
                  </div>
                  <div>
                    <label className="text-muted-foreground block mb-1">Performance %</label>
                    <Input 
                      type="number" 
                      value={settings.midtermPerformanceWeight} 
                      onChange={e => handleSettingsChange('midtermPerformanceWeight', e.target.value)} 
                    />
                  </div>
                  <div>
                    <label className="text-muted-foreground block mb-1">PIT %</label>
                    <Input 
                      type="number" 
                      value={settings.midtermPitWeight} 
                      onChange={e => handleSettingsChange('midtermPitWeight', e.target.value)} 
                    />
                  </div>
                  <div>
                    <label className="text-muted-foreground block mb-1">Prelim Exam %</label>
                    <Input 
                      type="number" 
                      value={settings.midtermPrelimExamWeight} 
                      onChange={e => handleSettingsChange('midtermPrelimExamWeight', e.target.value)} 
                    />
                  </div>
                  <div>
                    <label className="text-muted-foreground block mb-1">Midterm Exam %</label>
                    <Input 
                      type="number" 
                      value={settings.midtermExamWeight} 
                      onChange={e => handleSettingsChange('midtermExamWeight', e.target.value)} 
                    />
                  </div>
                </div>
              </div>

              {/* Final Period Column */}
              <div className="flex flex-col gap-4 p-4 rounded-lg border bg-card/50">
                <h4 className="font-semibold text-sm border-b pb-2 flex justify-between">
                  <span>Final Period Weights</span>
                  <Badge variant={Math.abs(finalSum - 100) < 0.1 ? 'secondary' : 'destructive'}>
                    Total: {finalSum}%
                  </Badge>
                </h4>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="text-muted-foreground block mb-1">Quizzes %</label>
                    <Input 
                      type="number" 
                      value={settings.finalQuizzesWeight} 
                      onChange={e => handleSettingsChange('finalQuizzesWeight', e.target.value)} 
                    />
                  </div>
                  <div>
                    <label className="text-muted-foreground block mb-1">Attendance %</label>
                    <Input 
                      type="number" 
                      value={settings.finalAttendanceWeight} 
                      onChange={e => handleSettingsChange('finalAttendanceWeight', e.target.value)} 
                    />
                  </div>
                  <div>
                    <label className="text-muted-foreground block mb-1">Performance %</label>
                    <Input 
                      type="number" 
                      value={settings.finalPerformanceWeight} 
                      onChange={e => handleSettingsChange('finalPerformanceWeight', e.target.value)} 
                    />
                  </div>
                  <div>
                    <label className="text-muted-foreground block mb-1">PIT %</label>
                    <Input 
                      type="number" 
                      value={settings.finalPitWeight} 
                      onChange={e => handleSettingsChange('finalPitWeight', e.target.value)} 
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="text-muted-foreground block mb-1">Final Exam %</label>
                    <Input 
                      type="number" 
                      value={settings.finalExamWeight} 
                      onChange={e => handleSettingsChange('finalExamWeight', e.target.value)} 
                    />
                  </div>
                </div>
              </div>

              {/* Overall Contribution Column */}
              <div className="flex flex-col gap-4 p-4 rounded-lg border bg-card/50 justify-between">
                <div>
                  <h4 className="font-semibold text-sm border-b pb-2 flex justify-between">
                    <span>Overall Grade Weight</span>
                    <Badge variant={Math.abs(overallSum - 100) < 0.1 ? 'secondary' : 'destructive'}>
                      Total: {overallSum}%
                    </Badge>
                  </h4>
                  <div className="grid grid-cols-2 gap-3 text-xs mt-3">
                    <div>
                      <label className="text-muted-foreground block mb-1">Midterm contrib. %</label>
                      <Input 
                        type="number" 
                        value={settings.midtermContributionWeight} 
                        onChange={e => handleSettingsChange('midtermContributionWeight', e.target.value)} 
                      />
                    </div>
                    <div>
                      <label className="text-muted-foreground block mb-1">Final contrib. %</label>
                      <Input 
                        type="number" 
                        value={settings.finalContributionWeight} 
                        onChange={e => handleSettingsChange('finalContributionWeight', e.target.value)} 
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-2 mt-4">
                  {!isSettingsValid && (
                    <div className="flex items-center gap-1.5 text-xs text-red-500 bg-red-50 dark:bg-red-950/20 p-2 rounded border border-red-200/50">
                      <AlertTriangleIcon className="size-3.5 shrink-0" />
                      <span>Weights must equal 100% to save.</span>
                    </div>
                  )}
                  <Button 
                    disabled={!isSettingsValid || isSavingSettings} 
                    onClick={saveSettings} 
                    className="w-full gap-2"
                  >
                    <SaveIcon className="size-4" />
                    {isSavingSettings ? 'Saving...' : 'Save Weights'}
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Spreadsheet grid */}
      <Card className="border border-border/40 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm text-muted-foreground">
            <thead className="border-b bg-muted/40 text-xs font-semibold text-foreground uppercase tracking-wider">
              <tr>
                <th className="p-4 min-w-[200px] border-r">Student</th>
                <th className="p-4 text-center border-r min-w-[100px]">Attendance %</th>
                <th className="p-4 text-center border-r min-w-[100px]">Quizzes %</th>
                <th className="p-4 text-center border-r min-w-[100px] bg-muted/20">PIT</th>
                <th className="p-4 text-center border-r min-w-[100px] bg-muted/20">Performance</th>
                <th className="p-4 text-center border-r min-w-[100px] bg-muted/20">Prelim Exam</th>
                <th className="p-4 text-center border-r min-w-[110px] bg-yellow-500/5">Mid Written</th>
                <th className="p-4 text-center border-r min-w-[110px] bg-yellow-500/5">Mid Lab</th>
                <th className="p-4 text-center border-r min-w-[120px] font-bold bg-green-500/5 text-green-700 dark:text-green-400">Midterm Grade</th>
                <th className="p-4 text-center border-r min-w-[110px] bg-blue-500/5">Final Written</th>
                <th className="p-4 text-center border-r min-w-[110px] bg-blue-500/5">Final Lab</th>
                <th className="p-4 text-center min-w-[120px] font-extrabold bg-green-500/10 text-green-800 dark:text-green-300">Final Grade</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60 bg-card">
              {studentGrades.map((g) => {
                const rec = records[g.student.id] || {}
                const isSaving = savingStudents[g.student.id]

                return (
                  <tr key={g.student.id} className="hover:bg-muted/10 transition-colors">
                    {/* Student Info */}
                    <td className="p-4 border-r flex flex-col gap-0.5 justify-center">
                      <span className="font-semibold text-foreground">{g.student.name}</span>
                      <span className="text-xs text-muted-foreground font-mono">{g.student.universityId}</span>
                    </td>

                    {/* Attendance (Manual Override / Calculated) */}
                    <td className="p-3 border-r text-center align-middle">
                      <div className="flex flex-col items-center gap-1.5">
                        <Input
                          type="number"
                          placeholder={Math.round(g.attendanceVal).toString()}
                          value={rec.attendanceScore ?? ''}
                          className="w-16 h-8 text-center text-xs p-1"
                          onChange={e => handleGradeChange(g.student.id, 'attendanceScore', e.target.value)}
                          onBlur={e => saveStudentGrade(g.student.id, 'attendanceScore', e.target.value)}
                        />
                        <span className="text-[10px] text-muted-foreground font-mono">
                          {rec.attendanceScore !== null && rec.attendanceScore !== undefined ? 'Override' : 'Calculated'}
                        </span>
                      </div>
                    </td>

                    {/* Quizzes (Manual Override / Calculated) */}
                    <td className="p-3 border-r text-center align-middle">
                      <div className="flex flex-col items-center gap-1.5">
                        <Input
                          type="number"
                          placeholder={Math.round(g.quizzesVal).toString()}
                          value={rec.quizzesScore ?? ''}
                          className="w-16 h-8 text-center text-xs p-1"
                          onChange={e => handleGradeChange(g.student.id, 'quizzesScore', e.target.value)}
                          onBlur={e => saveStudentGrade(g.student.id, 'quizzesScore', e.target.value)}
                        />
                        <span className="text-[10px] text-muted-foreground font-mono">
                          {rec.quizzesScore !== null && rec.quizzesScore !== undefined ? 'Override' : 'Calculated'}
                        </span>
                      </div>
                    </td>

                    {/* PIT */}
                    <td className="p-3 border-r text-center bg-muted/5 align-middle">
                      <Input
                        type="number"
                        placeholder="0"
                        value={rec.pitScore ?? ''}
                        className="w-16 h-8 text-center text-xs mx-auto"
                        onChange={e => handleGradeChange(g.student.id, 'pitScore', e.target.value)}
                        onBlur={e => saveStudentGrade(g.student.id, 'pitScore', e.target.value)}
                      />
                    </td>

                    {/* Performance */}
                    <td className="p-3 border-r text-center bg-muted/5 align-middle">
                      <Input
                        type="number"
                        placeholder="0"
                        value={rec.performanceScore ?? ''}
                        className="w-16 h-8 text-center text-xs mx-auto"
                        onChange={e => handleGradeChange(g.student.id, 'performanceScore', e.target.value)}
                        onBlur={e => saveStudentGrade(g.student.id, 'performanceScore', e.target.value)}
                      />
                    </td>

                    {/* Prelim Exam */}
                    <td className="p-3 border-r text-center bg-muted/5 align-middle">
                      <Input
                        type="number"
                        placeholder="0"
                        value={rec.prelimExam ?? ''}
                        className="w-16 h-8 text-center text-xs mx-auto"
                        onChange={e => handleGradeChange(g.student.id, 'prelimExam', e.target.value)}
                        onBlur={e => saveStudentGrade(g.student.id, 'prelimExam', e.target.value)}
                      />
                    </td>

                    {/* Midterm Written */}
                    <td className="p-3 border-r text-center bg-yellow-500/5 align-middle">
                      <Input
                        type="number"
                        placeholder="0"
                        value={rec.midtermWrittenExam ?? ''}
                        className="w-16 h-8 text-center text-xs mx-auto"
                        onChange={e => handleGradeChange(g.student.id, 'midtermWrittenExam', e.target.value)}
                        onBlur={e => saveStudentGrade(g.student.id, 'midtermWrittenExam', e.target.value)}
                      />
                    </td>

                    {/* Midterm Lab */}
                    <td className="p-3 border-r text-center bg-yellow-500/5 align-middle">
                      <Input
                        type="number"
                        placeholder="0"
                        value={rec.midtermLabExam ?? ''}
                        className="w-16 h-8 text-center text-xs mx-auto"
                        onChange={e => handleGradeChange(g.student.id, 'midtermLabExam', e.target.value)}
                        onBlur={e => saveStudentGrade(g.student.id, 'midtermLabExam', e.target.value)}
                      />
                    </td>

                    {/* Calculated Midterm Grade */}
                    <td className="p-4 border-r text-center align-middle bg-green-500/5">
                      {(() => {
                        const ustp = getUSTPGrade(g.calculatedMidterm)
                        return (
                          <div className="flex flex-col items-center justify-center">
                            <span className={`font-mono text-base ${ustp.color}`}>{ustp.grade}</span>
                            <span className="text-[10px] text-muted-foreground font-medium mt-0.5">{ustp.label} ({g.calculatedMidterm.toFixed(1)}%)</span>
                          </div>
                        )
                      })()}
                    </td>

                    {/* Final Written */}
                    <td className="p-3 border-r text-center bg-blue-500/5 align-middle">
                      <Input
                        type="number"
                        placeholder="0"
                        value={rec.finalWrittenExam ?? ''}
                        className="w-16 h-8 text-center text-xs mx-auto"
                        onChange={e => handleGradeChange(g.student.id, 'finalWrittenExam', e.target.value)}
                        onBlur={e => saveStudentGrade(g.student.id, 'finalWrittenExam', e.target.value)}
                      />
                    </td>

                    {/* Final Lab */}
                    <td className="p-3 border-r text-center bg-blue-500/5 align-middle">
                      <Input
                        type="number"
                        placeholder="0"
                        value={rec.finalLabExam ?? ''}
                        className="w-16 h-8 text-center text-xs mx-auto"
                        onChange={e => handleGradeChange(g.student.id, 'finalLabExam', e.target.value)}
                        onBlur={e => saveStudentGrade(g.student.id, 'finalLabExam', e.target.value)}
                      />
                    </td>

                    {/* Calculated Final Grade */}
                    <td className="p-4 text-center align-middle bg-green-500/10 relative">
                      {(() => {
                        const ustp = getUSTPGrade(g.calculatedOverallFinal)
                        return (
                          <div className="flex flex-col items-center justify-center font-mono">
                            <span className={`text-base ${ustp.color}`}>{ustp.grade}</span>
                            <span className="text-[10px] text-muted-foreground font-semibold mt-0.5">{ustp.label} ({g.calculatedOverallFinal.toFixed(1)}%)</span>
                          </div>
                        )
                      })()}
                      {isSaving && (
                        <span className="absolute right-1.5 bottom-1.5 size-1.5 rounded-full bg-green-500 animate-ping" />
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
