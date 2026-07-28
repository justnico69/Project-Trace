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
import { AlertTriangleIcon, ShieldCheckIcon } from 'lucide-react'
import { useIsMobile } from '@/hooks/use-mobile'

interface FocusLostWarningModalProps {
  open: boolean
  violationCount: number
  onResume: () => void
}

export function FocusLostWarningModal({ open, violationCount, onResume }: FocusLostWarningModalProps) {
  const isMobile = useIsMobile()

  return (
    <Dialog open={open}>
      <DialogContent className="sm:max-w-[480px] animate-in fade-in zoom-in duration-200" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle className="text-red-600 flex items-center gap-2 font-bold text-xl">
            <AlertTriangleIcon className="size-6 text-red-600 animate-pulse" />
            Security Warning (Violation #{violationCount})
          </DialogTitle>
          <DialogDescription className="text-red-900/80 dark:text-red-400 font-medium">
            You navigated away from the quiz, switched apps, or exited fullscreen mode.
          </DialogDescription>
        </DialogHeader>
        <div className="py-2 text-sm leading-relaxed text-muted-foreground space-y-2">
          <p>
            All focus loss events are recorded. Exiting the quiz multiple times will flag your submission for manual instructor review.
          </p>
          <div className="bg-red-50 dark:bg-red-950/40 p-3 rounded-lg border border-red-200 dark:border-red-900/50 text-red-800 dark:text-red-300 text-xs font-semibold">
            Total Logged Violations: {violationCount}
          </div>
        </div>
        <DialogFooter className="pt-2">
          <Button 
            className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold flex items-center justify-center gap-1.5"
            onClick={() => {
              if (isMobile || !document.documentElement.requestFullscreen) {
                onResume()
              } else {
                document.documentElement.requestFullscreen().then(() => {
                  onResume()
                }).catch(() => {
                  onResume()
                })
              }
            }}
          >
            <ShieldCheckIcon className="size-4" /> {isMobile ? "Return to Quiz & Resume" : "Re-enter Fullscreen & Resume"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
