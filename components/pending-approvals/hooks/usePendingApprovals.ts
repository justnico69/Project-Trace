import React from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { approveStudentAction, rejectStudentAction } from '@/app/actions/instructor'
import { PendingStudent } from '../../pending-approvals-table'

export function usePendingApprovals() {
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

  return {
    selectedPending,
    setSelectedPending,
    selectedSection,
    setSelectedSection,
    isApproving,
    isRejecting,
    handleApprove,
    handleReject,
  }
}
