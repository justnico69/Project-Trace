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
import { BookOpenIcon, LockIcon } from 'lucide-react'
import type { StudentInfo } from '@/lib/grade-calculator'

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
  sessions?: unknown[]
  submissions?: unknown[]
  deployedActivities?: unknown[]
  initialColumns?: unknown[]
  initialScores?: unknown[]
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

  const {
    gradesByStudent,
    midtermPosted,
    finalPosted,
    pendingChanges,
    isBulkSaving,
    postingPeriod,
    setPostingPeriod,
    isPosting,
    handleLocalChange,
    handleCommitCell,
    handlePasteColumn,
    handleClearColumn,
    handleConfirmPost,
  } = useGradebookRecords(sectionId, initialRecords, initialSettings)

  const periodLabel = postingPeriod === 'MIDTERM' ? 'Midterm' : 'Final'

  return (
    <Card className="shadow-sm border-border/50 bg-background/50">
      <CardHeader className="border-b bg-muted/20 pb-5 px-4 sm:px-6 pt-6">
        <CardTitle className="text-xl sm:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
          <BookOpenIcon className="size-6 text-primary shrink-0" />
          Class Gradebook
        </CardTitle>
        <CardDescription className="text-xs sm:text-sm text-muted-foreground">
          Enter or paste Midterm and Final grades from your Excel sheet. Once posted, grades are locked and visible to students.
        </CardDescription>
      </CardHeader>

      <CardContent className="p-4 sm:p-6">
        <GradebookHeader
          midtermPosted={midtermPosted}
          finalPosted={finalPosted}
          hasPendingChanges={pendingChanges.MIDTERM || pendingChanges.FINAL}
          isBulkSaving={isBulkSaving}
          onRequestPost={setPostingPeriod}
        />

        <GradebookTable
          students={sortedStudents}
          gradesByStudent={gradesByStudent}
          midtermPosted={midtermPosted}
          finalPosted={finalPosted}
          isBulkSaving={isBulkSaving}
          onLocalChange={handleLocalChange}
          onCommitCell={handleCommitCell}
          onPasteColumn={(startIndex, period, text, html) =>
            handlePasteColumn(startIndex, period, text, sortedStudents, html)
          }
          onClearColumn={setClearPeriod}
        />
      </CardContent>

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
              Confirming saves any pending <strong>{periodLabel}</strong> grades, makes them visible to students, and <strong>locks them from further editing</strong>.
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
              This clears every grade in the {clearPeriod === 'MIDTERM' ? 'Midterm' : 'Final'} column on this page. The change stays unsaved until you post that period.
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
