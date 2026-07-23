import React from 'react'
import { format, isSameDay, isToday } from 'date-fns'
import { formatTime } from '../hooks/useStudentCalendar'

interface StudentMonthGridProps {
  paddingDays: number[]
  daysInMonth: Date[]
  combinedItems: any[]
  selectedDate: Date
  onSelectDate: (day: Date) => void
}

export function StudentMonthGrid({
  paddingDays,
  daysInMonth,
  combinedItems,
  selectedDate,
  onSelectDate,
}: StudentMonthGridProps) {
  return (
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
            onClick={() => onSelectDate(day)}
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
  )
}
