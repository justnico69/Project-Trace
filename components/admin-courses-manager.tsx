'use client'

import * as React from 'react'
import { PlusIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAdminCourses } from './admin-courses/hooks/useAdminCourses'
import { CourseCardGrid } from './admin-courses/components/CourseCardGrid'
import { CreateCourseDialog } from './admin-courses/components/CreateCourseDialog'
import { EditCourseDialog } from './admin-courses/components/EditCourseDialog'
import { DeleteCourseDialog } from './admin-courses/components/DeleteCourseDialog'

export interface Course {
  id: string
  code: string
  title: string
  description: string | null
  _count: { sections: number }
}

export function AdminCoursesManager({ courses }: { courses: Course[] }) {
  const {
    createOpen,
    setCreateOpen,
    code,
    setCode,
    title,
    setTitle,
    description,
    setDescription,
    isCreating,
    editOpen,
    setEditOpen,
    editCode,
    setEditCode,
    editTitle,
    setEditTitle,
    editDescription,
    setEditDescription,
    isUpdating,
    deleteOpen,
    setDeleteOpen,
    courseToDelete,
    isDeleting,
    handleCreateCourse,
    openEditModal,
    handleUpdateCourse,
    openDeleteModal,
    handleDeleteCourse
  } = useAdminCourses()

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

      <CourseCardGrid 
        courses={courses}
        onOpenEdit={openEditModal}
        onOpenDelete={openDeleteModal}
      />

      <CreateCourseDialog 
        open={createOpen}
        onOpenChange={setCreateOpen}
        code={code}
        setCode={setCode}
        title={title}
        setTitle={setTitle}
        description={description}
        setDescription={setDescription}
        onSave={handleCreateCourse}
        isCreating={isCreating}
      />

      <EditCourseDialog 
        open={editOpen}
        onOpenChange={setEditOpen}
        editCode={editCode}
        setEditCode={setEditCode}
        editTitle={editTitle}
        setEditTitle={setEditTitle}
        editDescription={editDescription}
        setEditDescription={setEditDescription}
        onSave={handleUpdateCourse}
        isUpdating={isUpdating}
      />

      <DeleteCourseDialog 
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        courseToDelete={courseToDelete}
        onConfirmDelete={handleDeleteCourse}
        isDeleting={isDeleting}
      />
    </div>
  )
}
