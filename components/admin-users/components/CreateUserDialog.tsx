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
import { ShieldCheckIcon } from 'lucide-react'

interface CreateUserDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  newUnivId: string
  setNewUnivId: (val: string) => void
  newName: string
  setNewName: (val: string) => void
  newEmail: string
  setNewEmail: (val: string) => void
  newPin: string
  setNewPin: (val: string) => void
  onSave: () => void
  isCreating: boolean
}

export function CreateUserDialog({
  open,
  onOpenChange,
  newUnivId,
  setNewUnivId,
  newName,
  setNewName,
  newEmail,
  setNewEmail,
  newPin,
  setNewPin,
  onSave,
  isCreating
}: CreateUserDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheckIcon className="size-5 text-primary" />
            Add New Instructor
          </DialogTitle>
          <DialogDescription>
            Create an instructor account. They will use their Instructor ID and PIN/Password to sign in.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Instructor ID *</label>
            <Input
              placeholder="e.g. INST-2024-001"
              value={newUnivId}
              onChange={(e) => setNewUnivId(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium">Full Name *</label>
            <Input
              placeholder="e.g. Dr. Maria Santos"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium">Email Address (Optional)</label>
            <Input
              type="email"
              placeholder="e.g. maria.santos@ustp.edu.ph"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium">Initial PIN / Password *</label>
            <Input
              type="password"
              placeholder="6-digit PIN or password"
              value={newPin}
              onChange={(e) => setNewPin(e.target.value)}
            />
          </div>
        </div>

        <DialogFooter className="pt-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={onSave} disabled={isCreating}>
            {isCreating ? 'Creating...' : 'Create Account'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
