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
      <Card className="flex flex-col h-full xl:max-h-[800px] shadow-sm border-border overflow-hidden pt-0">
        <CardHeader className="bg-muted/30 border-b pb-4 pt-6">
          <CardTitle className="text-xl flex items-center justify-between">
            {format(selectedDate, 'MMM d, yyyy')}
            {isToday(selectedDate) && <Badge variant="secondary">Today</Badge>}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex-1 overflow-y-auto p-4 space-y-4">
          {selectedDateItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 text-center space-y-3 opacity-50">
              <CalendarIcon className="size-10" />
              <p className="text-sm font-medium">No events or deadlines for this day.</p>
            </div>
          ) : (
            selectedDateItems.map(item => (
              <div 
                key={`${item.type}-${item.id}`}
                className={`p-4 rounded-xl border flex flex-col gap-3 relative overflow-hidden ${
                  item.type === 'deadline' 
                    ? 'bg-red-50/30 border-red-100 dark:bg-red-950/10 dark:border-red-900/30' 
                    : 'bg-card'
                }`}
              >
                {item.type === 'deadline' && (
                  <div className="absolute top-0 left-0 w-1 h-full bg-red-500" />
                )}
                {item.type === 'event' && (
                  <div className="absolute top-0 left-0 w-1 h-full bg-primary" />
                )}

                <div className="flex justify-between items-start pl-2">
                  <div className="space-y-1">
                    <h4 className="font-semibold leading-tight pr-4">
                      {item.title}
                    </h4>
                    <p className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                      <ClockIcon className="size-3.5" />
                      {item.startTime ? formatTime(item.startTime) : 'All Day'}
                      {item.endTime ? ` - ${formatTime(item.endTime)}` : ''}
                    </p>
                  </div>
                  <Badge variant="outline" className={item.type === 'deadline' ? 'text-red-600 border-red-200 bg-red-50' : ''}>
                    {item.type === 'deadline' ? 'Deadline' : 'Event'}
                  </Badge>
                </div>
                
                <div className="pl-2 pt-2 border-t text-xs text-muted-foreground flex flex-col gap-1">
                  <span className="flex items-center gap-1.5">
                    <BookOpenIcon className="size-3.5" />
                    {item.section?.course?.title || 'Course'} - {item.section?.name || 'Section'}
                  </span>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  )
}
