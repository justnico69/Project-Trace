'use client'

import React, { useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { BookOpenIcon } from 'lucide-react'

// Calculator
import { calculateAllStudentGrades } from '@/lib/grade-calculator'

// Hooks
import { useGradebookSettings } from './gradebook/hooks/useGradebookSettings'
import { useGradebookColumns } from './gradebook/hooks/useGradebookColumns'
import { useGradebookRecords } from './gradebook/hooks/useGradebookRecords'
import { useGradebookTutorial } from './gradebook/hooks/useGradebookTutorial'

// Components
import { GradebookHeader } from './gradebook/components/GradebookHeader'
import { GradebookTable } from './gradebook/components/GradebookTable'
import { GradebookSettingsDialog } from './gradebook/components/GradebookSettingsDialog'
import { GradebookTutorialSheet } from './gradebook/components/GradebookTutorialSheet'
import { GradeDetailsSheet } from './gradebook/components/GradeDetailsSheet'
import { AddColumnDialog } from './gradebook/components/AddColumnDialog'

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
  const {
    columns,
    addColumnOpen,
    setAddColumnOpen,
    newColName,
    setNewColName,
    newColMaxScore,
    setNewColMaxScore,
    newColWeight,
    setNewColWeight,
    newColPeriod,
    setNewColPeriod,
    isAddingCol,
    handleAddColumn,
    handleDeleteColumn
  } = useGradebookColumns(sectionId, initialColumns)

  const midtermColumns = columns.filter(c => c.period === 'MIDTERM')
  const finalColumns = columns.filter(c => c.period === 'FINAL')

  const {
    settings,
    showSettings,
    setShowSettings,
    isSavingSettings,
    midtermSum,
    finalSum,
    overallSum,
    isSettingsValid,
    loadComprehensiveTemplate,
    loadNonComprehensiveTemplate,
    handleSettingsChange,
    saveSettings
  } = useGradebookSettings(sectionId, initialSettings, midtermColumns, finalColumns)

  const {
    showTutorial,
    tutorialStep,
    setTutorialStep,
    handleOpenTutorial
  } = useGradebookTutorial()

  const {
    records,
    scores,
    savingStudents,
    selectedDetails,
    setSelectedDetails,
    handleUpdateRecord,
    handleOverrideFinalGrade,
    handleUpdateScore
  } = useGradebookRecords(sectionId, initialRecords, initialScores)

  const studentCalculations = useMemo(() => {
    return calculateAllStudentGrades(
      students,
      settings,
      records,
      sessions,
      submissions,
      columns,
      scores,
      deployedActivities
    )
  }, [students, settings, records, sessions, submissions, columns, scores, deployedActivities])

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

  return (
    <Card className="shadow-lg border-border/50 bg-background/50 backdrop-blur-xl">
      <CardHeader className="border-b bg-muted/20 pb-6 px-6 pt-8 flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-3">
            <BookOpenIcon className="size-8 text-primary" />
            Class Gradebook
          </CardTitle>
          <CardDescription className="text-base mt-2 text-muted-foreground/80 font-medium">
            Manage Midterm and Final grades for this section
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="p-6 overflow-hidden flex flex-col min-h-[500px]">
        <GradebookHeader 
          isSettingsValid={isSettingsValid}
          midtermSum={midtermSum}
          finalSum={finalSum}
          overallSum={overallSum}
          onOpenSettings={() => setShowSettings(true)}
          onOpenTutorial={() => handleOpenTutorial(true)}
          onOpenAddColumn={() => setAddColumnOpen(true)}
        />

        <GradebookTable 
          students={students}
          columns={columns}
          settings={settings}
          records={records}
          scores={scores}
          sessions={sessions}
          submissions={submissions}
          deployedActivities={deployedActivities}
          savingStudents={savingStudents}
          onUpdateRecord={handleUpdateRecord}
          onUpdateScore={handleUpdateScore}
          onOverrideFinal={handleOverrideFinalGrade}
          onOpenDetails={(studentId, type, period) => setSelectedDetails({ studentId, type, period })}
          onDeleteColumn={handleDeleteColumn}
          getDynamicScoreStyle={getDynamicScoreStyle}
        />
      </CardContent>

      <GradebookSettingsDialog 
        open={showSettings}
        onOpenChange={setShowSettings}
        settings={settings}
        onSettingsChange={handleSettingsChange}
        onSave={saveSettings}
        isSaving={isSavingSettings}
        isSettingsValid={isSettingsValid}
        midtermSum={midtermSum}
        finalSum={finalSum}
        overallSum={overallSum}
      />

      <GradebookTutorialSheet 
        showTutorial={showTutorial}
        tutorialStep={tutorialStep}
        onOpenChange={handleOpenTutorial}
        onNext={() => setTutorialStep((s: number) => s + 1)}
        onPrev={() => setTutorialStep((s: number) => s - 1)}
        onFinish={() => handleOpenTutorial(false)}
        onLoadComprehensive={loadComprehensiveTemplate}
        onLoadNonComprehensive={loadNonComprehensiveTemplate}
      />

      <AddColumnDialog 
        open={addColumnOpen}
        onOpenChange={setAddColumnOpen}
        newColName={newColName}
        setNewColName={setNewColName}
        newColMaxScore={newColMaxScore}
        setNewColMaxScore={setNewColMaxScore}
        newColWeight={newColWeight}
        setNewColWeight={setNewColWeight}
        newColPeriod={newColPeriod}
        setNewColPeriod={setNewColPeriod}
        onAdd={handleAddColumn}
        isAdding={isAddingCol}
      />

      <GradeDetailsSheet 
        selectedDetails={selectedDetails}
        onClose={() => setSelectedDetails(null)}
        student={selectedDetails ? students.find(s => s.id === selectedDetails.studentId) : null}
        deployedActivities={deployedActivities}
        sessions={sessions}
        submissions={submissions}
        getPassingThreshold={getPassingThreshold}
      />
    </Card>
  )
}
