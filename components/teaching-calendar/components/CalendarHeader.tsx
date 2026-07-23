import React from 'react'
import { CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { format } from 'date-fns'

interface CalendarHeaderProps {
  currentDate: Date
  onPrevMonth: () => void
  onNextMonth: () => void
  onToday: () => void
}

export function CalendarHeader({
  currentDate,
  onPrevMonth,
  onNextMonth,
  onToday,
}: CalendarHeaderProps) {
  return (
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-6 px-0 pt-0">
      <div className="space-y-1">
        <CardTitle className="text-2xl font-bold flex items-center gap-2">
          <CalendarIcon className="size-6 text-primary" />
          {format(currentDate, 'MMMM yyyy')}
        </CardTitle>
        <CardDescription className="text-base">Manage your teaching schedule</CardDescription>
      </div>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="icon" onClick={onPrevMonth}>
          <ChevronLeftIcon className="size-5" />
        </Button>
        <Button variant="outline" size="sm" className="hidden sm:flex" onClick={onToday}>
          Today
        </Button>
        <Button variant="outline" size="icon" onClick={onNextMonth}>
          <ChevronRightIcon className="size-5" />
        </Button>
      </div>
    </CardHeader>
  )
}
