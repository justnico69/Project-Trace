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
  CheckCircle2Icon,
  LockIcon,
  ClockIcon,
  AlertTriangleIcon,
  ExternalLinkIcon,
  CheckIcon,
  XIcon,
  AwardIcon,
} from 'lucide-react'
import { format } from 'date-fns'
import { getStudentSubmissionReviewAction } from '@/app/actions/student'
import { toast } from 'sonner'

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
          onClose()
        }
      })
      .catch((err) => {
        if (!isMounted) return
        toast.error(err?.message || 'An unexpected error occurred.')
        onClose()
      })
      .finally(() => {
        if (isMounted) setIsLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [activityId, onClose])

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
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col p-0 gap-0 overflow-hidden">
        {/* Header */}
        <DialogHeader className="p-5 sm:p-6 border-b bg-muted/20 shrink-0">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {reviewData?.sectionName || 'Submission Review'}
              </span>
              {reviewData?.courseTitle && (
                <span className="text-xs text-muted-foreground/60">• {reviewData.courseTitle}</span>
              )}
            </div>
            <DialogTitle className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              {reviewData?.title || 'Quiz Review'}
            </DialogTitle>
            {reviewData?.description && (
              <DialogDescription className="text-xs sm:text-sm line-clamp-2 mt-0.5">
                {reviewData.description}
              </DialogDescription>
            )}
          </div>
        </DialogHeader>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3 text-muted-foreground">
              <div className="size-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
              <p className="text-sm font-medium">Loading submission details...</p>
            </div>
          ) : !reviewData ? (
            <div className="text-center py-16 text-muted-foreground text-sm">
              No submission data available.
            </div>
          ) : (
            <>
              {/* Scorecard Hero Banner */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 bg-card border rounded-xl p-4 sm:p-5 shadow-xs">
                {/* Score Section */}
                <div className="flex items-center gap-3.5 sm:border-r border-border/60 sm:pr-4">
                  <div className="size-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <AwardIcon className="size-6" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Final Score
                    </div>
                    <div className="text-2xl font-extrabold text-foreground tracking-tight flex items-baseline gap-1.5">
                      <span>{reviewData.rawScore}</span>
                      <span className="text-sm font-medium text-muted-foreground">/ {reviewData.totalMaxScore} pts</span>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary ml-1">
                        {Math.round(reviewData.score ?? 0)}%
                      </span>
                    </div>
                  </div>
                </div>

                {/* Submitted Timestamp */}
                <div className="flex items-center gap-3.5 sm:border-r border-border/60 sm:px-4">
                  <div className="size-12 rounded-xl bg-muted/60 text-muted-foreground flex items-center justify-center shrink-0">
                    <ClockIcon className="size-6" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Submitted At
                    </div>
                    <div className="text-sm font-semibold text-foreground">
                      {reviewData.submittedAt
                        ? format(new Date(reviewData.submittedAt), 'MMM d, yyyy')
                        : '—'}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {reviewData.submittedAt
                        ? format(new Date(reviewData.submittedAt), 'h:mm a')
                        : ''}
                    </div>
                  </div>
                </div>

                {/* Security / Review Status */}
                <div className="flex items-center gap-3.5 sm:pl-4">
                  <div
                    className={`size-12 rounded-xl flex items-center justify-center shrink-0 ${
                      reviewData.violationCount >= 3
                        ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                        : reviewData.violationCount > 0
                        ? 'bg-amber-500/10 text-amber-600'
                        : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {reviewData.violationCount >= 3 ? (
                      <AlertTriangleIcon className="size-6" />
                    ) : (
                      <CheckCircle2Icon className="size-6" />
                    )}
                  </div>
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Security Status
                    </div>
                    <div className="text-sm font-semibold text-foreground">
                      {reviewData.violationCount === 0
                        ? 'Verified Clean'
                        : reviewData.violationCount >= 3
                        ? 'Under Review'
                        : 'Recorded with Warnings'}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {reviewData.violationCount === 0
                        ? '0 Focus Exits'
                        : `${reviewData.violationCount} Focus Exit${reviewData.violationCount > 1 ? 's' : ''}`}
                    </div>
                  </div>
                </div>
              </div>

              {/* Locked Feedback View */}
              {!isUnlocked ? (
                <div className="rounded-xl border border-amber-200/80 dark:border-amber-900/50 bg-amber-50/50 dark:bg-amber-950/20 p-6 sm:p-8 text-center space-y-4">
                  <div className="size-14 rounded-full bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300 mx-auto flex items-center justify-center shadow-xs">
                    <LockIcon className="size-7" />
                  </div>
                  <div className="max-w-md mx-auto space-y-1.5">
                    <h4 className="text-lg font-bold text-amber-950 dark:text-amber-200">
                      Detailed Feedback is Locked
                    </h4>
                    <p className="text-xs sm:text-sm text-amber-800/90 dark:text-amber-400 leading-relaxed">
                      {reviewData.scheduledCloseAt ? (
                        <>
                          To maintain assessment integrity for all students, detailed questions and correct answers will be released once this quiz officially closes on{' '}
                          <strong className="font-semibold text-amber-950 dark:text-amber-200">
                            {format(new Date(reviewData.scheduledCloseAt), 'MMM d, yyyy h:mm a')}
                          </strong>
                          .
                        </>
                      ) : (
                        'Detailed questions and correct answers will become available once released by your instructor.'
                      )}
                    </p>
                  </div>
                  <div className="pt-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full bg-amber-200/60 dark:bg-amber-900/40 text-amber-900 dark:text-amber-300">
                      <ClockIcon className="size-3.5" /> Answers withheld until deadline
                    </span>
                  </div>
                </div>
              ) : (
                /* Unlocked Detailed Question Breakdown */
                <div className="space-y-4">
                  {/* Filter & Summary Header */}
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b pb-3">
                    <div>
                      <h4 className="font-bold text-base text-foreground">Question-by-Question Review</h4>
                      <p className="text-xs text-muted-foreground">
                        Review your answers, scoring, and correct solutions.
                      </p>
                    </div>

                    <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-lg border border-border/40 text-xs font-medium self-stretch sm:self-auto justify-center">
                      <button
                        type="button"
                        onClick={() => setActiveFilter('ALL')}
                        className={`px-3 py-1 rounded-md transition-all ${
                          activeFilter === 'ALL'
                            ? 'bg-background text-foreground shadow-xs'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        All ({questions.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveFilter('CORRECT')}
                        className={`px-3 py-1 rounded-md transition-all ${
                          activeFilter === 'CORRECT'
                            ? 'bg-background text-emerald-600 dark:text-emerald-400 shadow-xs'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        Correct ({correctCount})
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveFilter('INCORRECT')}
                        className={`px-3 py-1 rounded-md transition-all ${
                          activeFilter === 'INCORRECT'
                            ? 'bg-background text-red-600 dark:text-red-400 shadow-xs'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        Needs Work ({incorrectCount})
                      </button>
                    </div>
                  </div>

                  {/* Questions List */}
                  <div className="space-y-4">
                    {filteredQuestions.map((q) => {
                      const isMcq = q.type === 'MCQ'
                      const isParson = q.type === 'PARSON'
                      const isDebug = q.type === 'DEBUG'
                      const isEssay = q.type === 'ESSAY'
                      const isLink = q.type === 'EXTERNAL_LINK'

                      return (
                        <div
                          key={q.id}
                          className={`rounded-xl border p-4 sm:p-5 space-y-4 bg-card transition-all ${
                            q.isCorrect
                              ? 'border-emerald-200/80 dark:border-emerald-900/40'
                              : 'border-red-200/80 dark:border-red-900/40'
                          }`}
                        >
                          {/* Question Card Header */}
                          <div className="flex justify-between items-start gap-3">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-sm text-foreground">
                                Question {q.index}
                              </span>
                              <Badge
                                variant="outline"
                                className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5"
                              >
                                {isMcq && 'Multiple Choice'}
                                {isParson && "Parson's Problem"}
                                {isDebug && 'Code Debugging'}
                                {isEssay && 'Essay Response'}
                                {isLink && 'External Document Link'}
                              </Badge>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              {q.isCorrect ? (
                                <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 text-xs font-semibold shadow-none">
                                  <CheckIcon className="size-3 mr-1" />
                                  {q.earnedScore} / {q.maxScore} pt{q.maxScore > 1 ? 's' : ''}
                                </Badge>
                              ) : (
                                <Badge className="bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/30 text-xs font-semibold shadow-none">
                                  <XIcon className="size-3 mr-1" />
                                  {q.earnedScore} / {q.maxScore} pt{q.maxScore > 1 ? 's' : ''}
                                </Badge>
                              )}
                            </div>
                          </div>

                          {/* Prompt */}
                          <div className="text-sm text-foreground font-medium whitespace-pre-wrap leading-relaxed">
                            {q.prompt}
                          </div>

                          {/* MCQ Question Option Review */}
                          {isMcq && Array.isArray(q.options) && (
                            <div className="space-y-2 pt-1">
                              {q.options.map((opt: string, optIdx: number) => {
                                const isStudentSelected = Number(q.studentAnswer) === optIdx
                                const isCorrectChoice = Number(q.correctIndex) === optIdx

                                let itemStyle = 'border-border/50 bg-muted/20 text-muted-foreground'
                                let badge = null

                                if (isStudentSelected && isCorrectChoice) {
                                  itemStyle =
                                    'border-emerald-500/50 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-950 dark:text-emerald-200 font-semibold'
                                  badge = (
                                    <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                                      <CheckIcon className="size-3.5" /> Your Answer (Correct)
                                    </span>
                                  )
                                } else if (isStudentSelected && !isCorrectChoice) {
                                  itemStyle =
                                    'border-red-500/50 bg-red-50/70 dark:bg-red-950/30 text-red-950 dark:text-red-200 font-semibold'
                                  badge = (
                                    <span className="text-[11px] font-bold text-red-600 dark:text-red-400 flex items-center gap-1">
                                      <XIcon className="size-3.5" /> Your Answer (Incorrect)
                                    </span>
                                  )
                                } else if (!isStudentSelected && isCorrectChoice) {
                                  itemStyle =
                                    'border-emerald-500/40 bg-emerald-50/30 dark:bg-emerald-950/15 text-emerald-900 dark:text-emerald-300'
                                  badge = (
                                    <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                                      <CheckIcon className="size-3.5" /> Correct Answer
                                    </span>
                                  )
                                }

                                return (
                                  <div
                                    key={optIdx}
                                    className={`p-3 rounded-lg border flex flex-col sm:flex-row justify-between sm:items-center gap-2 text-xs sm:text-sm ${itemStyle}`}
                                  >
                                    <div className="flex items-start gap-2.5">
                                      <span className="font-mono text-xs uppercase px-1.5 py-0.5 rounded bg-muted/60 text-foreground font-semibold shrink-0">
                                        {String.fromCharCode(65 + optIdx)}
                                      </span>
                                      <span className="leading-snug">{opt}</span>
                                    </div>
                                    {badge && <div className="shrink-0 pl-7 sm:pl-0">{badge}</div>}
                                  </div>
                                )
                              })}
                            </div>
                          )}

                          {/* PARSON Review */}
                          {isParson && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                              <div className="space-y-1.5">
                                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                  Your Code Arrangement
                                </span>
                                <div className="rounded-lg border bg-zinc-950 text-zinc-100 p-3 font-mono text-xs overflow-x-auto min-h-[100px] leading-relaxed">
                                  {Array.isArray(q.studentAnswer) ? (
                                    q.studentAnswer.map((line: string, lIdx: number) => (
                                      <div key={lIdx} className="whitespace-pre">
                                        {line}
                                      </div>
                                    ))
                                  ) : typeof q.studentAnswer === 'string' && q.studentAnswer.trim() ? (
                                    <pre className="whitespace-pre-wrap">{q.studentAnswer}</pre>
                                  ) : (
                                    <span className="text-zinc-500 italic">No code submitted</span>
                                  )}
                                </div>
                              </div>

                              <div className="space-y-1.5">
                                <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                                  Correct Solution
                                </span>
                                <div className="rounded-lg border border-emerald-500/30 bg-zinc-950 text-emerald-300 p-3 font-mono text-xs overflow-x-auto min-h-[100px] leading-relaxed">
                                  <pre className="whitespace-pre-wrap">{q.correctCode || ''}</pre>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* DEBUG Review */}
                          {isDebug && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                              <div className="space-y-1.5">
                                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                  Your Submitted Fix
                                </span>
                                <div className="rounded-lg border bg-zinc-950 text-zinc-100 p-3 font-mono text-xs overflow-x-auto min-h-[100px] leading-relaxed">
                                  {typeof q.studentAnswer === 'string' && q.studentAnswer.trim() ? (
                                    <pre className="whitespace-pre-wrap">{q.studentAnswer}</pre>
                                  ) : (
                                    <span className="text-zinc-500 italic">No code submitted</span>
                                  )}
                                </div>
                              </div>

                              <div className="space-y-1.5">
                                <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                                  Expected Solution
                                </span>
                                <div className="rounded-lg border border-emerald-500/30 bg-zinc-950 text-emerald-300 p-3 font-mono text-xs overflow-x-auto min-h-[100px] leading-relaxed">
                                  <pre className="whitespace-pre-wrap">{q.correctedCode || ''}</pre>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* EXTERNAL LINK Review */}
                          {isLink && (
                            <div className="space-y-1.5 pt-1">
                              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                Your Submitted Link
                              </span>
                              {q.studentAnswer ? (
                                <div className="p-3 rounded-lg border bg-muted/30 flex items-center justify-between gap-3">
                                  <span className="font-mono text-xs text-blue-600 dark:text-blue-400 truncate break-all">
                                    {String(q.studentAnswer)}
                                  </span>
                                  <a
                                    href={String(q.studentAnswer)}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="shrink-0 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                                  >
                                    Open Link <ExternalLinkIcon className="size-3.5" />
                                  </a>
                                </div>
                              ) : (
                                <div className="p-3 rounded-lg border bg-muted/20 text-xs text-muted-foreground italic">
                                  No link submitted.
                                </div>
                              )}
                            </div>
                          )}

                          {/* ESSAY Review */}
                          {isEssay && (
                            <div className="space-y-1.5 pt-1">
                              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                Your Submitted Response
                              </span>
                              <div className="p-3 rounded-lg border bg-muted/20 text-xs sm:text-sm whitespace-pre-wrap leading-relaxed">
                                {q.studentAnswer || (
                                  <span className="text-muted-foreground italic">No response submitted.</span>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Explanation note if available */}
                          {q.explanation && (
                            <div className="rounded-lg bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-900/40 p-3 text-xs text-blue-950 dark:text-blue-300">
                              <span className="font-bold block mb-0.5">Instructor Explanation:</span>
                              <span>{q.explanation}</span>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <DialogFooter className="p-4 sm:p-5 border-t bg-muted/20 shrink-0">
          <Button variant="outline" className="w-full sm:w-auto" onClick={onClose}>
            Close Review
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
