'use client'

import * as React from 'react'
import {
  PlusIcon,
  ShieldCheckIcon,
  GraduationCapIcon,
  PencilIcon,
  Trash2Icon,
  KeyRoundIcon,
  SearchIcon,
  MoreVerticalIcon,
  UserCheckIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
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
  createUserAction,
  updateUserAction,
  deleteUserAction,
} from '@/app/actions/admin'

interface UserItem {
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

      {/* Tabs */}
      <Tabs defaultValue="instructors" className="w-full">
        <TabsList className="grid w-full grid-cols-2 max-w-md">
          <TabsTrigger value="instructors" className="flex items-center gap-2">
            <ShieldCheckIcon className="size-4" />
            <span>Instructors ({instructors.length})</span>
          </TabsTrigger>
          <TabsTrigger value="students" className="flex items-center gap-2">
            <GraduationCapIcon className="size-4" />
            <span>Students ({students.length})</span>
          </TabsTrigger>
        </TabsList>

        {/* INSTRUCTORS TAB */}
        <TabsContent value="instructors" className="mt-4">
          <div className="rounded-lg border overflow-hidden">
            {filterUsers(instructors).length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <ShieldCheckIcon className="size-10 text-muted-foreground mb-3" />
                <p className="font-medium text-base">No instructors found</p>
                <p className="text-sm text-muted-foreground">
                  {searchQuery
                    ? 'No instructor matches your search criteria.'
                    : 'Click "Add Instructor" above to create an instructor account.'}
                </p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Instructor ID</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Sections Managed</TableHead>
                    <TableHead>Joined Date</TableHead>
                    <TableHead className="w-[80px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filterUsers(instructors).map((inst) => (
                    <TableRow key={inst.id}>
                      <TableCell className="font-mono text-sm font-medium">
                        {inst.universityId}
                      </TableCell>
                      <TableCell className="font-medium">{inst.name}</TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {inst.email || '—'}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">
                          {inst._count.sections ?? 0} section
                          {(inst._count.sections ?? 0) !== 1 ? 's' : ''}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {new Date(inst.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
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
                              <DropdownMenuLabel>Actions</DropdownMenuLabel>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => openEditModal(inst)}>
                                <PencilIcon className="size-4 mr-2" />
                                Edit / Reset PIN
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => openDeleteModal(inst)}
                                className="text-destructive focus:text-destructive"
                              >
                                <Trash2Icon className="size-4 mr-2" />
                                Delete Account
                              </DropdownMenuItem>
                            </DropdownMenuGroup>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </TabsContent>

        {/* STUDENTS TAB */}
        <TabsContent value="students" className="mt-4">
          <div className="rounded-lg border overflow-hidden">
            {filterUsers(students).length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <GraduationCapIcon className="size-10 text-muted-foreground mb-3" />
                <p className="font-medium text-base">No students found</p>
                <p className="text-sm text-muted-foreground">
                  {searchQuery
                    ? 'No student matches your search criteria.'
                    : 'Registered students will appear here.'}
                </p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student ID</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Submissions</TableHead>
                    <TableHead>Joined Date</TableHead>
                    <TableHead className="w-[80px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filterUsers(students).map((stud) => (
                    <TableRow key={stud.id}>
                      <TableCell className="font-mono text-sm font-medium">
                        {stud.universityId}
                      </TableCell>
                      <TableCell className="font-medium">{stud.name}</TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {stud.email || '—'}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {stud._count.submissions ?? 0} submission
                          {(stud._count.submissions ?? 0) !== 1 ? 's' : ''}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {new Date(stud.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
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
                              <DropdownMenuLabel>Actions</DropdownMenuLabel>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => openEditModal(stud)}>
                                <PencilIcon className="size-4 mr-2" />
                                Edit / Reset PIN
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => openDeleteModal(stud)}
                                className="text-destructive focus:text-destructive"
                              >
                                <Trash2Icon className="size-4 mr-2" />
                                Delete Account
                              </DropdownMenuItem>
                            </DropdownMenuGroup>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* CREATE INSTRUCTOR DIALOG */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Instructor Account</DialogTitle>
            <DialogDescription>
              Create credentials for an instructor to manage courses and section rosters.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-3">
            <div>
              <label className="text-sm font-medium mb-1 block">Instructor ID *</label>
              <Input
                placeholder="e.g. INS-2026-001"
                value={newUnivId}
                onChange={(e) => setNewUnivId(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Full Name *</label>
              <Input
                placeholder="e.g. Prof. Alan Turing"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Email (Optional)</label>
              <Input
                type="email"
                placeholder="e.g. turing@university.edu"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">PIN / Password *</label>
              <Input
                type="password"
                placeholder="Set 4-6 digit PIN or password"
                value={newPin}
                onChange={(e) => setNewPin(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateInstructor} disabled={isCreating}>
              {isCreating ? 'Creating...' : 'Create Account'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* EDIT USER DIALOG */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit User Account</DialogTitle>
            <DialogDescription>
              Update account credentials or reset the forgotten PIN/password.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-3">
            <div>
              <label className="text-sm font-medium mb-1 block">University ID / Student ID *</label>
              <Input
                value={editUnivId}
                onChange={(e) => setEditUnivId(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Full Name *</label>
              <Input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Email</label>
              <Input
                type="email"
                value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
              />
            </div>
            <div className="pt-2 border-t">
              <label className="text-sm font-medium mb-1 flex items-center gap-1.5 text-primary">
                <KeyRoundIcon className="size-4" />
                Change / Reset Password (Optional)
              </label>
              <Input
                type="password"
                placeholder="Leave blank to keep current password"
                value={editPin}
                onChange={(e) => setEditPin(e.target.value)}
              />
              <p className="text-xs text-muted-foreground mt-1">
                Entering a new value will re-hash the password and unlock the account if locked.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateUser} disabled={isUpdating}>
              {isUpdating ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DELETE USER CONFIRMATION DIALOG */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-destructive">Delete User Account</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete account <strong className="text-foreground">{userToDelete?.name}</strong> ({userToDelete?.universityId})?
              <br /><br />
              <span className="text-destructive font-medium">Warning:</span> This action is permanent. All related submissions, section records, and attendance data will be permanently removed.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteUser} disabled={isDeleting}>
              {isDeleting ? 'Deleting...' : 'Delete Permanently'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
