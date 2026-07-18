'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon, PlusIcon, TrashIcon } from 'lucide-react'
import { createCalendarEventAction, deleteCalendarEventAction } from '@/app/actions/instructor-calendar'
import { toast } from 'sonner'
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isToday, isSameDay, addMonths, subMonths } from 'date-fns'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'

function formatTime(time24: string) {
  const [h, m] = time24.split(':')
  let hr = parseInt(h, 10)
  const ampm = hr >= 12 ? 'PM' : 'AM'
  hr = hr % 12
  hr = hr ? hr : 12
  return `${hr}:${m} ${ampm}`
}

export function TeachingCalendar({
  events,
  sections,
}: {
  events: any[]
  sections: any[]
}) {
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

  const monthStart = startOfMonth(currentDate)
  const monthEnd = endOfMonth(currentDate)
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd })

  // Find padding days for the grid (Sunday = 0)
  const startDay = monthStart.getDay()
  const paddingDays = Array.from({ length: startDay }).map((_, i) => i)

  const [isCreating, setIsCreating] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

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

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
      {/* Main Calendar View */}
      <Card className="xl:col-span-2 border-none shadow-none bg-transparent">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-6 px-0 pt-0">
          <div className="space-y-1">
            <CardTitle className="text-2xl font-bold flex items-center gap-2">
              <CalendarIcon className="size-6 text-primary" />
              {format(currentDate, 'MMMM yyyy')}
            </CardTitle>
            <CardDescription className="text-base">Manage your teaching schedule</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" onClick={() => setCurrentDate(subMonths(currentDate, 1))}>
              <ChevronLeftIcon className="size-5" />
            </Button>
            <Button variant="outline" size="sm" className="hidden sm:flex" onClick={() => setCurrentDate(new Date())}>
              Today
            </Button>
            <Button variant="outline" size="icon" onClick={() => setCurrentDate(addMonths(currentDate, 1))}>
              <ChevronRightIcon className="size-5" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="px-0 pb-0">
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
                  onClick={() => {
                    setSelectedDate(day)
                    setNewEventDate(format(day, 'yyyy-MM-dd'))
                  }}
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
        </CardContent>
      </Card>

      {/* Side Panel for Selected Day */}
      <Card className="flex flex-col bg-muted/10 border-none shadow-none xl:border-l xl:border-border/60 xl:pl-6 xl:bg-transparent xl:rounded-none">
        <CardHeader className="px-0 pt-0">
          <CardTitle className="text-xl font-bold">
            {isToday(selectedDate) ? 'Today' : format(selectedDate, 'EEEE, MMM d')}
          </CardTitle>
          <CardDescription>
            {selectedDateEvents.length} event{selectedDateEvents.length !== 1 && 's'} scheduled
          </CardDescription>
        </CardHeader>
        <CardContent className="flex-1 flex flex-col gap-4 px-0 pb-0">
          <div className="space-y-3 flex-1 overflow-y-auto">
            {selectedDateEvents.length === 0 && !isAddingEvent ? (
              <div className="text-center py-8 text-muted-foreground flex flex-col items-center">
                <CalendarIcon className="size-12 mb-3 opacity-20" />
                <p>No events for this day</p>
              </div>
            ) : (
              selectedDateEvents.map(event => (
                <div key={event.id} className="p-3 rounded-xl bg-card border shadow-sm flex flex-col gap-1 group">
                  <div className="flex items-start justify-between">
                    <div className="flex flex-col">
                      <span className="font-semibold text-foreground">{event.title}</span>
                      {(event.startTime || event.endTime) && (
                        <span className="text-xs text-muted-foreground mt-0.5">
                          {event.startTime ? formatTime(event.startTime) : ''} 
                          {event.endTime ? ` - ${formatTime(event.endTime)}` : ''}
                        </span>
                      )}
                    </div>
                    <button 
                      onClick={() => executeDelete({ id: event.id })}
                      disabled={isDeleting}
                      className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-opacity"
                    >
                      <TrashIcon className="size-4" />
                    </button>
                  </div>
                  {event.section && (
                    <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-secondary/50 text-secondary-foreground w-fit">
                      {event.section.course.title}
                    </span>
                  )}
                </div>
              ))
            )}
            
            {isAddingEvent && (
              <div className="p-4 rounded-xl bg-card border shadow-sm flex flex-col gap-3">
                <Input 
                  placeholder="SCHEDULE CLASS FOR SECTION" 
                  value={newEventTitle} 
                  onChange={e => setNewEventTitle(e.target.value)}
                  autoFocus
                />
                <Select value={newEventSection} onValueChange={(val) => setNewEventSection(val || 'none')}>
                  <SelectTrigger className="w-full">
                    <span className="truncate">
                      {newEventSection === 'none'
                        ? 'Sections Available'
                        : (sections.find(s => s.id === newEventSection)
                            ? `${sections.find(s => s.id === newEventSection)?.course?.title} - ${sections.find(s => s.id === newEventSection)?.name}`
                            : 'Select a section...')}
                    </span>
                  </SelectTrigger>
                  <SelectContent 
                    alignItemWithTrigger={false} 
                    side="bottom" 
                    align="end" 
                    className="w-auto min-w-[var(--anchor-width)] max-w-md"
                  >
                    <SelectItem value="none">Sections Available</SelectItem>
                    {sections.map(s => (
                      <SelectItem key={s.id} value={s.id}>{s.course.title} - {s.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                
                <div className="flex gap-2">
                  <div className="flex-1 flex flex-col gap-1.5">
                    <Label className="text-xs text-muted-foreground">Start Time</Label>
                    <Input 
                      type="time" 
                      value={newEventStartTime} 
                      onChange={e => setNewEventStartTime(e.target.value)}
                    />
                  </div>
                  <div className="flex-1 flex flex-col gap-1.5">
                    <Label className="text-xs text-muted-foreground">End Time</Label>
                    <Input 
                      type="time" 
                      value={newEventEndTime} 
                      onChange={e => setNewEventEndTime(e.target.value)}
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5 mt-1">
                  <Label className="text-xs text-muted-foreground">Date (Start)</Label>
                  <Input 
                    type="date"
                    value={newEventDate}
                    onChange={e => setNewEventDate(e.target.value)}
                  />
                </div>

                <div className="flex items-center gap-2 mt-1">
                  <Checkbox 
                    id="repeatWeekly" 
                    checked={isRepeatWeekly} 
                    onCheckedChange={(c) => setIsRepeatWeekly(c === true)} 
                  />
                  <Label htmlFor="repeatWeekly" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                    Repeat Weekly
                  </Label>
                </div>

                {isRepeatWeekly && (
                  <div className="flex flex-col gap-1.5">
                    <Label className="text-xs text-muted-foreground">Repeat Until</Label>
                    <Input 
                      type="date"
                      value={repeatUntilDate}
                      onChange={e => setRepeatUntilDate(e.target.value)}
                    />
                  </div>
                )}

                <div className="flex gap-2 pt-1 w-full">
                  <Button 
                    size="sm" 
                    className="flex-1"
                    onClick={() => executeCreate({
                      date: new Date(newEventDate).toISOString(),
                      title: newEventTitle,
                      sectionId: newEventSection === 'none' ? null : newEventSection,
                      startTime: newEventStartTime || null,
                      endTime: newEventEndTime || null,
                      repeatWeekly: isRepeatWeekly,
                      repeatUntil: repeatUntilDate ? new Date(repeatUntilDate).toISOString() : null
                    })}
                    disabled={!newEventTitle || isCreating || (isRepeatWeekly && !repeatUntilDate)}
                  >
                    Save
                  </Button>
                  <Button 
                    size="sm" 
                    variant="ghost" 
                    className="flex-1"
                    onClick={() => {
                      setIsAddingEvent(false)
                      setNewEventTitle('')
                      setNewEventSection('none')
                      setNewEventStartTime('')
                      setNewEventEndTime('')
                      setIsRepeatWeekly(false)
                      setRepeatUntilDate('')
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </div>
          
          {!isAddingEvent && (
            <Button className="w-full gap-2 mt-auto" onClick={() => setIsAddingEvent(true)}>
              <PlusIcon className="size-4" />
              Add Event
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
