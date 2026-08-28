import React from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { BookOpenIcon, AlertTriangleIcon, ArrowRightIcon, RotateCcwIcon, CheckCircleIcon } from 'lucide-react'
import { format } from 'date-fns'

interface ActivityStartDialogProps {
  selectedActivity: any | null
  onClose: () => void
}

export function ActivityStartDialog({
  selectedActivity,
  onClose,
}: ActivityStartDialogProps) {
  const router = useRouter()

  if (!selectedActivity) return null

  const hasDraft = selectedActivity.hasDraft === true
  const draftSavedAt = selectedActivity.draftSavedAt

  return (
    <Dialog open={selectedActivity !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[700px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl font-bold">
            {hasDraft ? (
              <>
                <RotateCcwIcon className="size-5 text-indigo-500" />
                Resume Your Progress
              </>
            ) : (
              <>
                <BookOpenIcon className="size-5 text-primary" />
                Preparation Flashcard
              </>
            )}
          </DialogTitle>
          <DialogDescription>
            {hasDraft
              ? "Your in-progress answers were safely saved. You can pick up right where you left off."
              : "Review study details and guidelines before launching the session."}
          </DialogDescription>
        </DialogHeader>

        <div className="py-4 space-y-4">
          {hasDraft && (
            <div className="bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-200/60 dark:border-indigo-900/40 rounded-lg p-4 flex gap-3 items-start text-indigo-950 dark:text-indigo-200">
              <CheckCircleIcon className="size-5 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h5 className="font-semibold text-sm">
                  Active Progress Restored
                </h5>
                <p className="text-xs text-indigo-900/90 dark:text-indigo-300/90 leading-normal">
                  We found saved draft answers from your earlier session{draftSavedAt ? ` (last saved ${format(new Date(draftSavedAt), 'MMM d, yyyy h:mm a')})` : ''}. Clicking resume will automatically reload your answered questions.
                </p>
              </div>
            </div>
          )}

          <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 space-y-2">
            <h4 className="font-semibold text-foreground text-sm uppercase tracking-wider">
              Instructor Instructions & Notes
            </h4>
            <div className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed max-h-[50vh] overflow-y-auto pr-1">
              {selectedActivity.template?.flashcard || 
                "No specific preparation notes have been provided by the instructor for this quiz. Prepare yourself and click start below when ready!"}
            </div>
          </div>

          {selectedActivity.latePenalty > 0 && (
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4 flex gap-3 items-start text-amber-900 dark:text-amber-300">
              <AlertTriangleIcon className="size-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h5 className="font-semibold text-sm text-amber-950 dark:text-amber-200">
                  Late Submission Policy Active (-{selectedActivity.latePenalty}%)
                </h5>
                <p className="text-xs text-amber-900/90 dark:text-amber-300/90 leading-normal">
                  This assignment has been reopened. A <strong>{selectedActivity.latePenalty}% proportional late penalty</strong> will be deducted from your earned points upon submission.
                </p>
              </div>
            </div>
          )}

          {selectedActivity.template?.isSecure !== false ? (
            <div className="bg-amber-50/50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/50 rounded-lg p-4 flex gap-3 items-start">
              <AlertTriangleIcon className="size-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h5 className="font-semibold text-amber-900 dark:text-amber-300 text-sm">
                  Secure Session Warning
                </h5>
                <p className="text-xs text-amber-800 dark:text-amber-400 leading-normal">
                  This quiz runs in a secure environment. Clicking start will lock your screen into **Fullscreen Mode**. Exiting fullscreen or swapping tabs will lock your exam and flag your submission for review.
                </p>
              </div>
            </div>
          ) : (
            <div className="bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/50 rounded-lg p-4 flex gap-3 items-start">
              <BookOpenIcon className="size-5 text-blue-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h5 className="font-semibold text-blue-900 dark:text-blue-300 text-sm">
                  Open Assignment Mode
                </h5>
                <p className="text-xs text-blue-800 dark:text-blue-400 leading-normal">
                  This activity is open-ended. Strict anti-cheat monitoring and fullscreen locks are disabled. You may switch tabs to access your online document or external IDE.
                </p>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button 
            variant="outline" 
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button 
            className={hasDraft ? "bg-indigo-600 hover:bg-indigo-700 text-white" : "bg-primary hover:bg-primary/90 text-primary-foreground"}
            onClick={() => {
              const id = selectedActivity.id
              onClose()
              router.push(`/student/activity/${id}`)
            }}
          >
            {hasDraft ? "Resume Quiz" : "I am Ready, Start"} <ArrowRightIcon className="size-4 ml-1.5" />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
