'use client'

import React, { useState, useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { 
  saveGradebookRecordAction, 
  updateGradebookSettingsAction,
  createGradebookColumnAction,
  deleteGradebookColumnAction,
  saveGradebookScoreAction 
} from '@/app/actions/gradebook'
import { toast } from 'sonner'
import { Settings2Icon, SaveIcon, CalculatorIcon, AlertTriangleIcon, PlusIcon, XIcon, UserCheckIcon, BookOpenIcon } from 'lucide-react'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { format } from 'date-fns'
import { useRouter } from 'next/navigation'

import { getUSTPGrade, calculateStudentGrade } from '@/lib/grade-calculator'

interface GradebookManagerProps {
  sectionId: string
  students: any[]
  initialSettings: any
  initialRecords: any[]
  sessions: any[]
  submissions: any[]
  deployedActivities: any[]
  initialColumns: any[]
  initialScores: any[]
}

const DEFAULT_SETTINGS = {
  midtermQuizzesWeight: 20,
  midtermAttendanceWeight: 10,
  finalQuizzesWeight: 20,
  finalAttendanceWeight: 10,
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
  deployedActivities,
  initialColumns = [],
  initialScores = [],
}: GradebookManagerProps) {
  const router = useRouter()
  const [showSettings, setShowSettings] = useState(false)
  const [settings, setSettings] = useState(() => ({
    ...DEFAULT_SETTINGS,
    ...initialSettings,
  }))
  const [records, setRecords] = useState<Record<string, any>>(() => {
    const initialMap: Record<string, any> = {}
    initialRecords.forEach((rec) => {
      initialMap[rec.studentId] = rec
    })
    return initialMap
  })

  // Dynamic columns and scores state
  const [columns, setColumns] = useState<any[]>(initialColumns)
  const [scores, setScores] = useState<any[]>(initialScores)

  const [savingStudents, setSavingStudents] = useState<Record<string, boolean>>({})
  const [isSavingSettings, setIsSavingSettings] = useState(false)
  const [selectedDetails, setSelectedDetails] = useState<{ studentId: string; type: 'attendance' | 'quizzes'; period: 'MIDTERM' | 'FINAL' } | null>(null)

  // Add Column Modal State
  const [addColumnOpen, setAddColumnOpen] = useState(false)
  const [newColName, setNewColName] = useState('')
  const [newColMaxScore, setNewColMaxScore] = useState<number>(50)
  const [newColWeight, setNewColWeight] = useState<number>(15)
  const [newColPeriod, setNewColPeriod] = useState<'MIDTERM' | 'FINAL'>('MIDTERM')
  const [isAddingCol, setIsAddingCol] = useState(false)

  const selectedStudent = useMemo(() => {
    if (!selectedDetails) return null
    return students.find(s => s.id === selectedDetails.studentId)
  }, [selectedDetails, students])

  const getPassingThreshold = (max: number): number => {
    if (max === 10) return 7
    return Math.round(max * 0.75)
  }

  const getDynamicScoreStyle = (score: number | null | undefined, max: number) => {
    if (score === null || score === undefined || isNaN(score)) return ""
    const threshold = getPassingThreshold(max)
    if (score >= threshold) {
      return "border-emerald-500/50 text-emerald-600 dark:text-emerald-400 focus-visible:ring-emerald-500 font-semibold bg-emerald-50/20 dark:bg-emerald-950/10"
    } else {
      return "border-rose-500/50 text-rose-600 dark:text-rose-400 focus-visible:ring-rose-500 font-semibold bg-rose-50/20 dark:bg-rose-950/10"
    }
  }

  // Filter columns by period
  const midtermColumns = useMemo(() => columns.filter(c => c.period === 'MIDTERM'), [columns])
  const finalColumns = useMemo(() => columns.filter(c => c.period === 'FINAL'), [columns])

  // Calculate sums for validation
  const midtermSum = useMemo(() => {
    const customSum = midtermColumns.reduce((sum, col) => sum + col.weight, 0)
    return (
      Number(settings.midtermQuizzesWeight) +
      Number(settings.midtermAttendanceWeight) +
      customSum
    )
  }, [settings, midtermColumns])

  const finalSum = useMemo(() => {
    const customSum = finalColumns.reduce((sum, col) => sum + col.weight, 0)
    return (
      Number(settings.finalQuizzesWeight) +
      Number(settings.finalAttendanceWeight) +
      customSum
    )
  }, [settings, finalColumns])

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
    setIsSavingSettings(true)
    const res = await updateGradebookSettingsAction({
      sectionId,
      ...settings,
    })
    if (res.success) {
      toast.success('Gradebook settings updated successfully!')
      setShowSettings(false)
    } else {
      toast.error(res.error || 'Failed to save settings')
    }
    setIsSavingSettings(false)
  }

  // Add Dynamic Column Action
  const handleAddColumn = async () => {
    if (!newColName) {
      toast.error('Column name is required.')
      return
    }
    setIsAddingCol(true)
    const res = await createGradebookColumnAction({
      sectionId,
      name: newColName,
      maxScore: newColMaxScore,
      weight: newColWeight,
      period: newColPeriod,
    })
    if (res.success) {
      if (res.data?.column) {
        toast.success(`Column "${newColName}" created successfully!`)
        setColumns(prev => [...prev, res.data.column])
        setAddColumnOpen(false)
        // Reset form fields
        setNewColName('')
        setNewColMaxScore(50)
        setNewColWeight(15)
        router.refresh()
      } else {
        toast.error('Failed to create column: Column was not returned.')
      }
    } else {
      toast.error(res.error || 'Failed to create column')
    }
    setIsAddingCol(false)
  }

  // Delete Dynamic Column Action
  const handleDeleteColumn = async (columnId: string, columnName: string) => {
    if (!window.confirm(`Are you sure you want to delete the column "${columnName}"? This will delete all student scores associated with it.`)) return
    
    // Optimistic state updates
    setColumns(prev => prev.filter(c => c.id !== columnId))
    setScores(prev => prev.filter(s => s.columnId !== columnId))

    const res = await deleteGradebookColumnAction({
      sectionId,
      columnId,
    })
    if (res.success) {
      toast.success(`Column "${columnName}" deleted.`)
      router.refresh()
    } else {
      toast.error(res.error || 'Failed to delete column')
      router.refresh()
    }
  }

  // Calculate dynamic grades for a student
  const studentGrades = useMemo(() => {
    return students.map((student) => {
      const record = records[student.id] || {}
      return calculateStudentGrade(
        student,
        settings,
        record,
        sessions,
        submissions,
        columns,
        scores,
        deployedActivities
      )
    })
  }, [students, records, sessions, submissions, settings, columns, scores, deployedActivities])

  // Local record changes (Overrides for default columns)
  const handleRecordChange = (studentId: string, field: 'midtermAttendanceScore' | 'midtermQuizzesScore' | 'finalAttendanceScore' | 'finalQuizzesScore', value: string) => {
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

  const saveRecordOnBlur = async (studentId: string, field: 'midtermAttendanceScore' | 'midtermQuizzesScore' | 'finalAttendanceScore' | 'finalQuizzesScore', value: string) => {
    const numValue = value === '' ? null : Math.max(0, Math.min(100, parseFloat(value) || 0))
    setSavingStudents((prev) => ({ ...prev, [studentId]: true }))
    
    const record = records[studentId] || {}
    const res = await saveGradebookRecordAction({
      sectionId,
      studentId,
      ...record,
      [field]: numValue,
    })

    if (!res.success) {
      toast.error(res.error || 'Failed to save grade override')
    }
    setSavingStudents((prev) => ({ ...prev, [studentId]: false }))
  }

  // Local score changes (Dynamic custom columns)
  const handleScoreChangeLocal = (studentId: string, columnId: string, value: string) => {
    const col = columns.find(c => c.id === columnId)
    const maxLimit = col ? col.maxScore : 100
    const numValue = value === '' ? null : Math.max(0, Math.min(maxLimit, parseFloat(value) || 0))

    setScores(prev => {
      const idx = prev.findIndex(s => s.columnId === columnId && s.studentId === studentId)
      if (idx > -1) {
        const copy = [...prev]
        if (numValue === null) {
          copy.splice(idx, 1)
        } else {
          copy[idx] = { ...copy[idx], score: numValue }
        }
        return copy
      } else {
        if (numValue === null) return prev
        return [...prev, { columnId, studentId, score: numValue }]
      }
    })
  }

  const saveScoreOnBlur = async (studentId: string, columnId: string, value: string) => {
    const col = columns.find(c => c.id === columnId)
    const maxLimit = col ? col.maxScore : 100
    const numValue = value === '' ? null : Math.max(0, Math.min(maxLimit, parseFloat(value) || 0))

    setSavingStudents((prev) => ({ ...prev, [studentId]: true }))
    const res = await saveGradebookScoreAction({
      sectionId,
      columnId,
      studentId,
      score: numValue,
    })

    if (!res.success) {
      toast.error(res.error || 'Failed to save score')
    }
    setSavingStudents((prev) => ({ ...prev, [studentId]: false }))
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Settings weights header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-card border border-border/40 p-4 rounded-xl shadow-xs">
        <div className="flex items-center gap-3">
          <CalculatorIcon className="size-5 text-green-600 dark:text-green-400" />
          <div>
            <h3 className="text-sm font-semibold">Grade Calculation Active</h3>
            <p className="text-xs text-muted-foreground">
              Midterm Grade ({settings.midtermContributionWeight}%) + Final Period ({settings.finalContributionWeight}%)
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => setAddColumnOpen(true)}
            className="gap-2 flex-1 sm:flex-initial"
          >
            <PlusIcon className="size-4" />
            Add Column
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => setShowSettings(!showSettings)}
            className="gap-2 flex-1 sm:flex-initial"
          >
            <Settings2Icon className="size-4" />
            {showSettings ? 'Close Settings' : 'Configure Weights'}
          </Button>
        </div>
      </div>

      {/* Weights validation warning banner */}
      {!isSettingsValid && (
        <div className="flex items-center gap-2 p-3 text-sm text-yellow-800 dark:text-yellow-200 bg-yellow-50 dark:bg-yellow-950/20 border border-yellow-200/50 rounded-lg">
          <AlertTriangleIcon className="size-4 shrink-0 text-yellow-600 dark:text-yellow-400" />
          <div>
            <p className="font-semibold">Grading weights are currently unbalanced</p>
            <p className="text-xs text-muted-foreground">
              Weights must equal exactly 100% per period. Midterm weights total: <strong>{midtermSum}%</strong> | Final weights total: <strong>{finalSum}%</strong>. Please adjust column weights or default settings.
            </p>
          </div>
        </div>
      )}

      {/* Settings Form */}
      {showSettings && (
        <Card className="border border-border/40 bg-muted/20">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Settings2Icon className="size-4" />
              Configure Grade weights
            </CardTitle>
            <CardDescription>
              Set the contribution weights for Quizzes and Attendance. Custom columns weights are configured when creating/managing them.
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
                    <label className="text-muted-foreground block mb-1">Quizzes Weight %</label>
                    <Input 
                      type="number" 
                      value={settings.midtermQuizzesWeight} 
                      onChange={e => handleSettingsChange('midtermQuizzesWeight', e.target.value)} 
                    />
                  </div>
                  <div>
                    <label className="text-muted-foreground block mb-1">Attendance Weight %</label>
                    <Input 
                      type="number" 
                      value={settings.midtermAttendanceWeight} 
                      onChange={e => handleSettingsChange('midtermAttendanceWeight', e.target.value)} 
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
                    <label className="text-muted-foreground block mb-1">Quizzes Weight %</label>
                    <Input 
                      type="number" 
                      value={settings.finalQuizzesWeight} 
                      onChange={e => handleSettingsChange('finalQuizzesWeight', e.target.value)} 
                    />
                  </div>
                  <div>
                    <label className="text-muted-foreground block mb-1">Attendance Weight %</label>
                    <Input 
                      type="number" 
                      value={settings.finalAttendanceWeight} 
                      onChange={e => handleSettingsChange('finalAttendanceWeight', e.target.value)} 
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
                    <div className="col-span-2 mt-1">
                      <label className="text-muted-foreground block mb-1">Final Exam Type</label>
                      <select 
                        className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-xs"
                        value={settings.finalExamType || 'COMPREHENSIVE'}
                        onChange={e => setSettings((prev: any) => ({ ...prev, finalExamType: e.target.value }))}
                      >
                        <option value="COMPREHENSIVE">Comprehensive (Cumulative)</option>
                        <option value="NON_COMPREHENSIVE">Non-Comprehensive (Finals Only)</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-2 mt-4">
                  <Button 
                    disabled={isSavingSettings} 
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
                <th className="p-4 text-center border-r min-w-[120px]">Midterm Attendance</th>
                <th className="p-4 text-center border-r min-w-[120px]">Midterm Quizzes</th>
                
                {/* Midterm custom columns */}
                {midtermColumns.map(col => (
                  <th key={col.id} className="p-4 text-center border-r min-w-[120px] bg-muted/20 relative group">
                    <div className="flex flex-col items-center gap-0.5 justify-center">
                      <span className="truncate max-w-[100px] text-foreground font-semibold">{col.name}</span>
                      <span className="text-[9px] text-muted-foreground normal-case font-mono">({col.maxScore} pts / {col.weight}%)</span>
                    </div>
                    <button 
                      onClick={() => handleDeleteColumn(col.id, col.name)}
                      className="absolute top-1 right-1 text-muted-foreground hover:text-red-500 hidden group-hover:block transition-colors"
                      title="Delete Column"
                    >
                      <XIcon className="size-3" />
                    </button>
                  </th>
                ))}
                
                <th className="p-4 text-center border-r min-w-[120px] font-bold bg-green-500/5 text-green-700 dark:text-green-400">Midterm Grade</th>
                
                <th className="p-4 text-center border-r min-w-[120px]">Final Attendance</th>
                <th className="p-4 text-center border-r min-w-[120px]">Final Quizzes</th>

                {/* Final custom columns */}
                {finalColumns.map(col => (
                  <th key={col.id} className="p-4 text-center border-r min-w-[120px] bg-blue-500/5 relative group">
                    <div className="flex flex-col items-center gap-0.5 justify-center">
                      <span className="truncate max-w-[100px] text-foreground font-semibold">{col.name}</span>
                      <span className="text-[9px] text-muted-foreground normal-case font-mono">({col.maxScore} pts / {col.weight}%)</span>
                    </div>
                    <button 
                      onClick={() => handleDeleteColumn(col.id, col.name)}
                      className="absolute top-1 right-1 text-muted-foreground hover:text-red-500 hidden group-hover:block transition-colors"
                      title="Delete Column"
                    >
                      <XIcon className="size-3" />
                    </button>
                  </th>
                ))}
                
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
                    <td 
                      className="p-3 border-r text-center align-middle cursor-pointer hover:bg-muted/30 transition-colors group"
                      onClick={() => setSelectedDetails({ studentId: g.student.id, type: 'attendance', period: 'MIDTERM' })}
                    >
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger>
                            <div className="flex flex-col items-center gap-1">
                              <div className="w-16 h-8 text-center text-xs font-mono font-medium rounded-md border border-input bg-background flex items-center justify-center shadow-2xs group-hover:border-primary/60 group-hover:text-primary transition-colors">
                                {rec.midtermAttendanceScore !== null && rec.midtermAttendanceScore !== undefined ? `${rec.midtermAttendanceScore}%` : `${Math.round(g.midtermAttendanceVal)}%`}
                              </div>
                              {rec.midtermAttendanceScore !== null && rec.midtermAttendanceScore !== undefined && (
                                <span className="text-[10px] text-amber-600 dark:text-amber-400 font-mono font-medium">Override</span>
                              )}
                            </div>
                          </TooltipTrigger>
                          <TooltipContent side="top">
                            History of Midterm Attendance
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </td>

                    {/* Quizzes (Manual Override / Calculated) */}
                    <td 
                      className="p-3 border-r text-center align-middle cursor-pointer hover:bg-muted/30 transition-colors group"
                      onClick={() => setSelectedDetails({ studentId: g.student.id, type: 'quizzes', period: 'MIDTERM' })}
                    >
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger>
                            <div className="flex flex-col items-center gap-1">
                              <div className="w-16 h-8 text-center text-xs font-mono font-medium rounded-md border border-input bg-background flex items-center justify-center shadow-2xs group-hover:border-primary/60 group-hover:text-primary transition-colors">
                                {rec.midtermQuizzesScore !== null && rec.midtermQuizzesScore !== undefined ? `${rec.midtermQuizzesScore}%` : `${Math.round(g.midtermQuizzesVal)}%`}
                              </div>
                              {rec.midtermQuizzesScore !== null && rec.midtermQuizzesScore !== undefined && (
                                <span className="text-[10px] text-amber-600 dark:text-amber-400 font-mono font-medium">Override</span>
                              )}
                            </div>
                          </TooltipTrigger>
                          <TooltipContent side="top">
                            History of Midterm Quizzes
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </td>

                    {/* Midterm Custom Columns Cells */}
                    {midtermColumns.map(col => {
                      const scoreVal = g.columnScores[col.id];
                      const isMappedToQuiz = deployedActivities.some(act => act.gradebookColumnId === col.id)

                      return (
                        <td key={col.id} className="p-3 border-r text-center bg-muted/5 align-middle">
                          {isMappedToQuiz ? (
                            <div 
                              className={`w-16 h-8 text-center text-xs font-mono font-semibold mx-auto flex items-center justify-center rounded-md border bg-muted/30 cursor-not-allowed ${getDynamicScoreStyle(scoreVal, col.maxScore)}`}
                              title="Score calculated automatically from quiz answers (Read-only)"
                            >
                              {scoreVal !== null && scoreVal !== undefined ? scoreVal : `/${col.maxScore}`}
                            </div>
                          ) : (
                            <Input
                              type="number"
                              placeholder={`/${col.maxScore}`}
                              value={scoreVal ?? ''}
                              className={`w-16 h-8 text-center text-xs mx-auto ${getDynamicScoreStyle(scoreVal, col.maxScore)}`}
                              onChange={e => handleScoreChangeLocal(g.student.id, col.id, e.target.value)}
                              onBlur={e => saveScoreOnBlur(g.student.id, col.id, e.target.value)}
                            />
                          )}
                        </td>
                      )
                    })}

                    {/* Midterm Grade */}
                    <td className="p-4 border-r text-center align-middle bg-green-500/5">
                      {(() => {
                        const ustp = getUSTPGrade(g.calculatedMidterm, 'MIDTERM')
                        return (
                          <div className="flex flex-col items-center justify-center">
                            <span className={`font-mono text-base ${ustp.color}`}>{ustp.grade}</span>
                            <span className="text-[10px] text-muted-foreground font-medium mt-0.5">{ustp.label} ({g.calculatedMidterm.toFixed(1)}%)</span>
                          </div>
                        )
                      })()}
                    </td>

                    {/* Final Attendance (Manual Override / Calculated) */}
                    <td 
                      className="p-3 border-r text-center align-middle cursor-pointer hover:bg-muted/30 transition-colors group"
                      onClick={() => setSelectedDetails({ studentId: g.student.id, type: 'attendance', period: 'FINAL' })}
                    >
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger>
                            <div className="flex flex-col items-center gap-1">
                              <div className="w-16 h-8 text-center text-xs font-mono font-medium rounded-md border border-input bg-background flex items-center justify-center shadow-2xs group-hover:border-primary/60 group-hover:text-primary transition-colors">
                                {rec.finalAttendanceScore !== null && rec.finalAttendanceScore !== undefined ? `${rec.finalAttendanceScore}%` : `${Math.round(g.finalAttendanceVal)}%`}
                              </div>
                              {rec.finalAttendanceScore !== null && rec.finalAttendanceScore !== undefined && (
                                <span className="text-[10px] text-amber-600 dark:text-amber-400 font-mono font-medium">Override</span>
                              )}
                            </div>
                          </TooltipTrigger>
                          <TooltipContent side="top">
                            History of Final Attendance
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </td>

                    {/* Final Quizzes (Manual Override / Calculated) */}
                    <td 
                      className="p-3 border-r text-center align-middle cursor-pointer hover:bg-muted/30 transition-colors group"
                      onClick={() => setSelectedDetails({ studentId: g.student.id, type: 'quizzes', period: 'FINAL' })}
                    >
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger>
                            <div className="flex flex-col items-center gap-1">
                              <div className="w-16 h-8 text-center text-xs font-mono font-medium rounded-md border border-input bg-background flex items-center justify-center shadow-2xs group-hover:border-primary/60 group-hover:text-primary transition-colors">
                                {rec.finalQuizzesScore !== null && rec.finalQuizzesScore !== undefined ? `${rec.finalQuizzesScore}%` : `${Math.round(g.finalQuizzesVal)}%`}
                              </div>
                              {rec.finalQuizzesScore !== null && rec.finalQuizzesScore !== undefined && (
                                <span className="text-[10px] text-amber-600 dark:text-amber-400 font-mono font-medium">Override</span>
                              )}
                            </div>
                          </TooltipTrigger>
                          <TooltipContent side="top">
                            History of Final Quizzes
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </td>

                    {/* Final Custom Columns Cells */}
                    {finalColumns.map(col => {
                      const scoreVal = g.columnScores[col.id];
                      const isMappedToQuiz = deployedActivities.some(act => act.gradebookColumnId === col.id)

                      return (
                        <td key={col.id} className="p-3 border-r text-center bg-blue-500/5 align-middle">
                          {isMappedToQuiz ? (
                            <div 
                              className={`w-16 h-8 text-center text-xs font-mono font-semibold mx-auto flex items-center justify-center rounded-md border bg-muted/30 cursor-not-allowed ${getDynamicScoreStyle(scoreVal, col.maxScore)}`}
                              title="Score calculated automatically from quiz answers (Read-only)"
                            >
                              {scoreVal !== null && scoreVal !== undefined ? scoreVal : `/${col.maxScore}`}
                            </div>
                          ) : (
                            <Input
                              type="number"
                              placeholder={`/${col.maxScore}`}
                              value={scoreVal ?? ''}
                              className={`w-16 h-8 text-center text-xs mx-auto ${getDynamicScoreStyle(scoreVal, col.maxScore)}`}
                              onChange={e => handleScoreChangeLocal(g.student.id, col.id, e.target.value)}
                              onBlur={e => saveScoreOnBlur(g.student.id, col.id, e.target.value)}
                            />
                          )}
                        </td>
                      )
                    })}

                    {/* Final Grade */}
                    <td className="p-4 text-center align-middle bg-green-500/10 relative">
                      {(() => {
                        const ustp = getUSTPGrade(g.calculatedOverallFinal, 'FINAL')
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

      {/* Grade Details Sheet (Drawer) */}
      <Sheet open={selectedDetails !== null} onOpenChange={(open) => {
        if (!open) setSelectedDetails(null)
      }}>
        <SheetContent side="right" className="w-[400px] sm:w-[540px] overflow-y-auto">
          <SheetHeader className="mb-6">
            <SheetTitle>
              {selectedDetails?.type === 'quizzes' ? 'History of Quizzes' : 'History of Attendance'}
            </SheetTitle>
            <SheetDescription>
              {selectedStudent ? `Student: ${selectedStudent.name} (${selectedStudent.universityId})` : ''}
            </SheetDescription>
          </SheetHeader>

          <div className="flex flex-col gap-4">
            {selectedDetails?.type === 'quizzes' && (
              <>
                {!deployedActivities || deployedActivities.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">No quizzes have been deployed yet.</p>
                ) : (
                  <div className="space-y-3">
                    {deployedActivities
                      .filter(activity => activity.period === selectedDetails.period)
                      .map(activity => {
                      const submission = submissions.find(s => s.activityId === activity.id && s.userId === selectedDetails.studentId)
                      
                      let totalQ = 10
                      if (activity.template?.questions) {
                        try {
                          const q = typeof activity.template.questions === 'string' 
                            ? JSON.parse(activity.template.questions) 
                            : activity.template.questions
                          if (Array.isArray(q)) {
                            totalQ = q.length
                          }
                        } catch (e) {
                          console.error(e)
                        }
                      }

                      const rawScore = submission ? Math.round((submission.score / 100) * totalQ) : 0
                      const passingThresh = getPassingThreshold(totalQ)
                      const isReallyPassing = submission ? (rawScore >= passingThresh) : false

                      return (
                        <div key={activity.id} className="flex justify-between items-center p-3 border rounded-lg bg-card">
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-medium text-sm">{activity.template?.title || 'Unknown Quiz'}</p>
                              {activity.gradebookColumnId && (
                                <Badge variant="outline" className="text-[9px] uppercase font-mono px-1 py-0 scale-90">Mapped</Badge>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground">
                              Deployed: {format(new Date(activity.createdAt || new Date()), 'MMM d, yyyy')}
                            </p>
                          </div>
                          <div>
                            {submission ? (
                              <Badge className={`${isReallyPassing ? 'bg-emerald-500 hover:bg-emerald-600' : 'bg-rose-500 hover:bg-rose-600'} text-white font-mono`}>
                                {rawScore} / {totalQ}
                              </Badge>
                            ) : (
                              <Badge variant="destructive" className="font-mono">
                                Missing (0 / {totalQ})
                              </Badge>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </>
            )}

            {selectedDetails?.type === 'attendance' && (
              <>
                {!sessions || sessions.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">No class sessions recorded yet.</p>
                ) : (
                  <div className="space-y-3">
                    {sessions
                      .filter(session => session.period === selectedDetails.period)
                      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                      .map(session => {
                      const attendance = session.attendances?.find((a: any) => a.userId === selectedDetails.studentId)
                      const status = attendance?.status || 'ABSENT'
                      return (
                        <div key={session.id} className="flex justify-between items-center p-3 border rounded-lg bg-card">
                          <div>
                            <p className="font-medium text-sm">Class Session</p>
                            <p className="text-xs text-muted-foreground">
                              {format(new Date(session.createdAt), 'MMM d, yyyy - h:mm a')}
                            </p>
                          </div>
                          <div>
                            <Badge 
                              variant="outline"
                              className={`font-semibold ${
                                status === 'PRESENT' ? 'border-green-500 text-green-600 dark:text-green-400' :
                                status === 'LATE' ? 'border-yellow-500 text-yellow-600 dark:text-yellow-400' :
                                'border-red-500 text-red-600 dark:text-red-400'
                              }`}
                            >
                              {status}
                            </Badge>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* Add Column Dialog */}
      <Dialog open={addColumnOpen} onOpenChange={setAddColumnOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Add Custom Gradebook Column</DialogTitle>
            <DialogDescription>
              Create a new manual or quiz-mapped column. Specify its grading weight and max points.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-4 text-sm">
            <div className="flex flex-col gap-1.5">
              <label className="font-medium text-foreground">Column Name</label>
              <Input 
                placeholder="e.g. Performance Task 1, Prelim Exam" 
                value={newColName} 
                onChange={e => setNewColName(e.target.value)} 
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="font-medium text-foreground">Max Points (Total Items)</label>
                <Input 
                  type="number" 
                  min={1} 
                  value={newColMaxScore} 
                  onChange={e => setNewColMaxScore(Math.max(1, parseInt(e.target.value) || 0))} 
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="font-medium text-foreground">Weight Weight %</label>
                <Input 
                  type="number" 
                  min={0}
                  max={100}
                  value={newColWeight} 
                  onChange={e => setNewColWeight(Math.max(0, Math.min(100, parseFloat(e.target.value) || 0)))} 
                />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="font-medium text-foreground">Grading Period</label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                value={newColPeriod}
                onChange={e => setNewColPeriod(e.target.value as any)}
              >
                <option value="MIDTERM">Midterm Period</option>
                <option value="FINAL">Final Period</option>
              </select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddColumnOpen(false)}>Cancel</Button>
            <Button onClick={handleAddColumn} disabled={isAddingCol}>
              {isAddingCol ? 'Adding...' : 'Add Column'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
