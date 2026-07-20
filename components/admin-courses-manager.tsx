'use client'

import * as React from 'react'
import { PlusIcon, GraduationCapIcon, MoreVerticalIcon, PencilIcon, Trash2Icon } from 'lucide-react'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Card, CardContent, CardHeader, CardDescription, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  createCourseAction,
  updateCourseAction,
  deleteCourseAction,
} from '@/app/actions/admin'

interface Course {
  id: string
  code: string
  title: string
  description: string | null
  _count: { sections: number }
}

export function AdminCoursesManager({ courses }: { courses: Course[] }) {
  const router = useRouter()

  // Create state
  const [createOpen, setCreateOpen] = React.useState(false)
  const [code, setCode] = React.useState('')
  const [title, setTitle] = React.useState('')
  const [description, setDescription] = React.useState('')
  const [isCreating, setIsCreating] = React.useState(false)

  // Edit state
  const [editOpen, setEditOpen] = React.useState(false)
  const [selectedCourse, setSelectedCourse] = React.useState<Course | null>(null)
  const [editCode, setEditCode] = React.useState('')
  const [editTitle, setEditTitle] = React.useState('')
  const [editDescription, setEditDescription] = React.useState('')
  const [isUpdating, setIsUpdating] = React.useState(false)

  // Delete state
  const [deleteOpen, setDeleteOpen] = React.useState(false)
  const [courseToDelete, setCourseToDelete] = React.useState<Course | null>(null)
  const [isDeleting, setIsDeleting] = React.useState(false)

  async function handleCreateCourse() {
    if (!title || !code) return
    setIsCreating(true)
    const res = await createCourseAction({ code, title, description })
    if (res.success) {
      toast.success(`Course "${code}" created successfully.`)
      setCreateOpen(false)
      setCode('')
      setTitle('')
      setDescription('')
      router.refresh()
    } else {
      toast.error(res.error || 'Failed to create course.')
    }
    setIsCreating(false)
  }

  function openEditModal(course: Course) {
    setSelectedCourse(course)
    setEditCode(course.code)
    setEditTitle(course.title)
    setEditDescription(course.description || '')
    setEditOpen(true)
  }

  async function handleUpdateCourse() {
    if (!selectedCourse || !editCode || !editTitle) return
    setIsUpdating(true)
    const res = await updateCourseAction({
      id: selectedCourse.id,
      code: editCode,
      title: editTitle,
      description: editDescription,
    })
    if (res.success) {
      toast.success(`Course "${editCode}" updated successfully.`)
      setEditOpen(false)
      setSelectedCourse(null)
      router.refresh()
    } else {
      toast.error(res.error || 'Failed to update course.')
    }
    setIsUpdating(false)
  }

  function openDeleteModal(course: Course) {
    setCourseToDelete(course)
    setDeleteOpen(true)
  }

  async function handleDeleteCourse() {
    if (!courseToDelete) return
    setIsDeleting(true)
    const res = await deleteCourseAction({ id: courseToDelete.id })
    if (res.success) {
      toast.success(`Course "${courseToDelete.code}" deleted successfully.`)
      setDeleteOpen(false)
      setCourseToDelete(null)
      router.refresh()
    } else {
      toast.error(res.error || 'Failed to delete course.')
    }
    setIsDeleting(false)
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          All courses registered in the TRACE system catalog.
        </p>
        <Button size="sm" onClick={() => setCreateOpen(true)}>
          <PlusIcon className="size-4 mr-1" />
          New Course
        </Button>
      </div>

      {courses.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center border rounded-lg bg-slate-50/50">
          <GraduationCapIcon className="size-10 text-muted-foreground mb-3" />
          <p className="font-medium">No courses yet</p>
          <p className="text-sm text-muted-foreground">Click 'New Course' to get started.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <Card key={course.id} className="relative group">
              <CardHeader className="pb-3 pr-10">
                <CardTitle className="text-base leading-snug">
                  <span className="text-muted-foreground font-mono font-medium mr-2">{course.code}</span>
                  {course.title}
                </CardTitle>
                <CardDescription className="line-clamp-2">{course.description || 'No description provided'}</CardDescription>
                
                {/* Actions Menu */}
                <div className="absolute top-3 right-3">
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button variant="ghost" size="icon" className="size-8">
                          <MoreVerticalIcon className="size-4" />
                        </Button>
                      }
                    />
                    <DropdownMenuContent align="end">
                      <DropdownMenuGroup>
                        <DropdownMenuLabel>Manage Course</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => openEditModal(course)}>
                          <PencilIcon className="size-4 mr-2" />
                          Edit Details
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => openDeleteModal(course)}
                          className="text-destructive focus:text-destructive"
                        >
                          <Trash2Icon className="size-4 mr-2" />
                          Delete Course
                        </DropdownMenuItem>
                      </DropdownMenuGroup>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardHeader>
              <CardContent>
                <Badge variant="secondary">
                  {course._count.sections} section{course._count.sections !== 1 ? 's' : ''}
                </Badge>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* CREATE COURSE DIALOG */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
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
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button disabled={!title || !code || isCreating} onClick={handleCreateCourse}>
              {isCreating ? 'Creating...' : 'Create Course'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* EDIT COURSE DIALOG */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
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
            <Button variant="outline" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button disabled={!editTitle || !editCode || isUpdating} onClick={handleUpdateCourse}>
              {isUpdating ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DELETE COURSE DIALOG */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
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
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteCourse} disabled={isDeleting}>
              {isDeleting ? 'Deleting...' : 'Delete Permanently'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
