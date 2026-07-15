'use client'

import * as React from 'react'
import { PlusIcon, GraduationCapIcon } from 'lucide-react'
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
  DialogTrigger,
} from '@/components/ui/dialog'
import { Card, CardContent, CardHeader, CardDescription, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { createCourseAction } from '@/app/actions/instructor'

interface Course {
  id: string
  code: string
  title: string
  description: string | null
  _count: { sections: number }
}

export function AdminCoursesManager({ courses }: { courses: Course[] }) {
  const router = useRouter()
  const [createOpen, setCreateOpen] = React.useState(false)
  const [code, setCode] = React.useState('')
  const [title, setTitle] = React.useState('')
  const [description, setDescription] = React.useState('')
  const [isCreating, setIsCreating] = React.useState(false)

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

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          All courses registered in the TRACE system.
        </p>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger
            render={
              <Button size="sm">
                <PlusIcon className="size-4 mr-1" />
                New Course
              </Button>
            }
          />
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Course</DialogTitle>
              <DialogDescription>
                Add a new course to the catalog. Instructors will be able to create sections under this course.
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-4 py-4">
              <div>
                <label className="text-sm font-medium mb-1.5 block">Course ID</label>
                <Input
                  placeholder="e.g. CS101"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">Course Title</label>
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
            <Card key={course.id}>
              <CardHeader className="pb-3">
                <CardTitle className="text-base leading-snug">
                  <span className="text-muted-foreground font-normal mr-2">{course.code}</span>
                  {course.title}
                </CardTitle>
                <CardDescription className="line-clamp-2">{course.description || 'No description provided'}</CardDescription>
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
    </div>
  )
}
