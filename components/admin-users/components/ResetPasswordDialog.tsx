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
import { UserItem } from '../../admin-users-manager'

interface ResetPasswordDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  userToDelete: UserItem | null
  onConfirmDelete: () => void
  isDeleting: boolean
}

export function ResetPasswordDialog({
  open,
  onOpenChange,
  userToDelete,
  onConfirmDelete,
  isDeleting
}: ResetPasswordDialogProps) {
  if (!userToDelete) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-destructive">Delete User Account?</DialogTitle>
          <DialogDescription>
            Are you sure you want to delete the account for <strong>{userToDelete.name}</strong> ({userToDelete.universityId})? This action cannot be undone.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="pt-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={onConfirmDelete} disabled={isDeleting}>
            {isDeleting ? 'Deleting...' : 'Delete Account'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
