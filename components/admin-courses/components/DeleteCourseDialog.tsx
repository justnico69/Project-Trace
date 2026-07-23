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
import { Course } from '../../admin-courses-manager'

interface DeleteCourseDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  courseToDelete: Course | null
  onConfirmDelete: () => void
  isDeleting: boolean
}

export function DeleteCourseDialog({
  open,
  onOpenChange,
  courseToDelete,
  onConfirmDelete,
  isDeleting
}: DeleteCourseDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-destructive">Delete Course</DialogTitle>
          <DialogDescription>
            Are you sure you want to delete course <strong className="text-foreground">{courseToDelete?.code} ({courseToDelete?.title})</strong>?
            <br /><br />
            <span className="text-destructive font-medium">Warning:</span> Deleting this course will also delete all associated sections, rosters, and grade records!
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={onConfirmDelete} disabled={isDeleting}>
            {isDeleting ? 'Deleting...' : 'Delete Permanently'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
