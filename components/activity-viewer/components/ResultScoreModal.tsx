import React from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { CheckIcon, ShieldAlertIcon } from 'lucide-react'
import { useRouter } from 'next/navigation'

interface ResultScoreModalProps {
  open: boolean
  resultScore: number | null
  violationCount?: number
}

export function ResultScoreModal({ open, resultScore, violationCount = 0 }: ResultScoreModalProps) {
  const router = useRouter()

  const hasViolations = violationCount > 0

  return (
    <Dialog open={open}>
      <DialogContent className="sm:max-w-md text-center" showCloseButton={false}>
        <div className="flex justify-center mb-4 mt-6">
          {hasViolations ? (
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
          {hasViolations ? 'Quiz Submitted with Security Flag' : 'Quiz Submitted!'}
        </DialogTitle>

        <DialogDescription className="text-base text-muted-foreground">
          {hasViolations 
            ? 'Your answers have been saved, but focus loss events were recorded.' 
            : 'You have successfully completed this quiz.'}
        </DialogDescription>
        
        <div className="my-6">
          {hasViolations ? (
            <div className="bg-amber-50 dark:bg-amber-950/30 p-4 rounded-xl border border-amber-200 dark:border-amber-900/40 text-amber-900 dark:text-amber-300 space-y-2 text-center">
              <div className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                {violationCount} Focus Exit{violationCount > 1 ? 's' : ''} Logged
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Your score will be reviewed and finalized by your instructor before being recorded into the gradebook.
              </p>
            </div>
          ) : resultScore !== null ? (
            <div className="space-y-2">
              <div className="text-6xl font-black text-primary">{Math.round(resultScore)}%</div>
              <p className="text-sm text-muted-foreground font-medium">Auto-Graded Score</p>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="text-lg font-medium">Pending Manual Grading</div>
              <p className="text-sm text-muted-foreground">This quiz contains questions that require your instructor&apos;s review.</p>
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
