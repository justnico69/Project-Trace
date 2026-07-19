'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon, ClockIcon, BookOpenIcon } from 'lucide-react'
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isToday, isSameDay, addMonths, subMonths } from 'date-fns'
import { Badge } from '@/components/ui/badge'

interface StudentCalendarProps {
  events: any[]
  activities: any[]
}

function formatTime(time24: string) {
  const [h, m] = time24.split(':')
  let hr = parseInt(h, 10)
  const ampm = hr >= 12 ? 'PM' : 'AM'
  hr = hr % 12
  hr = hr ? hr : 12
  return `${hr}:${m} ${ampm}`
}

export function StudentCalendar({ events, activities }: StudentCalendarProps) {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState<Date>(new Date())

  const monthStart = startOfMonth(currentDate)
  const monthEnd = endOfMonth(currentDate)
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd })

  // Find padding days for the grid (Sunday = 0)
  const startDay = monthStart.getDay()
  const paddingDays = Array.from({ length: startDay }).map((_, i) => i)

  // Combine events and deadlines
  const combinedItems = [
    ...events.map(e => ({
      id: e.id,
      type: 'event',
      title: e.title,
      date: new Date(e.date),
      startTime: e.startTime,
      endTime: e.endTime,
      section: e.section,
      instructor: e.instructor,
    })),
    ...activities
      .filter(a => a.scheduledCloseAt || a.dueDate)
      .map(a => {
        const dateObj = new Date(a.scheduledCloseAt || a.dueDate)
        return {
          id: a.id,
          type: 'deadline',
          title: `Deadline: ${a.template.title}`,
          date: dateObj,
          startTime: format(dateObj, 'HH:mm'),
          endTime: null,
          section: a.section,
          instructor: null,
        }
      })
  ]

  const selectedDateItems = combinedItems.filter(item => isSameDay(item.date, selectedDate))

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
      {/* Main Calendar View */}
      <Card className="xl:col-span-2 border-none shadow-none bg-transparent">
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
                onClick={() => setCurrentDate(subMonths(currentDate, 1))}
                className="p-1 hover:bg-muted rounded-full transition-colors"
                type="button"
              >
                <ChevronLeftIcon className="size-5" />
              </button>
              <span className="min-w-[120px] text-center">{format(currentDate, 'MMMM yyyy')}</span>
              <button 
                onClick={() => setCurrentDate(addMonths(currentDate, 1))}
                className="p-1 hover:bg-muted rounded-full transition-colors"
                type="button"
              >
                <ChevronRightIcon className="size-5" />
              </button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="grid grid-cols-7 gap-px bg-border rounded-xl overflow-hidden border shadow-sm">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
              <div key={day} className="bg-muted/50 p-3 text-center text-sm font-semibold text-muted-foreground">
                {day}
              </div>
            ))}
            
            {paddingDays.map(pad => (
              <div key={`pad-${pad}`} className="bg-background/50 min-h-[120px] p-2" />
            ))}

            {daysInMonth.map(day => {
              const itemsThisDay = combinedItems.filter(item => isSameDay(item.date, day))
              const isSelected = isSameDay(day, selectedDate)
              const today = isToday(day)

              return (
                <div 
                  key={day.toISOString()} 
                  className={`bg-background min-h-[120px] p-2 flex flex-col gap-1 cursor-pointer transition-colors hover:bg-muted/50 ${isSelected ? 'ring-2 ring-primary ring-inset z-10' : ''}`}
                  onClick={() => setSelectedDate(day)}
                >
                  <div className="flex justify-between items-start">
                    <span className={`text-sm font-medium w-7 h-7 flex items-center justify-center rounded-full ${today ? 'bg-primary text-primary-foreground' : ''}`}>
                      {format(day, 'd')}
                    </span>
                    {itemsThisDay.length > 0 && (
                      <span className="text-[10px] font-bold bg-primary/10 text-primary px-1.5 rounded-sm">
                        {itemsThisDay.length}
                      </span>
                    )}
                  </div>
                  <div className="flex-1 overflow-y-auto mt-1 space-y-1 pr-1 custom-scrollbar">
                    {itemsThisDay.slice(0, 3).map(item => (
                      <div 
                        key={`${item.type}-${item.id}`} 
                        className={`text-xs px-1.5 py-1 rounded truncate border ${item.type === 'deadline' ? 'bg-red-50/50 border-red-200 text-red-700 dark:bg-red-950/20 dark:border-red-900/50 dark:text-red-400' : 'bg-blue-50/50 border-blue-200 text-blue-700 dark:bg-blue-950/20 dark:border-blue-900/50 dark:text-blue-400'}`}
                        title={item.title}
                      >
                        {item.startTime ? `${formatTime(item.startTime)} ` : ''}{item.title}
                      </div>
                    ))}
                    {itemsThisDay.length > 3 && (
                      <div className="text-xs text-muted-foreground text-center font-medium">
                        +{itemsThisDay.length - 3} more
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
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
