import React from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import {
  createCourseAction,
  updateCourseAction,
  deleteCourseAction,
} from '@/app/actions/admin'
import { Course } from '../../admin-courses-manager'

export function useAdminCourses() {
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

  return {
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
    selectedCourse,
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
  }
}
