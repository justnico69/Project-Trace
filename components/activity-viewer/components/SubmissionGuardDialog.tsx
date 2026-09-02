import React from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { AlertTriangleIcon, ArrowLeftIcon, LinkIcon, LockIcon } from 'lucide-react'

const PART_LABELS: Record<string, string> = {
  MCQ: 'Multiple Choice',
  PARSON: "Parson's Problem",
  DEBUG: 'Debugging',
  ESSAY: 'Essay',
  EXTERNAL_LINK: 'Document / Link',
}

export interface SkippedQuestionItem {
  index: number // 1-based index
  type: string
  prompt?: string
  isTimedOut?: boolean
}

interface SubmissionGuardDialogProps {
  open: boolean
  skippedQuestions: SkippedQuestionItem[]
  hasExternalLinkSkipped: boolean
  onGoBack: (firstSkippedIndex: number) => void
  onSubmitAnyway: () => void
  onClose: () => void
}

export const SubmissionGuardDialog = React.memo(function SubmissionGuardDialog({
  open,
  skippedQuestions,
  hasExternalLinkSkipped,
  onGoBack,
  onSubmitAnyway,
  onClose,
}: SubmissionGuardDialogProps) {
  // Find the first skipped question that is NOT timed out so they can actually answer it
  const firstActionableSkipped = React.useMemo(() => {
    const found = skippedQuestions.find(q => !q.isTimedOut)
    return found ? found.index : null
  }, [skippedQuestions])

  const count = skippedQuestions.length

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="sm:max-w-md w-full p-5 sm:p-6">
        <DialogHeader className="space-y-2">
          <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
            <div className="size-9 rounded-full bg-amber-100 dark:bg-amber-950/50 flex items-center justify-center shrink-0">
              <AlertTriangleIcon className="size-5" />
            </div>
            <DialogTitle className="text-lg sm:text-xl font-bold text-foreground">
              Unanswered Questions
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs sm:text-sm text-muted-foreground text-left">
            You still have <strong className="text-foreground font-semibold">{count}</strong> unanswered {count === 1 ? 'question' : 'questions'} in this activity.
          </DialogDescription>
        </DialogHeader>

        {/* Skipped questions list */}
        <div className="my-3 sm:my-4 space-y-3">
          <div className="max-h-48 overflow-y-auto rounded-lg border bg-muted/20 p-2.5 sm:p-3 space-y-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block mb-1">
              Skipped Items:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {skippedQuestions.map((q) => {
                const isLink = q.type === 'EXTERNAL_LINK'
                return (
                  <Badge
                    key={q.index}
                    variant="outline"
                    className={`text-xs px-2.5 py-1 font-medium gap-1.5 ${
                      q.isTimedOut
                        ? 'border-muted-foreground/30 bg-muted/50 text-muted-foreground'
                        : isLink
                        ? 'border-red-400 bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800'
                        : 'border-amber-300 bg-amber-50 text-amber-800 dark:bg-amber-950/30 dark:text-amber-300 dark:border-amber-800'
                    }`}
                  >
                    {q.isTimedOut ? <LockIcon className="size-3 shrink-0 opacity-60" /> : isLink ? <LinkIcon className="size-3 shrink-0" /> : null}
                    <span className={q.isTimedOut ? 'line-through opacity-70' : ''}>Q{q.index}</span>
                    <span>· {PART_LABELS[q.type] || q.type}</span>
                    {q.isTimedOut && <span className="text-[9px] uppercase tracking-wider ml-1 opacity-70">(Timed out)</span>}
                  </Badge>
                )
              })}
            </div>
          </div>

          {hasExternalLinkSkipped && (
            <div className="rounded-lg border border-red-200 bg-red-50/80 p-3 text-xs text-red-900 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-300 space-y-1">
              <span className="font-semibold block">Required Submission Link Missing:</span>
              <p className="leading-relaxed">
                You must paste your document or output URL before submitting this activity.
              </p>
            </div>
          )}
        </div>

        <DialogFooter className="flex flex-col-reverse sm:flex-row gap-2 sm:gap-2 pt-2 border-t">
          {!hasExternalLinkSkipped && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-xs text-muted-foreground hover:text-foreground h-9 px-3 w-full sm:w-auto"
              onClick={onSubmitAnyway}
            >
              Submit Anyway
            </Button>
          )}

          {firstActionableSkipped !== null && (
            <Button
              type="button"
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-medium h-9 text-xs sm:text-sm px-4 gap-1.5 w-full sm:w-auto ml-auto"
              onClick={() => onGoBack(firstActionableSkipped)}
            >
              <ArrowLeftIcon className="size-3.5" />
              <span>Go to Question {firstActionableSkipped}</span>
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
})
