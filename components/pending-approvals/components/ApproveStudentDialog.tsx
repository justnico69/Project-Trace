import React from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { PendingStudent, Section } from '../../pending-approvals-table'

interface ApproveStudentDialogProps {
  selectedPending: PendingStudent | null
  onClose: () => void
  sections: Section[]
  selectedSection: string
  setSelectedSection: (val: string) => void
  onApprove: () => void
  isApproving: boolean
}

export function ApproveStudentDialog({
  selectedPending,
  onClose,
  sections,
  selectedSection,
  setSelectedSection,
  onApprove,
  isApproving,
}: ApproveStudentDialogProps) {
  return (
    <Dialog open={!!selectedPending} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Approve Student Registration</DialogTitle>
          <DialogDescription>
            Approve <strong>{selectedPending?.name}</strong> ({selectedPending?.universityId}) and assign them to a section.
          </DialogDescription>
        </DialogHeader>
        <div className="py-2">
          <label className="text-sm font-medium mb-2 block">Assign to Section</label>
          <Select value={selectedSection} onValueChange={(v) => setSelectedSection(v ?? '')}>
            <SelectTrigger>
              <SelectValue placeholder="Select a section..." />
            </SelectTrigger>
            <SelectContent>
              {sections.map((sec) => (
                <SelectItem key={sec.id} value={sec.id}>
                  {sec.course.title} — {sec.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button
            disabled={!selectedSection || isApproving}
            onClick={onApprove}
          >
            {isApproving ? 'Approving...' : 'Confirm Approval'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
