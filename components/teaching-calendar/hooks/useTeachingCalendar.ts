import { useState } from 'react'
import { startOfMonth, endOfMonth, eachDayOfInterval, format, isSameDay, addMonths, subMonths } from 'date-fns'
import { toast } from 'sonner'
import { createCalendarEventAction, deleteCalendarEventAction } from '@/app/actions/instructor-calendar'

export function formatTime(time24: string) {
  const [h, m] = time24.split(':')
  let hr = parseInt(h, 10)
  const ampm = hr >= 12 ? 'PM' : 'AM'
  hr = hr % 12
  hr = hr ? hr : 12
  return `${hr}:${m} ${ampm}`
}

export function useTeachingCalendar(events: any[]) {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState<Date>(new Date())

  const [isAddingEvent, setIsAddingEvent] = useState(false)
  const [newEventTitle, setNewEventTitle] = useState('')
  const [newEventSection, setNewEventSection] = useState<string>('none')
  const [newEventDate, setNewEventDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [newEventStartTime, setNewEventStartTime] = useState('')
  const [newEventEndTime, setNewEventEndTime] = useState('')
  const [isRepeatWeekly, setIsRepeatWeekly] = useState(false)
  const [repeatUntilDate, setRepeatUntilDate] = useState('')

  const [isCreating, setIsCreating] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const monthStart = startOfMonth(currentDate)
  const monthEnd = endOfMonth(currentDate)
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd })

  const startDay = monthStart.getDay()
  const paddingDays = Array.from({ length: startDay }).map((_, i) => i)

  const executeCreate = async (input: { 
    date: string, 
    title: string, 
    sectionId?: string | null,
    startTime?: string | null,
    endTime?: string | null,
    repeatWeekly?: boolean,
    repeatUntil?: string | null
  }) => {
    setIsCreating(true)
    const res = await createCalendarEventAction(input)
    if (res.success) {
      toast.success('Event(s) added successfully!')
      setIsAddingEvent(false)
      setNewEventTitle('')
      setNewEventSection('none')
      setNewEventStartTime('')
      setNewEventEndTime('')
      setIsRepeatWeekly(false)
      setRepeatUntilDate('')
    } else {
      toast.error(res.error || 'Failed to add event')
    }
    setIsCreating(false)
  }

  const executeDelete = async (input: { id: string }) => {
    setIsDeleting(true)
    const res = await deleteCalendarEventAction(input)
    if (res.success) {
      toast.success('Event deleted')
    } else {
      toast.error(res.error || 'Failed to delete event')
    }
    setIsDeleting(false)
  }

  const selectedDateEvents = events.filter(e => isSameDay(new Date(e.date), selectedDate))

  return {
    currentDate,
    setCurrentDate,
    selectedDate,
    setSelectedDate,
    isAddingEvent,
    setIsAddingEvent,
    newEventTitle,
    setNewEventTitle,
    newEventSection,
    setNewEventSection,
    newEventDate,
    setNewEventDate,
    newEventStartTime,
    setNewEventStartTime,
    newEventEndTime,
    setNewEventEndTime,
    isRepeatWeekly,
    setIsRepeatWeekly,
    repeatUntilDate,
    setRepeatUntilDate,
    isCreating,
    isDeleting,
    daysInMonth,
    paddingDays,
    selectedDateEvents,
    executeCreate,
    executeDelete,
    prevMonth: () => setCurrentDate(subMonths(currentDate, 1)),
    nextMonth: () => setCurrentDate(addMonths(currentDate, 1)),
    today: () => setCurrentDate(new Date())
  }
}
