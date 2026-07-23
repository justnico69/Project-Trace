'use client'

import * as React from 'react'
import { PlusIcon, SearchIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAdminUsers } from './admin-users/hooks/useAdminUsers'
import { UserTable } from './admin-users/components/UserTable'
import { CreateUserDialog } from './admin-users/components/CreateUserDialog'
import { EditUserDialog } from './admin-users/components/EditUserDialog'
import { ResetPasswordDialog } from './admin-users/components/ResetPasswordDialog'

export interface UserItem {
  id: string
  universityId: string
  name: string
  email: string | null
  role: 'STUDENT' | 'INSTRUCTOR' | 'SUPER_ADMIN'
  createdAt: Date | string
  _count: {
    sections?: number
    submissions?: number
  }
}

export function AdminUsersManager({ users }: { users: UserItem[] }) {
  const {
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
  } = useAdminUsers(users)

  return (
    <div className="flex flex-col gap-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="relative w-full sm:w-72">
          <SearchIcon className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input
            placeholder="Search name or ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Button onClick={() => setCreateOpen(true)} size="sm">
          <PlusIcon className="size-4 mr-1.5" />
          Add Instructor
        </Button>
      </div>

      <UserTable 
        instructors={instructors}
        students={students}
        searchQuery={searchQuery}
        filterUsers={filterUsers}
        onOpenEdit={openEditModal}
        onOpenDelete={openDeleteModal}
      />

      <CreateUserDialog 
        open={createOpen}
        onOpenChange={setCreateOpen}
        newUnivId={newUnivId}
        setNewUnivId={setNewUnivId}
        newName={newName}
        setNewName={setNewName}
        newEmail={newEmail}
        setNewEmail={setNewEmail}
        newPin={newPin}
        setNewPin={setNewPin}
        onSave={handleCreateInstructor}
        isCreating={isCreating}
      />

      <EditUserDialog 
        open={editOpen}
        onOpenChange={setEditOpen}
        selectedUser={selectedUser}
        editUnivId={editUnivId}
        setEditUnivId={setEditUnivId}
        editName={editName}
        setEditName={setEditName}
        editEmail={editEmail}
        setEditEmail={setEditEmail}
        editPin={editPin}
        setEditPin={setEditPin}
        onSave={handleUpdateUser}
        isUpdating={isUpdating}
      />

      <ResetPasswordDialog 
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        userToDelete={userToDelete}
        onConfirmDelete={handleDeleteUser}
        isDeleting={isDeleting}
      />
    </div>
  )
}
