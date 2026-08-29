import React from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { CheckIcon, ShieldAlertIcon, AlertTriangleIcon, ClockIcon } from 'lucide-react'
import { useRouter } from 'next/navigation'

function formatDuration(seconds?: number | null): string {
  if (seconds === undefined || seconds === null || seconds < 0) return '0s'
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  if (h > 0) return `${h}h ${m}m ${s}s`
  if (m > 0) return `${m}m ${s}s`
  return `${s}s`
}

interface ResultScoreModalProps {
  open: boolean
  resultScore: number | null
  violationCount?: number
  resultDetails?: {
    rawScore?: number | null
    rawEarnedScore?: number
    finalEarnedScore?: number
    totalMaxScore?: number
    penaltyPoints?: number
    latePenalty?: number
    timeTaken?: number | null
  } | null
}

export function ResultScoreModal({ open, resultScore, violationCount = 0, resultDetails }: ResultScoreModalProps) {
  const router = useRouter()

  const needsReview = violationCount >= 3
  const hasWarning = violationCount > 0 && violationCount < 3
  const hasPenalty = (resultDetails?.penaltyPoints ?? 0) > 0

  return (
    <Dialog open={open}>
      <DialogContent className="sm:max-w-md text-center" showCloseButton={false}>
        <div className="flex justify-center mb-4 mt-6">
          {needsReview ? (
            <div className="size-20 bg-amber-100 dark:bg-amber-950/40 rounded-full flex items-center justify-center border border-amber-200">
              <ShieldAlertIcon className="size-10 text-amber-600 dark:text-amber-400 animate-pulse" />
            </div>
          ) : (
            <div className="size-20 bg-green-100 dark:bg-green-950/40 rounded-full flex items-center justify-center border border-green-200">
              <CheckIcon className="size-10 text-green-600 dark:text-green-400" />
            </div>
          )}
        </div>

        <DialogTitle className="text-2xl font-bold">
          {needsReview ? 'Quiz Submitted with Security Flag' : 'Quiz Submitted!'}
        </DialogTitle>

        <DialogDescription className="text-base text-muted-foreground">
          {needsReview 
            ? 'Your answers have been saved, but multiple focus loss events were recorded.' 
            : hasWarning
            ? 'You have completed this quiz. Please note the recorded security notice below.'
            : 'You have successfully completed this quiz.'}
        </DialogDescription>
        
        <div className="my-6">
          {needsReview ? (
            <div className="bg-amber-50 dark:bg-amber-950/30 p-4 rounded-xl border border-amber-200 dark:border-amber-900/40 text-amber-900 dark:text-amber-300 space-y-2 text-center">
              <div className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                {violationCount} Focus Exits Logged
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Because 3 or more exits were detected, your score will be reviewed and finalized by your instructor before being recorded into the gradebook.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {resultScore !== null ? (
                <div className="space-y-2">
                  <div className="text-6xl font-black text-primary">{Math.round(resultScore)}%</div>
                  <p className="text-sm text-muted-foreground font-medium">
                    {hasPenalty ? 'Final Adjusted Score' : 'Auto-Graded Score'}
                  </p>

                  {hasPenalty && resultDetails && (
                    <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 p-3 text-xs space-y-1.5 text-left mt-3">
                      <div className="font-semibold text-amber-900 dark:text-amber-300 flex items-center justify-between">
                        <span>Late Penalty Applied ({resultDetails.latePenalty}%)</span>
                        <span className="text-red-500 font-bold">-{resultDetails.penaltyPoints} pts</span>
                      </div>
                      <div className="text-muted-foreground flex items-center justify-between">
                        <span>Raw Score Earned:</span>
                        <span className="font-medium text-foreground">
                          {resultDetails.rawEarnedScore} / {resultDetails.totalMaxScore} pts ({Math.round(resultDetails.rawScore || 0)}%)
                        </span>
                      </div>
                      <div className="text-foreground font-semibold flex items-center justify-between border-t pt-1 border-border/40">
                        <span>Final Recorded Score:</span>
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                          {resultDetails.finalEarnedScore} / {resultDetails.totalMaxScore} pts ({Math.round(resultScore)}%)
                        </span>
                      </div>
                    </div>
                  )}
                  {/* Total Time Taken Banner */}
                  {resultDetails?.timeTaken !== undefined && resultDetails?.timeTaken !== null && (
                    <div className="inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-full bg-muted/60 text-muted-foreground text-xs font-medium border border-border/40 mt-1">
                      <ClockIcon className="size-3.5 text-primary" />
                      <span>Time Taken: <strong className="text-foreground">{formatDuration(resultDetails.timeTaken)}</strong></span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="text-lg font-medium">Pending Manual Grading</div>
                  <p className="text-sm text-muted-foreground">This quiz contains questions that require your instructor&apos;s review.</p>
                  {resultDetails?.timeTaken !== undefined && resultDetails?.timeTaken !== null && (
                    <div className="inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-full bg-muted/60 text-muted-foreground text-xs font-medium border border-border/40 mt-1">
                      <ClockIcon className="size-3.5 text-primary" />
                      <span>Time Taken: <strong className="text-foreground">{formatDuration(resultDetails.timeTaken)}</strong></span>
                    </div>
                  )}
                </div>
              )}

              {hasWarning && (
                <div className="bg-amber-50/80 dark:bg-amber-950/30 p-3 rounded-lg border border-amber-200/80 dark:border-amber-900/40 text-left flex items-start gap-2.5">
                  <AlertTriangleIcon className="size-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div className="text-xs text-amber-800 dark:text-amber-300">
                    <span className="font-semibold">{violationCount} Focus Exit{violationCount > 1 ? 's' : ''} Recorded:</span> A security warning was logged. Exiting 3 or more times will require manual instructor review.
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
        
        <DialogFooter className="sm:justify-center pt-4 border-t">
          <Button size="lg" className="w-full" onClick={() => {
            router.push('/student')
            router.refresh()
          }}>
            Return to Dashboard
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
