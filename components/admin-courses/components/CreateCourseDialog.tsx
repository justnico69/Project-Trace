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

interface CreateCourseDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  code: string
  setCode: (val: string) => void
  title: string
  setTitle: (val: string) => void
  description: string
  setDescription: (val: string) => void
  onSave: () => void
  isCreating: boolean
}

export function CreateCourseDialog({
  open,
  onOpenChange,
  code,
  setCode,
  title,
  setTitle,
  description,
  setDescription,
  onSave,
  isCreating
}: CreateCourseDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create New Course</DialogTitle>
          <DialogDescription>
            Add a new course to the catalog. Instructors will be able to create sections under this course.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4 py-4">
          <div>
            <label className="text-sm font-medium mb-1.5 block">Course Code / ID *</label>
            <Input
              placeholder="e.g. CS101"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          </div>
          <div>
            <label className="text-sm font-medium mb-1.5 block">Course Title *</label>
            <Input
              placeholder="e.g. Introduction to Programming"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div>
            <label className="text-sm font-medium mb-1.5 block">Description (Optional)</label>
            <Input
              placeholder="e.g. Basic concepts of Python"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button disabled={!title || !code || isCreating} onClick={onSave}>
            {isCreating ? 'Creating...' : 'Create Course'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
