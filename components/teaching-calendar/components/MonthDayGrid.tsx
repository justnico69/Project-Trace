import React from 'react'
import { format, isSameDay, isToday } from 'date-fns'

interface MonthDayGridProps {
  paddingDays: number[]
  daysInMonth: Date[]
  events: any[]
  selectedDate: Date
  onSelectDate: (day: Date) => void
}

export function MonthDayGrid({
  paddingDays,
  daysInMonth,
  events,
  selectedDate,
  onSelectDate,
}: MonthDayGridProps) {
  return (
    <div>
      <div className="grid grid-cols-7 gap-2 text-center mb-4 text-sm font-semibold text-muted-foreground">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day}>{day}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-2">
        {paddingDays.map(i => (
          <div key={`padding-${i}`} className="h-20 md:h-24 rounded-[1rem] bg-muted/20" />
        ))}
        {daysInMonth.map(day => {
          const dayEvents = events.filter(e => isSameDay(new Date(e.date), day))
          const isSelected = isSameDay(day, selectedDate)
          const isCurrentDay = isToday(day)
          
          return (
            <button
              key={day.toISOString()}
              onClick={() => onSelectDate(day)}
              className={`relative flex flex-col items-start p-2 h-20 md:h-24 rounded-[1rem] border transition-all hover:border-primary/50 hover:shadow-sm focus:outline-none ${
                isSelected ? 'border-primary ring-2 ring-primary/20 bg-primary/5' : 'border-border/50 bg-card'
              }`}
            >
              <span className={`text-sm font-medium w-7 h-7 flex items-center justify-center rounded-full ${
                isCurrentDay ? 'bg-primary text-primary-foreground' : 'text-foreground'
              }`}>
                {format(day, 'd')}
              </span>
              
              <div className="mt-auto w-full flex flex-wrap gap-1.5">
                {dayEvents.slice(0, 3).map((event, idx) => (
                  <div key={idx} className="h-2.5 w-2.5 rounded-full bg-primary" />
                ))}
                {dayEvents.length > 3 && (
                  <span className="text-[10px] text-muted-foreground">+{dayEvents.length - 3}</span>
                )}
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
