import React from 'react'
import { Button } from '@/components/ui/button'
import { HistoryIcon, PlayIcon } from 'lucide-react'

interface AttendanceHeaderProps {
  onStartNewSession: () => void
}

export function AttendanceHeader({ onStartNewSession }: AttendanceHeaderProps) {
  return (
    <div className="flex justify-between items-center mb-6">
      <h3 className="font-semibold text-lg flex items-center gap-2">
        <HistoryIcon className="size-5" /> Session History
      </h3>
      <Button onClick={onStartNewSession}>
        <PlayIcon className="size-4 mr-2" /> Start New Session
      </Button>
    </div>
  )
}
