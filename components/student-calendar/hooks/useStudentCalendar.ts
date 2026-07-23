import { useState, useMemo } from 'react'
import { startOfMonth, endOfMonth, eachDayOfInterval, format, isSameDay, addMonths, subMonths } from 'date-fns'

export function formatTime(time24: string) {
  const [h, m] = time24.split(':')
  let hr = parseInt(h, 10)
  const ampm = hr >= 12 ? 'PM' : 'AM'
  hr = hr % 12
  hr = hr ? hr : 12
  return `${hr}:${m} ${ampm}`
}

export function useStudentCalendar({ events, activities }: { events: any[]; activities: any[] }) {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState<Date>(new Date())

  const monthStart = startOfMonth(currentDate)
  const monthEnd = endOfMonth(currentDate)
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd })

  const startDay = monthStart.getDay()
  const paddingDays = Array.from({ length: startDay }).map((_, i) => i)

  const combinedItems = useMemo(() => {
    return [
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
  }, [events, activities])

  const selectedDateItems = combinedItems.filter(item => isSameDay(item.date, selectedDate))

  return {
    currentDate,
    setCurrentDate,
    selectedDate,
    setSelectedDate,
    daysInMonth,
    paddingDays,
    combinedItems,
    selectedDateItems,
    prevMonth: () => setCurrentDate(subMonths(currentDate, 1)),
    nextMonth: () => setCurrentDate(addMonths(currentDate, 1)),
  }
}
