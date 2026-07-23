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

interface EndSessionDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirmEnd: () => void
  isEnding: boolean
}

export function EndSessionDialog({
  open,
  onOpenChange,
  onConfirmEnd,
  isEnding
}: EndSessionDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>End Class Session?</DialogTitle>
          <DialogDescription>
            Are you sure you want to end this live attendance session? Unmarked students will remain ABSENT.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button variant="destructive" onClick={onConfirmEnd} disabled={isEnding}>
            {isEnding ? 'Ending...' : 'End Session'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
