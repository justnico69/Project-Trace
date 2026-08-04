'use client'

import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CalendarIcon, ClockIcon, BookOpenIcon } from 'lucide-react'
import { format, isToday } from 'date-fns'
import { Badge } from '@/components/ui/badge'
import { useStudentCalendar, formatTime } from './student-calendar/hooks/useStudentCalendar'
import { StudentCalendarHeader } from './student-calendar/components/StudentCalendarHeader'
import { StudentMonthGrid } from './student-calendar/components/StudentMonthGrid'

interface StudentCalendarProps {
  events: any[]
  activities: any[]
}

export function StudentCalendar({ events, activities }: StudentCalendarProps) {
  const {
    currentDate,
    selectedDate,
    setSelectedDate,
    daysInMonth,
    paddingDays,
    combinedItems,
    selectedDateItems,
    prevMonth,
    nextMonth,
  } = useStudentCalendar({ events, activities })

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
      {/* Main Calendar View */}
      <Card className="xl:col-span-2 border-none shadow-none bg-transparent">
        <StudentCalendarHeader 
          currentDate={currentDate}
          onPrevMonth={prevMonth}
          onNextMonth={nextMonth}
        />
        <CardContent className="p-0">
          <StudentMonthGrid 
            paddingDays={paddingDays}
            daysInMonth={daysInMonth}
            combinedItems={combinedItems}
            selectedDate={selectedDate}
            onSelectDate={(day) => setSelectedDate(day)}
          />
        </CardContent>
      </Card>

      {/* Side Panel: Selected Date Details */}
      <Card className="flex flex-col h-full xl:max-h-[800px] shadow-xs border border-border/40 overflow-hidden pt-0 rounded-xl">
        <CardHeader className="px-4 pt-5 pb-3">
          <CardTitle className="text-base font-bold flex items-center justify-between">
            {format(selectedDate, 'MMM d, yyyy')}
            {isToday(selectedDate) && <Badge variant="secondary" className="text-xs px-2 py-0.5">Today</Badge>}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex-1 overflow-y-auto p-4 pt-0 space-y-2.5">
          {selectedDateItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 text-center space-y-2 text-muted-foreground/60">
              <CalendarIcon className="size-8 stroke-1" />
              <p className="text-xs font-medium">No events or deadlines for this day.</p>
            </div>
          ) : (
            selectedDateItems.map(item => (
              <div 
                key={`${item.type}-${item.id}`}
                className={`p-3 rounded-lg flex flex-col gap-2 relative overflow-hidden ${
                  item.type === 'deadline' 
                    ? 'bg-red-500/10 dark:bg-red-950/20' 
                    : 'bg-muted/30'
                }`}
              >
                {item.type === 'deadline' && (
                  <div className="absolute top-0 left-0 w-1 h-full bg-red-500" />
                )}
                {item.type === 'event' && (
                  <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500" />
                )}

                <div className="flex justify-between items-start pl-2">
                  <div className="space-y-1 min-w-0">
                    <h4 className="font-semibold text-xs text-foreground leading-snug truncate pr-2">
                      {item.title}
                    </h4>
                    <p className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
                      <ClockIcon className="size-3 shrink-0" />
                      {item.startTime ? formatTime(item.startTime) : 'All Day'}
                      {item.endTime ? ` - ${formatTime(item.endTime)}` : ''}
                    </p>
                  </div>
                  <Badge variant="secondary" className={`text-[10px] px-1.5 py-0 shrink-0 ${item.type === 'deadline' ? 'text-red-600 bg-red-100 dark:bg-red-900/40' : ''}`}>
                    {item.type === 'deadline' ? 'Deadline' : 'Event'}
                  </Badge>
                </div>
                
                <div className="pl-2 text-[11px] text-muted-foreground flex items-center gap-1">
                  <BookOpenIcon className="size-3 shrink-0" />
                  <span className="truncate">{item.section?.course?.title || 'Course'} • {item.section?.name || 'Section'}</span>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  )
}
