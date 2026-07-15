'use client'

import * as React from 'react'
import { toast } from 'sonner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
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
import { CheckIcon, XIcon } from 'lucide-react'
import { approveStudentAction, rejectStudentAction } from '@/app/actions/instructor'
import { useRouter } from 'next/navigation'

interface PendingStudent {
  id: string
  universityId: string
  name: string
  createdAt: Date | string
}

interface Section {
  id: string
  name: string
  course: { title: string }
}

interface PendingApprovalsTableProps {
  pending: PendingStudent[]
  sections: Section[]
}

export function PendingApprovalsTable({ pending, sections }: PendingApprovalsTableProps) {
  const router = useRouter()
  const [selectedPending, setSelectedPending] = React.useState<PendingStudent | null>(null)
  const [selectedSection, setSelectedSection] = React.useState<string>('')
  const [isApproving, setIsApproving] = React.useState(false)
  const [isRejecting, setIsRejecting] = React.useState<string | null>(null)

  async function handleApprove() {
    if (!selectedPending || !selectedSection) return
    setIsApproving(true)
    const res = await approveStudentAction({ pendingId: selectedPending.id, sectionId: selectedSection })
    if (res.success) {
      toast.success(`${selectedPending.name} has been approved as a student.`)
      setSelectedPending(null)
      setSelectedSection('')
      router.refresh()
    } else {
      toast.error(res.error || 'Failed to approve student.')
    }
    setIsApproving(false)
  }

  async function handleReject(pendingId: string, name: string) {
    setIsRejecting(pendingId)
    const res = await rejectStudentAction({ pendingId })
    if (res.success) {
      toast.success(`Registration for ${name} was rejected.`)
      router.refresh()
    } else {
      toast.error(res.error || 'Failed to reject registration.')
    }
    setIsRejecting(null)
  }

  if (pending.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <CheckIcon className="size-10 text-green-500 mb-3" />
        <p className="font-medium text-muted-foreground">No pending registrations</p>
        <p className="text-sm text-muted-foreground">All student registrations have been reviewed.</p>
      </div>
    )
  }

  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>University ID</TableHead>
            <TableHead>Full Name</TableHead>
            <TableHead>Submitted</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {pending.map((student) => (
            <TableRow key={student.id}>
              <TableCell className="font-mono text-sm">{student.universityId}</TableCell>
              <TableCell className="font-medium">{student.name}</TableCell>
              <TableCell className="text-muted-foreground text-sm">
                {new Date(student.createdAt).toLocaleDateString()}
              </TableCell>
              <TableCell className="text-right">
                <div className="flex items-center justify-end gap-2">
                  <Tooltip>
                    <TooltipTrigger>
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-green-500 text-green-600 hover:bg-green-50"
                        onClick={() => {
                          setSelectedPending(student)
                          setSelectedSection('')
                        }}
                      >
                        <CheckIcon className="size-3.5" />
                        Approve
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Approve and assign to a section</TooltipContent>
                  </Tooltip>

                  <Tooltip>
                    <TooltipTrigger>
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-red-400 text-red-600 hover:bg-red-50"
                        disabled={isRejecting === student.id}
                        onClick={() => handleReject(student.id, student.name)}
                      >
                        <XIcon className="size-3.5" />
                        {isRejecting === student.id ? 'Rejecting...' : 'Reject'}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Reject and remove this registration</TooltipContent>
                  </Tooltip>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {/* Approval Dialog */}
      <Dialog open={!!selectedPending} onOpenChange={(open) => !open && setSelectedPending(null)}>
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
            <Button variant="outline" onClick={() => setSelectedPending(null)}>Cancel</Button>
            <Button
              disabled={!selectedSection || isApproving}
              onClick={handleApprove}
            >
              {isApproving ? 'Approving...' : 'Confirm Approval'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
