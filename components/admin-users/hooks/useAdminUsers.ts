import React from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import {
  createUserAction,
  updateUserAction,
  deleteUserAction,
} from '@/app/actions/admin'
import { UserItem } from '../../admin-users-manager'

export function useAdminUsers(users: UserItem[]) {
  const router = useRouter()
  const [searchQuery, setSearchQuery] = React.useState('')

  // Create Instructor state
  const [createOpen, setCreateOpen] = React.useState(false)
  const [newUnivId, setNewUnivId] = React.useState('')
  const [newName, setNewName] = React.useState('')
  const [newEmail, setNewEmail] = React.useState('')
  const [newPin, setNewPin] = React.useState('')
  const [isCreating, setIsCreating] = React.useState(false)

  // Edit User state
  const [editOpen, setEditOpen] = React.useState(false)
  const [selectedUser, setSelectedUser] = React.useState<UserItem | null>(null)
  const [editUnivId, setEditUnivId] = React.useState('')
  const [editName, setEditName] = React.useState('')
  const [editEmail, setEditEmail] = React.useState('')
  const [editPin, setEditPin] = React.useState('')
  const [isUpdating, setIsUpdating] = React.useState(false)

  // Delete User state
  const [deleteOpen, setDeleteOpen] = React.useState(false)
  const [userToDelete, setUserToDelete] = React.useState<UserItem | null>(null)
  const [isDeleting, setIsDeleting] = React.useState(false)

  const instructors = users.filter((u) => u.role === 'INSTRUCTOR')
  const students = users.filter((u) => u.role === 'STUDENT')

  const filterUsers = (userList: UserItem[]) => {
    if (!searchQuery.trim()) return userList
    const q = searchQuery.toLowerCase()
    return userList.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.universityId.toLowerCase().includes(q) ||
        (u.email && u.email.toLowerCase().includes(q))
    )
  }

  async function handleCreateInstructor() {
    if (!newUnivId || !newName || !newPin) {
      toast.error('Instructor ID, Name, and PIN/Password are required.')
      return
    }
    setIsCreating(true)
    const res = await createUserAction({
      universityId: newUnivId,
      name: newName,
      email: newEmail,
      pin: newPin,
      role: 'INSTRUCTOR',
    })

    if (res.success) {
      toast.success(`Instructor "${newName}" account created successfully.`)
      setCreateOpen(false)
      setNewUnivId('')
      setNewName('')
      setNewEmail('')
      setNewPin('')
      router.refresh()
    } else {
      toast.error(res.error || 'Failed to create instructor.')
    }
    setIsCreating(false)
  }

  function openEditModal(user: UserItem) {
    setSelectedUser(user)
    setEditUnivId(user.universityId)
    setEditName(user.name)
    setEditEmail(user.email || '')
    setEditPin('')
    setEditOpen(true)
  }

  async function handleUpdateUser() {
    if (!selectedUser || !editUnivId || !editName) {
      toast.error('University ID and Name are required.')
      return
    }
    setIsUpdating(true)
    const res = await updateUserAction({
      id: selectedUser.id,
      universityId: editUnivId,
      name: editName,
      email: editEmail,
      pin: editPin,
    })

    if (res.success) {
      toast.success(`User "${editName}" updated successfully.`)
      setEditOpen(false)
      setSelectedUser(null)
      router.refresh()
    } else {
      toast.error(res.error || 'Failed to update user.')
    }
    setIsUpdating(false)
  }

  function openDeleteModal(user: UserItem) {
    setUserToDelete(user)
    setDeleteOpen(true)
  }

  async function handleDeleteUser() {
    if (!userToDelete) return
    setIsDeleting(true)
    const res = await deleteUserAction({ id: userToDelete.id })
    if (res.success) {
      toast.success(`Account for "${userToDelete.name}" was permanently deleted.`)
      setDeleteOpen(false)
      setUserToDelete(null)
      router.refresh()
    } else {
      toast.error(res.error || 'Failed to delete user.')
    }
    setIsDeleting(false)
  }

  return {
    searchQuery,
    setSearchQuery,
    createOpen,
    setCreateOpen,
    newUnivId,
    setNewUnivId,
    newName,
    setNewName,
    newEmail,
    setNewEmail,
    newPin,
    setNewPin,
    isCreating,
    editOpen,
    setEditOpen,
    selectedUser,
    editUnivId,
    setEditUnivId,
    editName,
    setEditName,
    editEmail,
    setEditEmail,
    editPin,
    setEditPin,
    isUpdating,
    deleteOpen,
    setDeleteOpen,
    userToDelete,
    isDeleting,
    instructors,
    students,
    filterUsers,
    handleCreateInstructor,
    openEditModal,
    handleUpdateUser,
    openDeleteModal,
    handleDeleteUser
  }
}
