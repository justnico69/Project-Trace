import React from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { createSectionAction, updateSectionAction, deleteSectionAction } from '@/app/actions/instructor'
import { Section } from '../../sections-manager'

export const PRESET_COLORS = [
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

export function useSectionsManager() {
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

  return {
    createOpen,
    setCreateOpen,
    newSectionName,
    setNewSectionName,
    newSectionCourse,
    setNewSectionCourse,
    isCreating,
    editOpen,
    setEditOpen,
    editSectionName,
    setEditSectionName,
    editSectionCourse,
    setEditSectionCourse,
    editColorCode,
    setEditColorCode,
    isEditing,
    deleteOpen,
    setDeleteOpen,
    isDeleting,
    handleCreateSection,
    openEditModal,
    handleEditSection,
    openDeleteModal,
    handleDeleteSection
  }
}
