'use client'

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
import {
  LockIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  SparklesIcon,
  MessageSquareTextIcon,
} from 'lucide-react'
import { format } from 'date-fns'
import { getStudentSubmissionReviewAction } from '@/app/actions/student'
import { toast } from 'sonner'
import { ReviewScorecard } from './review/ReviewScorecard'
import { ReviewQuestionCard } from './review/ReviewQuestionCard'

interface StudentReviewDialogProps {
  activityId: string | null
  onClose: () => void
}

export function StudentReviewDialog({
  activityId,
  onClose,
}: StudentReviewDialogProps) {
  const [isLoading, setIsLoading] = React.useState(false)
  const [reviewData, setReviewData] = React.useState<any | null>(null)
  const [activeFilter, setActiveFilter] = React.useState<'ALL' | 'CORRECT' | 'INCORRECT'>('ALL')

  const onCloseRef = React.useRef(onClose)
  React.useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  React.useEffect(() => {
    if (!activityId) {
      setReviewData(null)
      return
    }

    let isMounted = true
    setIsLoading(true)

    getStudentSubmissionReviewAction({ activityId })
      .then((res) => {
        if (!isMounted) return
        if (res.success && res.data) {
          setReviewData(res.data)
        } else {
          toast.error((res as any)?.error || 'Failed to load submission review.')
          onCloseRef.current()
        }
      })
      .catch((err) => {
        if (!isMounted) return
        toast.error(err?.message || 'An unexpected error occurred.')
        onCloseRef.current()
      })
      .finally(() => {
        if (isMounted) setIsLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [activityId])

  if (!activityId) return null

  const isUnlocked = reviewData?.isUnlocked === true
  const questions: any[] = reviewData?.questions || []

  const correctCount = questions.filter((q) => q.isCorrect).length
  const incorrectCount = questions.filter((q) => !q.isCorrect).length

  const filteredQuestions = questions.filter((q) => {
    if (activeFilter === 'CORRECT') return q.isCorrect
    if (activeFilter === 'INCORRECT') return !q.isCorrect
    return true
  })

  return (
    <Dialog open={activityId !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[96vw] max-w-[96vw] sm:max-w-4xl md:max-w-5xl lg:max-w-6xl max-h-[92vh] h-[92vh] flex flex-col p-0 gap-0 overflow-hidden rounded-xl shadow-xl border border-border/80">
        {/* 1. Header */}
        <DialogHeader className="px-5 py-3.5 sm:px-6 sm:py-4 border-b bg-muted/20 shrink-0">
          <div className="flex flex-col gap-1 pr-8">
            <div className="flex items-center gap-2 flex-wrap">
              {reviewData?.sectionName && (
                <Badge variant="outline" className="text-[11px] font-bold uppercase tracking-wider bg-background px-2 py-0.5">
                  {reviewData.sectionName}
                </Badge>
              )}
              {reviewData?.courseTitle && (
                <span className="text-xs font-medium text-muted-foreground">
                  • {reviewData.courseTitle}
                </span>
              )}
            </div>

            <DialogTitle className="text-lg sm:text-xl font-bold tracking-tight text-foreground">
              {reviewData?.title || 'Quiz Review'}
            </DialogTitle>

            {reviewData?.description && (
              <DialogDescription className="text-xs sm:text-sm text-muted-foreground leading-normal line-clamp-1 max-w-4xl">
                {reviewData.description}
              </DialogDescription>
            )}
          </div>
        </DialogHeader>

        {/* 2. Scrollable Body Content */}
        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5 space-y-4">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3 text-muted-foreground">
              <div className="size-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
              <p className="text-sm font-semibold">Loading submission review...</p>
            </div>
          ) : !reviewData ? (
            <div className="text-center py-16 text-muted-foreground text-sm">
              No submission data available.
            </div>
          ) : (
            <>
              {/* Sleek Scorecard Banner */}
              <ReviewScorecard
                score={reviewData.score}
                rawScore={reviewData.rawScore}
                totalMaxScore={reviewData.totalMaxScore}
                submittedAt={reviewData.submittedAt}
                timeTaken={reviewData.timeTaken}
                violationCount={reviewData.violationCount}
                latePenalty={reviewData.latePenalty}
                unpenalizedScore={reviewData.unpenalizedScore}
                penaltyPoints={reviewData.penaltyPoints}
              />

              {(reviewData.submissionFeedback || reviewData.groupFeedback) && (
                <section className="rounded-xl border border-primary/20 bg-primary/5 p-4 sm:p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <MessageSquareTextIcon className="size-4 text-primary" />
                    <h3 className="text-sm font-bold text-foreground">Instructor Feedback</h3>
                  </div>
                  {reviewData.groupFeedback && (
                    <div className="rounded-lg border bg-background/80 p-3 space-y-1">
                      <p className="text-xs font-semibold text-muted-foreground">Shared with your group</p>
                      <p className="text-sm whitespace-pre-wrap break-words">{reviewData.groupFeedback}</p>
                    </div>
                  )}
                  {reviewData.submissionFeedback && (
                    <div className="rounded-lg border bg-background/80 p-3 space-y-1">
                      <p className="text-xs font-semibold text-muted-foreground">Feedback for you</p>
                      <p className="text-sm whitespace-pre-wrap break-words">{reviewData.submissionFeedback}</p>
                    </div>
                  )}
                </section>
              )}

              {/* Locked Feedback View */}
              {!isUnlocked ? (
                <div className="rounded-xl border border-amber-300/80 dark:border-amber-900/60 bg-amber-50/60 dark:bg-amber-950/20 p-6 sm:p-8 text-center space-y-3.5 shadow-xs max-w-2xl mx-auto my-4">
                  <div className="size-12 rounded-xl bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300 mx-auto flex items-center justify-center">
                    <LockIcon className="size-6" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-base sm:text-lg font-bold text-amber-950 dark:text-amber-100">
                      Detailed Answer Feedback is Locked
                    </h4>
                    <p className="text-xs sm:text-sm text-amber-900/90 dark:text-amber-300/90 leading-relaxed max-w-lg mx-auto">
                      {reviewData.scheduledCloseAt ? (
                        <>
                          Question-by-question solutions and feedback will automatically unlock on{' '}
                          <strong className="font-semibold text-amber-950 dark:text-amber-100">
                            {format(new Date(reviewData.scheduledCloseAt), 'MMM d, yyyy @ h:mm a')}
                          </strong>
                          .
                        </>
                      ) : (
                        'Detailed questions and correct answers will become available once published by your instructor.'
                      )}
                    </p>
                  </div>
                  <div className="pt-1">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-amber-200/70 dark:bg-amber-900/50 text-amber-950 dark:text-amber-200">
                      <ClockIcon className="size-3.5" /> Solutions will unlock after deadline
                    </span>
                  </div>
                </div>
              ) : (
                /* Unlocked Detailed Question Breakdown */
                <div className="space-y-3.5">
                  {/* Filter & Summary Header Bar */}
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-border/50 pb-2.5">
                    <div className="flex items-center gap-1.5">
                      <SparklesIcon className="size-4 text-primary" />
                      <h3 className="font-bold text-sm text-foreground">
                        Question-by-Question Breakdown
                      </h3>
                    </div>

                    {/* Filter Pills */}
                    <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-lg border border-border/40 text-xs font-semibold w-full sm:w-auto justify-center">
                      <button
                        type="button"
                        onClick={() => setActiveFilter('ALL')}
                        className={`px-3 py-1 rounded-md transition-all ${
                          activeFilter === 'ALL'
                            ? 'bg-background text-foreground shadow-xs font-bold'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        All ({questions.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveFilter('CORRECT')}
                        className={`px-3 py-1 rounded-md transition-all flex items-center justify-center gap-1 ${
                          activeFilter === 'CORRECT'
                            ? 'bg-background text-emerald-600 dark:text-emerald-400 shadow-xs font-bold'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        <CheckCircleIcon className="size-3.5 text-emerald-500" />
                        Correct ({correctCount})
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveFilter('INCORRECT')}
                        className={`px-3 py-1 rounded-md transition-all flex items-center justify-center gap-1 ${
                          activeFilter === 'INCORRECT'
                            ? 'bg-background text-red-600 dark:text-red-400 shadow-xs font-bold'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        <XCircleIcon className="size-3.5 text-red-500" />
                        Mistakes ({incorrectCount})
                      </button>
                    </div>
                  </div>

                  {/* Questions List */}
                  <div className="space-y-3.5">
                    {filteredQuestions.length === 0 ? (
                      <div className="p-8 text-center text-muted-foreground rounded-xl border bg-muted/10 text-xs">
                        No questions match the selected filter.
                      </div>
                    ) : (
                      filteredQuestions.map((q) => (
                        <ReviewQuestionCard key={q.id} question={q} />
                      ))
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* 3. Footer */}
        <DialogFooter className="px-5 py-3 sm:px-6 sm:py-3.5 border-t bg-muted/20 shrink-0 flex flex-col sm:flex-row justify-between items-center gap-2">
          <div className="text-xs text-muted-foreground font-medium text-center sm:text-left">
            {reviewData && isUnlocked && (
              <span>
                Displaying <strong>{filteredQuestions.length}</strong> of <strong>{questions.length}</strong> questions
              </span>
            )}
          </div>
          <Button
            size="sm"
            variant="default"
            className="w-full sm:w-auto px-6 font-bold text-xs h-9"
            onClick={onClose}
          >
            Close Review
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
