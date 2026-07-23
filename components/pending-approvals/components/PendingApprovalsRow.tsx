import React from 'react'
import { TableRow, TableCell } from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { CheckIcon, XIcon } from 'lucide-react'
import { PendingStudent } from '../../pending-approvals-table'

interface PendingApprovalsRowProps {
  student: PendingStudent
  isRejecting: boolean
  onOpenApprove: (student: PendingStudent) => void
  onReject: (id: string, name: string) => void
}

export function PendingApprovalsRow({
  student,
  isRejecting,
  onOpenApprove,
  onReject,
}: PendingApprovalsRowProps) {
  return (
    <TableRow>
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
                onClick={() => onOpenApprove(student)}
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
                disabled={isRejecting}
                onClick={() => onReject(student.id, student.name)}
              >
                <XIcon className="size-3.5" />
                {isRejecting ? 'Rejecting...' : 'Reject'}
              </Button>
            </TooltipTrigger>
            <TooltipContent>Reject and remove this registration</TooltipContent>
          </Tooltip>
        </div>
      </TableCell>
    </TableRow>
  )
}
