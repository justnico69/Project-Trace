import React from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Course } from '../../sections-manager'
import { PRESET_COLORS } from '../hooks/useSectionsManager'

interface EditSectionDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  courses: Course[]
  editSectionName: string
  setEditSectionName: (val: string) => void
  editSectionCourse: string
  setEditSectionCourse: (val: string) => void
  editColorCode: string
  setEditColorCode: (val: string) => void
  onSave: () => void
  isEditing: boolean
}

export function EditSectionDialog({
  open,
  onOpenChange,
  courses,
  editSectionName,
  setEditSectionName,
  editSectionCourse,
  setEditSectionCourse,
  editColorCode,
  setEditColorCode,
  onSave,
  isEditing
}: EditSectionDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Section</DialogTitle>
          <DialogDescription>Change section details and color coding.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4 py-2">
          <div>
            <label className="text-sm font-medium mb-1.5 block">Section Name</label>
            <Input
              placeholder="e.g. CS101-A"
              value={editSectionName}
              onChange={(e) => setEditSectionName(e.target.value)}
            />
          </div>
          <div>
            <label className="text-sm font-medium mb-1.5 block">Course</label>
            <Select value={editSectionCourse} onValueChange={(v) => setEditSectionCourse(v ?? '')}>
              <SelectTrigger className="w-full">
                <span className="truncate">
                  {editSectionCourse 
                    ? courses.find(c => c.id === editSectionCourse)?.title 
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
          <div>
            <label className="text-sm font-medium mb-1.5 block">Color Code</label>
            <div className="flex flex-wrap gap-2 mt-2">
              {PRESET_COLORS.map(color => (
                <button
                  key={color.value}
                  className={`w-8 h-8 rounded-full border-2 transition-all cursor-pointer ${editColorCode === color.value ? 'border-primary scale-110' : 'border-transparent hover:scale-105 shadow-sm'}`}
                  style={{ backgroundColor: color.value }}
                  onClick={() => setEditColorCode(color.value)}
                  title={color.label}
                  type="button"
                />
              ))}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button disabled={!editSectionName || !editSectionCourse || isEditing} onClick={onSave}>
            {isEditing ? 'Saving...' : 'Save Changes'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
