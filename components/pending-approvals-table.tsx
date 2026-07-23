'use client'

import * as React from 'react'
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { CheckIcon } from 'lucide-react'
import { usePendingApprovals } from './pending-approvals/hooks/usePendingApprovals'
import { PendingApprovalsRow } from './pending-approvals/components/PendingApprovalsRow'
import { ApproveStudentDialog } from './pending-approvals/components/ApproveStudentDialog'

export interface PendingStudent {
  id: string
  universityId: string
  name: string
  createdAt: Date | string
}

export interface Section {
  id: string
  name: string
  course: { title: string }
}

interface PendingApprovalsTableProps {
  pending: PendingStudent[]
  sections: Section[]
}

export function PendingApprovalsTable({ pending, sections }: PendingApprovalsTableProps) {
  const {
    selectedPending,
    setSelectedPending,
    selectedSection,
    setSelectedSection,
    isApproving,
    isRejecting,
    handleApprove,
    handleReject,
  } = usePendingApprovals()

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
            <PendingApprovalsRow 
              key={student.id}
              student={student}
              isRejecting={isRejecting === student.id}
              onOpenApprove={(st) => {
                setSelectedPending(st)
                setSelectedSection('')
              }}
              onReject={handleReject}
            />
          ))}
        </TableBody>
      </Table>

      <ApproveStudentDialog 
        selectedPending={selectedPending}
        onClose={() => setSelectedPending(null)}
        sections={sections}
        selectedSection={selectedSection}
        setSelectedSection={setSelectedSection}
        onApprove={handleApprove}
        isApproving={isApproving}
      />
    </>
  )
}
