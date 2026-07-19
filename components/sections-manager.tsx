'use client'

import * as React from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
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
  SelectValue,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { PlusIcon, UsersIcon, MoreHorizontalIcon, Edit2Icon, Trash2Icon } from 'lucide-react'
import { createSectionAction, updateSectionAction, deleteSectionAction } from '@/app/actions/instructor'
import { useRouter } from 'next/navigation'

interface Course { id: string; title: string }
interface Section { 
  id: string; 
  name: string; 
  courseId: string;
  course: { title: string }; 
  colorCode: string | null;
  _count: { rosters: number };
  rosteredIds: string[];
  registeredStudents: { universityId: string; name: string; email: string | null }[];
}

interface SectionsManagerProps {
  courses: Course[]
  sections: Section[]
}

const PRESET_COLORS = [
  { label: 'Default Dark', value: '#18181b' },
  { label: 'Rose', value: '#e11d48' },
  { label: 'Orange', value: '#f97316' },
  { label: 'Amber', value: '#d97706' },
  { label: 'Emerald', value: '#059669' },
  { label: 'Cyan', value: '#0891b2' },
  { label: 'Blue', value: '#2563eb' },
  { label: 'Indigo', value: '#4f46e5' },
  { label: 'Violet', value: '#7c3aed' },
  { label: 'Fuchsia', value: '#c026d3' },
]

export function SectionsManager({ courses, sections }: SectionsManagerProps) {
  const router = useRouter()

  // Create Section state
  const [createOpen, setCreateOpen] = React.useState(false)
  const [newSectionName, setNewSectionName] = React.useState('')
  const [newSectionCourse, setNewSectionCourse] = React.useState('')
  const [isCreating, setIsCreating] = React.useState(false)

  // Edit Section state
  const [editOpen, setEditOpen] = React.useState(false)
  const [editSectionId, setEditSectionId] = React.useState('')
  const [editSectionName, setEditSectionName] = React.useState('')
  const [editSectionCourse, setEditSectionCourse] = React.useState('')
  const [editColorCode, setEditColorCode] = React.useState('#18181b')
  const [isEditing, setIsEditing] = React.useState(false)

  // Delete Section state
  const [deleteOpen, setDeleteOpen] = React.useState(false)
  const [deleteSectionId, setDeleteSectionId] = React.useState('')
  const [isDeleting, setIsDeleting] = React.useState(false)

  async function handleCreateSection() {
    if (!newSectionName || !newSectionCourse) return
    setIsCreating(true)
    const res = await createSectionAction({ name: newSectionName, courseId: newSectionCourse })
    if (res.success) {
      toast.success(`Section "${newSectionName}" created.`)
      setCreateOpen(false)
      setNewSectionName('')
      setNewSectionCourse('')
      setIsCreating(false)
      router.refresh()
    } else {
      toast.error(res.error || 'Failed to create section.')
      setIsCreating(false)
    }
  }

  function openEditModal(sec: Section) {
    setEditSectionId(sec.id)
    setEditSectionName(sec.name)
    setEditSectionCourse(sec.courseId)
    setEditColorCode(sec.colorCode || '#18181b')
    setEditOpen(true)
  }

  async function handleEditSection() {
    if (!editSectionName || !editSectionCourse) return
    setIsEditing(true)
    const res = await updateSectionAction({ 
      id: editSectionId, 
      name: editSectionName, 
      courseId: editSectionCourse,
      colorCode: editColorCode
    })
    if (res.success) {
      toast.success('Section updated successfully.')
      setEditOpen(false)
      setIsEditing(false)
      router.refresh()
    } else {
      toast.error(res.error || 'Failed to update section.')
      setIsEditing(false)
    }
  }

  function openDeleteModal(sec: Section) {
    setDeleteSectionId(sec.id)
    setDeleteOpen(true)
  }

  async function handleDeleteSection() {
    setIsDeleting(true)
    const res = await deleteSectionAction({ id: deleteSectionId })
    if (res.success) {
      toast.success('Section deleted successfully.')
      setDeleteOpen(false)
      setIsDeleting(false)
      router.refresh()
    } else {
      toast.error(res.error || 'Failed to delete section.')
      setIsDeleting(false)
    }
  }

  return (
    <div className="flex flex-col gap-6 px-4 lg:px-6">
      {/* Toolbar */}
      <div className="flex items-center gap-2">
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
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
              <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button disabled={!newSectionName || !newSectionCourse || isCreating} onClick={handleCreateSection}>
                {isCreating ? 'Creating...' : 'Create Section'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Modal */}
        <Dialog open={editOpen} onOpenChange={setEditOpen}>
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
              <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
              <Button disabled={!editSectionName || !editSectionCourse || isEditing} onClick={handleEditSection}>
                {isEditing ? 'Saving...' : 'Save Changes'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Modal */}
        <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete Section</DialogTitle>
              <DialogDescription>
                Are you sure you want to delete this section? This action cannot be undone. All related rosters, activity progress, and sessions will be permanently removed.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteOpen(false)}>Cancel</Button>
              <Button variant="destructive" disabled={isDeleting} onClick={handleDeleteSection}>
                {isDeleting ? 'Deleting...' : 'Delete Permanently'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Sections Grid */}
      {sections.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center border rounded-lg">
          <UsersIcon className="size-10 text-muted-foreground mb-3" />
          <p className="font-medium">No sections yet</p>
          <p className="text-sm text-muted-foreground">Create a section to start managing rosters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {sections.map((sec) => (
            <div 
              key={sec.id} 
              className="group rounded-xl border bg-card text-card-foreground shadow-sm hover:shadow-md transition-all overflow-hidden flex flex-col"
            >
              {/* Card Header with brand styling */}
              <div 
                className="p-5 flex flex-col gap-1 relative overflow-hidden cursor-pointer"
                style={{ backgroundColor: sec.colorCode || '#18181b' }}
                onClick={() => router.push(`/instructor/sections/${sec.id}`)}
              >
                <div className="absolute -right-4 -top-8 opacity-10">
                  <UsersIcon className="size-24 text-white" />
                </div>
                <h3 className="text-xl font-bold text-white tracking-tight z-10">{sec.name}</h3>
                <p className="text-white/80 text-sm font-medium z-10">{sec.course.title}</p>
              </div>
              
              {/* Card Body */}
              <div className="p-4 flex-1 flex items-center justify-between bg-card border-t">
                <DropdownMenu>
                  <DropdownMenuTrigger>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground">
                      <MoreHorizontalIcon className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start">
                    <DropdownMenuItem onClick={() => openEditModal(sec)} className="cursor-pointer">
                      <Edit2Icon className="size-4 mr-2" />
                      Edit Section
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem 
                      className="text-red-600 focus:text-red-600 focus:bg-red-50 dark:focus:bg-red-950 cursor-pointer" 
                      onClick={() => openDeleteModal(sec)}
                    >
                      <Trash2Icon className="size-4 mr-2" />
                      Delete Section
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                <Badge variant="default" className="bg-green-600 text-white hover:bg-green-600/80 cursor-default">
                  {sec.registeredStudents.length} students
                </Badge>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
