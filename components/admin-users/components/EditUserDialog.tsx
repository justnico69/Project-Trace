import React from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { UserItem } from '../../admin-users-manager'

interface EditUserDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedUser: UserItem | null
  editUnivId: string
  setEditUnivId: (val: string) => void
  editName: string
  setEditName: (val: string) => void
  editEmail: string
  setEditEmail: (val: string) => void
  editPin: string
  setEditPin: (val: string) => void
  onSave: () => void
  isUpdating: boolean
}

export function EditUserDialog({
  open,
  onOpenChange,
  selectedUser,
  editUnivId,
  setEditUnivId,
  editName,
  setEditName,
  editEmail,
  setEditEmail,
  editPin,
  setEditPin,
  onSave,
  isUpdating
}: EditUserDialogProps) {
  if (!selectedUser) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit User Account</DialogTitle>
          <DialogDescription>
            Updating details for <strong>{selectedUser.name}</strong> ({selectedUser.universityId}).
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <label className="text-sm font-medium">University / User ID *</label>
            <Input
              value={editUnivId}
              onChange={(e) => setEditUnivId(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium">Full Name *</label>
            <Input
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium">Email Address</label>
            <Input
              type="email"
              value={editEmail}
              onChange={(e) => setEditEmail(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium">New PIN / Password (leave blank to keep current)</label>
            <Input
              type="password"
              placeholder="Enter new PIN or password..."
              value={editPin}
              onChange={(e) => setEditPin(e.target.value)}
            />
          </div>
        </div>

        <DialogFooter className="pt-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={onSave} disabled={isUpdating}>
            {isUpdating ? 'Saving...' : 'Save Changes'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
