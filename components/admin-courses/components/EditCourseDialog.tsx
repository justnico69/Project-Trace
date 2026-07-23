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
import { Input } from '@/components/ui/input'

interface EditCourseDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editCode: string
  setEditCode: (val: string) => void
  editTitle: string
  setEditTitle: (val: string) => void
  editDescription: string
  setEditDescription: (val: string) => void
  onSave: () => void
  isUpdating: boolean
}

export function EditCourseDialog({
  open,
  onOpenChange,
  editCode,
  setEditCode,
  editTitle,
  setEditTitle,
  editDescription,
  setEditDescription,
  onSave,
  isUpdating
}: EditCourseDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Course</DialogTitle>
          <DialogDescription>
            Update course details in the TRACE catalog.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4 py-4">
          <div>
            <label className="text-sm font-medium mb-1.5 block">Course Code / ID *</label>
            <Input
              value={editCode}
              onChange={(e) => setEditCode(e.target.value)}
            />
          </div>
          <div>
            <label className="text-sm font-medium mb-1.5 block">Course Title *</label>
            <Input
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
            />
          </div>
          <div>
            <label className="text-sm font-medium mb-1.5 block">Description (Optional)</label>
            <Input
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button disabled={!editTitle || !editCode || isUpdating} onClick={onSave}>
            {isUpdating ? 'Saving...' : 'Save Changes'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
