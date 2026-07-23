import React from 'react'
import { getSessionHistoryAction } from '@/app/actions/instructor'
import { toast } from 'sonner'

export interface HistoryEntry {
  id: string
  createdAt: Date | string
  updatedAt: Date | string
  endedAt?: Date | string | null
  attendanceMode: string
  isActive: boolean
  duration: number | null
  expiresAt: Date | string | null
  durationMins: number
  totalStudents: number
  presentCount: number
  lateCount: number
  absentCount: number
}

export function useSessionHistory(sectionId: string) {
  const [historyList, setHistoryList] = React.useState<HistoryEntry[]>([])
  const [currentPage, setCurrentPage] = React.useState(1)
  const [totalPages, setTotalPages] = React.useState(1)

  const fetchHistoryData = React.useCallback(async (page = 1) => {
    const historyRes = await getSessionHistoryAction({ sectionId, page, pageSize: 20 })
    if (historyRes.success && historyRes.data) {
      setHistoryList(historyRes.data.data as HistoryEntry[])
      setTotalPages(historyRes.data.totalPages)
      setCurrentPage(page)
    } else if (!historyRes.success) {
      toast.error(historyRes.error || 'Failed to load session history')
    }
  }, [sectionId])

  return {
    historyList,
    currentPage,
    totalPages,
    fetchHistoryData
  }
}
