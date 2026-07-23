import React from 'react'
import { CardHeader, CardTitle } from '@/components/ui/card'
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { format } from 'date-fns'

interface StudentCalendarHeaderProps {
  currentDate: Date
  onPrevMonth: () => void
  onNextMonth: () => void
}

export function StudentCalendarHeader({
  currentDate,
  onPrevMonth,
  onNextMonth,
}: StudentCalendarHeaderProps) {
  return (
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-6 px-0 pt-0">
      <div className="space-y-1">
        <CardTitle className="text-2xl font-bold flex items-center gap-2">
          <CalendarIcon className="size-6 text-primary" />
          My Schedule
        </CardTitle>
      </div>
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 text-lg font-semibold bg-background border px-4 py-1.5 rounded-full shadow-sm">
          <button 
            onClick={onPrevMonth}
            className="p-1 hover:bg-muted rounded-full transition-colors"
            type="button"
          >
            <ChevronLeftIcon className="size-5" />
          </button>
          <span className="min-w-[120px] text-center">{format(currentDate, 'MMMM yyyy')}</span>
          <button 
            onClick={onNextMonth}
            className="p-1 hover:bg-muted rounded-full transition-colors"
            type="button"
          >
            <ChevronRightIcon className="size-5" />
          </button>
        </div>
      </div>
    </CardHeader>
  )
}
