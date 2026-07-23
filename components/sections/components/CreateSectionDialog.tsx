import React from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { PlusIcon } from 'lucide-react'
import { Course } from '../../sections-manager'

interface CreateSectionDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  courses: Course[]
  newSectionName: string
  setNewSectionName: (val: string) => void
  newSectionCourse: string
  setNewSectionCourse: (val: string) => void
  onSave: () => void
  isCreating: boolean
}

export function CreateSectionDialog({
  open,
  onOpenChange,
  courses,
  newSectionName,
  setNewSectionName,
  newSectionCourse,
  setNewSectionCourse,
  onSave,
  isCreating
}: CreateSectionDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger
        render={
          <Button size="sm">
            <PlusIcon className="size-4 mr-2" />
            New Section
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create Section</DialogTitle>
          <DialogDescription>Add a new class section and link it to a course.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4 py-2">
          <div>
            <label className="text-sm font-medium mb-1.5 block">Section Name</label>
            <Input
              placeholder="e.g. CS101-A"
              value={newSectionName}
              onChange={(e) => setNewSectionName(e.target.value)}
            />
          </div>
          <div>
            <label className="text-sm font-medium mb-1.5 block">Course</label>
            <Select value={newSectionCourse} onValueChange={(v) => setNewSectionCourse(v ?? '')}>
              <SelectTrigger className="w-full">
                <span className="truncate">
                  {newSectionCourse 
                    ? courses.find(c => c.id === newSectionCourse)?.title 
                    : "Select a course..."}
                </span>
              </SelectTrigger>
              <SelectContent>
                {courses.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.title}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button disabled={!newSectionName || !newSectionCourse || isCreating} onClick={onSave}>
            {isCreating ? 'Creating...' : 'Create Section'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
