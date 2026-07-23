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
import { toast } from 'sonner'

interface FocusLostWarningModalProps {
  open: boolean
  onResume: () => void
}

export function FocusLostWarningModal({ open, onResume }: FocusLostWarningModalProps) {
  return (
    <Dialog open={open}>
      <DialogContent className="sm:max-w-[480px] animate-in fade-in zoom-in duration-200" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle className="text-red-600 flex items-center gap-2 font-bold text-xl">
            <AlertTriangleIcon className="size-6 text-red-600 animate-pulse" />
            Suspicious Activity Detected
          </DialogTitle>
          <DialogDescription className="text-red-900/80 dark:text-red-400">
            You have exited Fullscreen mode or navigated away from the quiz page. This violation has been logged.
          </DialogDescription>
        </DialogHeader>
        <div className="py-2 text-sm leading-relaxed text-muted-foreground">
          To continue working on the quiz, you must re-enter fullscreen immediately. Navigating away repeatedly will flag your test for review.
        </div>
        <DialogFooter className="pt-2">
          <Button 
            className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold flex items-center justify-center gap-1.5"
            onClick={() => {
              document.documentElement.requestFullscreen().then(() => {
                onResume()
              }).catch(() => {
                toast.error("Could not enter fullscreen. Please try again.")
              })
            }}
          >
            <ShieldCheckIcon className="size-4" /> Re-enter Fullscreen & Resume
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
